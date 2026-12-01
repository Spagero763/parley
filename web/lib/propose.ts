import { GENOME_MAX, describe, solve, standings } from "./engine.mjs";

export type Rival = { name: string; genome: string; since: number; house: boolean };

export type Proposal = {
  genome: string;
  mean: number;
  rank: number;
  of: number;
  traits: string[];
};

const ME = "\u0000you";

export function propose(field: Rival[], seed: number): Proposal {
  const best = solve(
    field.map((r) => ({ genome: BigInt(r.genome) })),
    { seed },
  );
  const seats = [
    ...field.map((r) => ({ ...r, genome: BigInt(r.genome) })),
    { name: ME, genome: best.genome, since: Number.MAX_SAFE_INTEGER, house: false },
  ];
  const rows = standings(seats);
  const mine = rows.find((r) => r.name === ME)!;
  return {
    genome: best.genome.toString(),
    mean: mine.mean,
    rank: mine.rank,
    of: rows.length,
    traits: describe(best.genome),
  };
}

export const ENTER_SELECTOR = "0xf77fc1e2";

export function enterData(genome: string): string {
  const g = BigInt(genome);
  if (g < 0n || g > GENOME_MAX) throw new RangeError("A genome is a whole number below 2^70.");
  return ENTER_SELECTOR + g.toString(16).padStart(64, "0");
}

export function phoneMessage(address: string, genome: string): string {
  return [
    `Using my Agentic Wallet on BSC (chainId 56), run the contract call below on Parley ${address}.`,
    "Preview it for me and execute it only once I confirm. When done, send me the BscScan link.",
    "",
    "Call 1: enter, files my strategy card for my Agent ID",
    `to: ${address}`,
    "value: 0",
    `data: ${enterData(genome)}`,
  ].join("\n");
}
