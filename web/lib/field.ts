import "server-only";
import { cacheLife } from "next/cache";
import { createPublicClient, fallback, http, isAddress } from "viem";
import { parleyAbi } from "./abi";
import { HOUSE, standings } from "./engine.mjs";

export type SeatRow = {
  name: string;
  genome: string;
  since: number;
  house: boolean;
  index: number;
  rank: number;
  points: number;
  matches: number;
  mean: number;
  wins: number;
  draws: number;
  losses: number;
};

export type DuelRow = {
  challenger: string;
  rival: string;
  challengerScore: number;
  rivalScore: number;
  at: number;
};

export type MoveRow = { name: string; genome: string; at: number };

export type Field = {
  live: boolean;
  address: string | null;
  rows: SeatRow[];
  duels: DuelRow[];
  duelCount: number;
  moves: MoveRow[];
  moveCount: number;
};

const PUBLIC_RPCS = [
  "https://bsc-dataseed.bnbchain.org",
  "https://bsc-rpc.publicnode.com",
  "https://rpc-bsc.48.club",
];

function rank(seats: { name: string; genome: bigint; since: number; house: boolean; index: number }[]): SeatRow[] {
  return standings(seats).map((r) => ({ ...r, genome: r.genome.toString() }));
}

function houseOnly(): Field {
  const seats = Object.entries(HOUSE).map(([name, genome], index) => ({ name, genome, since: 0, house: true, index }));
  return { live: false, address: null, rows: rank(seats), duels: [], duelCount: 0, moves: [], moveCount: seats.length };
}

export async function getField(): Promise<Field> {
  "use cache";
  cacheLife("seconds");

  const address = process.env.PARLEY_ADDRESS;
  if (!address || !isAddress(address)) return houseOnly();

  const urls = process.env.BSC_RPC_URL ? [process.env.BSC_RPC_URL] : PUBLIC_RPCS;
  const client = createPublicClient({ transport: fallback(urls.map((url) => http(url, { timeout: 15_000 }))) });
  const contract = { address, abi: parleyAbi } as const;

  const [seatCount, moveCount, duelCount] = await Promise.all([
    client.readContract({ ...contract, functionName: "seats" }),
    client.readContract({ ...contract, functionName: "moveCount" }),
    client.readContract({ ...contract, functionName: "duelCount" }),
  ]);

  const seats: { name: string; genome: bigint; since: number; house: boolean; index: number }[] = [];
  for (let from = 0n; from < seatCount; from += 200n) {
    const [names, genomes, since, house] = await client.readContract({
      ...contract,
      functionName: "table",
      args: [from, 200n],
    });
    names.forEach((name, i) =>
      seats.push({ name, genome: genomes[i], since: Number(since[i]), house: house[i], index: Number(from) + i }),
    );
  }

  const moveFrom = moveCount > 1000n ? moveCount - 1000n : 0n;
  const duelFrom = duelCount > 60n ? duelCount - 60n : 0n;
  const [moveLog, duelLog] = await Promise.all([
    client.readContract({ ...contract, functionName: "moves", args: [moveFrom, 1000n] }),
    client.readContract({ ...contract, functionName: "duels", args: [duelFrom, 60n] }),
  ]);
  const nameAt = (index: number) => seats[index]?.name ?? "";

  return {
    live: true,
    address,
    rows: rank(seats),
    moves: moveLog.map((m) => ({ name: nameAt(m.seat), genome: m.genome.toString(), at: m.at })).reverse(),
    moveCount: Number(moveCount),
    duels: duelLog
      .map((d) => ({
        challenger: nameAt(d.challenger),
        rival: nameAt(d.rival),
        challengerScore: d.challengerScore,
        rivalScore: d.rivalScore,
        at: d.at,
      }))
      .reverse(),
    duelCount: Number(duelCount),
  };
}
