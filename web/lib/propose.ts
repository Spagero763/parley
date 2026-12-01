import { describe, solve, standings } from "./engine.mjs";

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
  return ENTER_SELECTOR + BigInt(genome).toString(16).padStart(64, "0");
}

export function phoneMessage(address: string, genome: string): string {
  return [
    "Preview a contract call on BSC, binanceChainId 56.",
    `To: ${address}`,
    "Value: 0",
    `Calldata: ${enterData(genome)}`,
    "",
    "It files my strategy card in Parley, a prisoner's dilemma table keyed to my Agent ID. Show me the preview and wait for my yes before you execute it.",
  ].join("\n");
}
