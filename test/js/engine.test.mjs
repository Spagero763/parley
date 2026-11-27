import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  GENOME_MAX,
  HOUSE,
  bitmap,
  describe,
  pack,
  play,
  randomGenome,
  replay,
  solve,
  standings,
  unpack,
} from "../../skills/parley/scripts/engine.mjs";
import { build } from "../../skills/parley/scripts/vectors.mjs";
import { decodeTable, duelData, enterData } from "../../skills/parley/scripts/chain.mjs";

const house = (name) => unpack(HOUSE[`house/${name}`]);
const match = (a, b) => play(house(a), house(b));

test("house strategies play as named", () => {
  assert.deepEqual(match("always-cooperate", "always-defect"), [0, 1000]);
  assert.deepEqual(match("tit-for-tat", "tit-for-tat"), [600, 600]);
  assert.deepEqual(match("tit-for-tat", "always-defect"), [199, 204]);
  assert.deepEqual(match("suspicious-tit-for-tat", "tit-for-tat"), [500, 500]);
  assert.deepEqual(match("suspicious-tit-for-tat", "tit-for-two-tats"), [602, 597]);
  assert.deepEqual(match("suspicious-tit-for-tat", "grim"), [203, 203]);
  assert.deepEqual(match("pavlov", "always-defect"), [100, 600]);
});

test("pack and unpack round trip", () => {
  let seed = 7;
  const random = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), seed / 0x80000000);
  for (let i = 0; i < 500; i++) {
    const g = randomGenome(random);
    assert.ok(g <= GENOME_MAX);
    assert.equal(pack(unpack(g)), g);
  }
  assert.equal(pack(unpack(GENOME_MAX)), GENOME_MAX);
});

test("replay and play tell the same story", () => {
  const a = unpack(HOUSE["house/pavlov"]);
  const b = unpack(HOUSE["house/suspicious-tit-for-tat"]);
  const { movesA, movesB } = replay(a, b);
  let x = 0;
  let y = 0;
  for (let i = 0; i < movesA.length; i++) {
    if (!movesA[i] && !movesB[i]) (x += 3), (y += 3);
    else if (!movesA[i]) y += 5;
    else if (!movesB[i]) x += 5;
    else (x += 1), (y += 1);
  }
  assert.deepEqual([x, y], play(a, b));
  assert.equal(bitmap(replay(house("always-defect"), house("always-cooperate")).movesA), (1n << 200n) - 1n);
});

test("test/vectors.json is what the engine produces today", () => {
  assert.equal(readFileSync(new URL("../vectors.json", import.meta.url), "utf8"), build());
});

test("standings count every other seat once and rank by points", () => {
  const seats = Object.entries(HOUSE).map(([name, genome], i) => ({ name, genome, since: i, house: true }));
  const rows = standings(seats);
  assert.equal(rows.length, 8);
  for (const r of rows) {
    assert.equal(r.matches, 7);
    assert.equal(r.wins + r.draws + r.losses, 7);
    let points = 0;
    for (const other of seats) if (other.name !== r.name) points += play(unpack(r.genome), unpack(other.genome))[0];
    assert.equal(r.points, points);
  }
  for (let i = 1; i < rows.length; i++) assert.ok(rows[i - 1].points >= rows[i].points);
  assert.deepEqual(rows.map((r) => r.rank), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test("identical strategies share a score and the older seat ranks first", () => {
  const seats = [
    { name: "late", genome: HOUSE["house/tit-for-tat"], since: 50, house: false },
    { name: "early", genome: HOUSE["house/tit-for-tat"], since: 10, house: false },
    { name: "defector", genome: HOUSE["house/always-defect"], since: 1, house: false },
  ];
  const rows = standings(seats);
  const early = rows.find((r) => r.name === "early");
  const late = rows.find((r) => r.name === "late");
  assert.equal(early.points, 600 + 199);
  assert.equal(late.points, early.points);
  assert.ok(early.rank < late.rank);
});

test("the solver is deterministic and beats every house strategy on the house field", () => {
  const field = Object.entries(HOUSE).map(([name, genome]) => ({ name, genome }));
  const first = solve(field, { seed: 3 });
  const again = solve(field, { seed: 3 });
  assert.equal(first.genome, again.genome);
  assert.ok(first.genome <= GENOME_MAX);

  const total = (genome) => field.reduce((sum, s) => sum + play(unpack(genome), unpack(s.genome))[0], 0);
  assert.equal(first.points, total(first.genome));
  for (const genome of Object.values(HOUSE)) assert.ok(first.points >= total(genome));
});

test("describe reads the classics correctly", () => {
  const tft = describe(HOUSE["house/tit-for-tat"]);
  assert.ok(tft.includes("opens with cooperate"));
  assert.ok(tft.includes("never defects first against tit for tat"));
  assert.ok(tft.includes("leaves an unconditional cooperator alone"));
  assert.ok(tft.includes("holds its ground against a pure defector"));

  const alld = describe(HOUSE["house/always-defect"]);
  assert.ok(alld.includes("opens with defect"));
  assert.ok(alld.includes("defects 200 of 200 rounds against an unconditional cooperator"));

  assert.ok(describe(HOUSE["house/always-cooperate"]).includes("gets exploited by a pure defector (0 points)"));
  assert.ok(describe(HOUSE["house/tit-for-two-tats"]).includes("recovers cooperation after an early defection"));
});

test("calldata matches what cast produces", () => {
  // cast calldata "enter(uint72)" 1180591620717411303423
  assert.equal(enterData((1n << 70n) - 1n), "0xf77fc1e200000000000000000000000000000000000000000000003fffffffffffffffff");
  // cast calldata "duel(string)" heyi
  assert.equal(
    duelData("heyi"),
    "0x30bf721a" +
      "0000000000000000000000000000000000000000000000000000000000000020" +
      "0000000000000000000000000000000000000000000000000000000000000004" +
      "6865796900000000000000000000000000000000000000000000000000000000",
  );
});

test("decodeTable rejects a truncated response", () => {
  assert.throws(() => decodeTable("0x" + "00".repeat(40)), /Short response/);
});

test("the site ships the same engine as the skill", () => {
  const skill = readFileSync(new URL("../../skills/parley/scripts/engine.mjs", import.meta.url), "utf8");
  const site = readFileSync(new URL("../../web/lib/engine.mjs", import.meta.url), "utf8");
  assert.equal(site, skill);
});
