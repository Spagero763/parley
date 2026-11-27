export const ROUNDS: number;
export const GENOME_BITS: bigint;
export const GENOME_MAX: bigint;
export const HOUSE: Record<string, bigint>;

export type Strategy = { lo: number; hi: number; premise: number };
export type Seat = { name: string; genome: bigint; since: number; house: boolean };
export type Standing = {
  points: number;
  matches: number;
  mean: number;
  wins: number;
  draws: number;
  losses: number;
  rank: number;
};

export function unpack(genome: bigint | string | number): Strategy;
export function pack(strategy: Strategy): bigint;
export function play(a: Strategy, b: Strategy, rounds?: number): [number, number];
export function replay(a: Strategy, b: Strategy, rounds?: number): { movesA: Uint8Array; movesB: Uint8Array };
export function bitmap(moves: Uint8Array): bigint;
export function standings<T extends Seat>(seats: T[]): (T & Standing)[];
export function describe(genome: bigint | string): string[];
export function randomGenome(random: () => number): bigint;
export function solve(
  field: { genome: bigint }[],
  options?: { seed?: number; restarts?: number },
): { genome: bigint; points: number; matches: number; mean: number };
