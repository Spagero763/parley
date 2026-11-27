// Writes the match vectors that test/Vectors.t.sol replays through the contract.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { HOUSE, bitmap, play, randomGenome, replay, unpack } from "./engine.mjs";

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function build(count = 400, seed = 0x5eed) {
  const random = mulberry32(seed);
  const house = Object.values(HOUSE);
  const pairs = [];
  for (const a of house) for (const b of house) pairs.push([a, b]);
  while (pairs.length < count) {
    const pick = () => (random() < 0.2 ? house[Math.floor(random() * house.length)] : randomGenome(random));
    pairs.push([pick(), pick()]);
  }

  const hex = (n) => "0x" + BigInt(n).toString(16);
  const out = { a: [], b: [], scoreA: [], scoreB: [], movesA: [], movesB: [] };
  for (const [a, b] of pairs) {
    const [x, y] = play(unpack(a), unpack(b));
    const moves = replay(unpack(a), unpack(b));
    out.a.push(hex(a));
    out.b.push(hex(b));
    out.scoreA.push(hex(x));
    out.scoreB.push(hex(y));
    out.movesA.push(hex(bitmap(moves.movesA)));
    out.movesB.push(hex(bitmap(moves.movesB)));
  }
  return JSON.stringify(out, null, 1) + "\n";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  writeFileSync(new URL("../../../test/vectors.json", import.meta.url), build());
  console.log("wrote test/vectors.json");
}
