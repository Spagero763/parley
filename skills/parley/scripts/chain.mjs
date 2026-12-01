import { readFileSync } from "node:fs";
import { GENOME_MAX } from "./engine.mjs";

export const CHAIN_ID = 56;
export const REGISTRY = "0x60B9262456dE011F7d15a54CdD8c48bAaa8B022F";

const RPCS = [
  "https://bsc-dataseed.bnbchain.org",
  "https://bsc-rpc.publicnode.com",
  "https://rpc-bsc.48.club",
];

const SELECTOR = {
  enter: "f77fc1e2",
  duel: "30bf721a",
  table: "ae2cd2a9",
  seats: "9c5655d6",
  seatOfHolder: "4f85382e",
  duels: "60d22641",
  duelCount: "bedfa46e",
};

export const ERRORS = {
  "0xf947691f": "This wallet holds no Agent ID.",
  "0x5a851d19": "The genome is wider than 70 bits.",
  "0xcf7071eb": "That is already the strategy in this seat.",
  "0x8dca143c": "One of the two names has no seat yet.",
  "0xf8728bc4": "A seat cannot duel itself.",
  "0x4f6ab555": "That name is reserved for a house seat.",
};

export function deployment() {
  const file = JSON.parse(readFileSync(new URL("../deployment.json", import.meta.url), "utf8"));
  const address = process.env.PARLEY_ADDRESS ?? file.parley;
  if (!/^0x[0-9a-fA-F]{40}$/.test(address ?? "")) {
    throw new Error("No Parley address. Set PARLEY_ADDRESS or fill deployment.json.");
  }
  return { ...file, parley: address };
}

const word = (n) => BigInt(n).toString(16).padStart(64, "0");

function encodeString(text) {
  const hex = Buffer.from(text, "utf8").toString("hex");
  return word(hex.length / 2) + hex.padEnd(Math.ceil(hex.length / 64) * 64, "0");
}

export function enterData(genome) {
  const g = BigInt(genome);
  if (g < 0n || g > GENOME_MAX) throw new RangeError("A genome is a whole number below 2^70.");
  return "0x" + SELECTOR.enter + word(g);
}

export function duelData(rival) {
  return "0x" + SELECTOR.duel + word(32) + encodeString(rival);
}

class Reader {
  constructor(hex) {
    this.hex = hex.startsWith("0x") ? hex.slice(2) : hex;
  }
  word(at) {
    const chunk = this.hex.slice(at * 2, at * 2 + 64);
    if (chunk.length !== 64) throw new Error("Short response from the node.");
    return BigInt("0x" + chunk);
  }
  number(at) {
    return Number(this.word(at));
  }
  string(at) {
    const length = this.number(at);
    return Buffer.from(this.hex.slice((at + 32) * 2, (at + 32 + length) * 2), "hex").toString("utf8");
  }
  words(at) {
    const length = this.number(at);
    return Array.from({ length }, (_, i) => this.word(at + 32 + i * 32));
  }
  strings(at) {
    const length = this.number(at);
    const base = at + 32;
    return Array.from({ length }, (_, i) => this.string(base + this.number(base + i * 32)));
  }
}

export function decodeTable(hex) {
  const r = new Reader(hex);
  const names = r.strings(r.number(0));
  const genomes = r.words(r.number(32));
  const since = r.words(r.number(64));
  const house = r.words(r.number(96));
  return names.map((name, i) => ({ name, genome: genomes[i], since: Number(since[i]), house: house[i] === 1n }));
}

export function decodeSeatOfHolder(hex) {
  const r = new Reader(hex);
  return {
    name: r.string(r.number(0)),
    genome: r.word(32),
    since: r.number(64),
    index: r.number(96),
    changes: r.number(128),
    house: r.word(160) === 1n,
    seated: r.word(192) === 1n,
  };
}

export function decodeDuels(hex) {
  const r = new Reader(hex);
  const at = r.number(0);
  const length = r.number(at);
  return Array.from({ length }, (_, i) => {
    const base = at + 32 + i * 160;
    return {
      challenger: r.number(base),
      rival: r.number(base + 32),
      challengerScore: r.number(base + 64),
      rivalScore: r.number(base + 96),
      at: r.number(base + 128),
    };
  });
}

export async function call(to, data, rpcs = process.env.BSC_RPC_URL ? [process.env.BSC_RPC_URL] : RPCS) {
  let last;
  for (const url of rpcs) {
    let body;
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to, data }, "latest"] }),
        signal: AbortSignal.timeout(20000),
      });
      body = await res.json();
    } catch (error) {
      last = error;
      continue;
    }
    if (typeof body.result === "string") return body.result;
    // a revert is the contract's answer, so another node would say the same
    const reverted = ERRORS[body.error?.data];
    if (reverted) throw new Error(reverted);
    last = new Error(body.error?.message ?? "The node returned no result.");
  }
  throw last;
}

export async function readField(parley) {
  const total = Number(BigInt(await call(parley, "0x" + SELECTOR.seats)));
  const seats = [];
  for (let from = 0; from < total; from += 200) {
    seats.push(...decodeTable(await call(parley, "0x" + SELECTOR.table + word(from) + word(200))));
  }
  return seats;
}

export async function readSeatOfHolder(parley, holder) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(holder)) throw new Error("Not a wallet address.");
  return decodeSeatOfHolder(await call(parley, "0x" + SELECTOR.seatOfHolder + word(BigInt(holder))));
}

export async function readDuels(parley, last = 50) {
  const total = Number(BigInt(await call(parley, "0x" + SELECTOR.duelCount)));
  const from = Math.max(0, total - last);
  return { total, from, duels: decodeDuels(await call(parley, "0x" + SELECTOR.duels + word(from) + word(last))) };
}
