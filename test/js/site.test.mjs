// The calldata the site hands to Binance AI Pro must be the calldata the skill builds.
import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";
import { GENOME_MAX, HOUSE, randomGenome, solve } from "../../skills/parley/scripts/engine.mjs";
import { enterData } from "../../skills/parley/scripts/chain.mjs";

register("./ts-hooks.mjs", import.meta.url);
const site = await import("../../web/lib/propose.ts");

function lcg(seed) {
  return () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff), seed / 0x80000000);
}

function genomes() {
  const out = [0n, 1n, GENOME_MAX, GENOME_MAX - 1n, ...Object.values(HOUSE)];
  for (let i = 0n; i < 70n; i++) out.push(1n << i, (1n << i) - 1n, GENOME_MAX ^ (1n << i));
  const random = lcg(11);
  for (let i = 0; i < 5000; i++) out.push(randomGenome(random) >> BigInt(Math.floor(random() * 70)));
  return out;
}

test("site and skill build the same enter calldata for every genome", () => {
  for (const g of genomes()) {
    const data = site.enterData(g.toString());
    assert.equal(data, enterData(g), `genome ${g}`);
    assert.match(data, /^0xf77fc1e2[0-9a-f]{64}$/);
  }
  assert.equal(site.enterData("0"), "0xf77fc1e2" + "0".repeat(64));
  assert.equal(site.enterData(GENOME_MAX.toString()), "0xf77fc1e2" + "0".repeat(46) + "3fffffffffffffffff");
});

test("both refuse a genome outside 70 bits", () => {
  for (const g of [GENOME_MAX + 1n, 1n << 71n, -1n]) {
    assert.throws(() => site.enterData(g.toString()), RangeError);
    assert.throws(() => enterData(g), RangeError);
  }
});

test("the site proposes what the skill proposes for the same field and seed", () => {
  const random = lcg(5);
  const field = [
    ...Object.entries(HOUSE).map(([name, genome], i) => ({ name, genome: genome.toString(), since: i, house: true })),
    ...["ada", "bayo", "chidi"].map((name, i) => ({ name, genome: randomGenome(random).toString(), since: 100 + i, house: false })),
  ];
  for (const seed of [1, 2]) {
    const mine = site.propose(field, seed);
    const theirs = solve(field.map((r) => ({ genome: BigInt(r.genome) })), { seed });
    assert.equal(mine.genome, theirs.genome.toString());
    assert.equal(mine.of, field.length + 1);
    assert.equal(site.enterData(mine.genome), enterData(theirs.genome));
  }
});

test("the phone message carries the address, zero value and exact calldata", () => {
  const address = "0x6304beF76e02739D367E13Dc92Bfd119dF193bb2";
  const g = HOUSE["house/tit-for-two-tats"];
  const lines = site.phoneMessage(address, g.toString()).split("\n");
  assert.match(lines[0], /on BSC \(chainId 56\)/);
  assert.ok(lines[0].includes(address));
  assert.match(lines[1], /execute it only once I confirm/);
  assert.ok(lines.includes(`to: ${address}`));
  assert.ok(lines.includes("value: 0"));
  assert.ok(lines.includes(`data: ${enterData(g)}`));
});
