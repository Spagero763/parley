// Fills a local anvil chain with a plausible field for working on the page.
// anvil --auto-impersonate must be running on RPC. Prints the Parley address.
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { HOUSE, GENOME_MAX, randomGenome, solve } from "../../skills/parley/scripts/engine.mjs";
import { duelData, enterData } from "../../skills/parley/scripts/chain.mjs";

const RPC = process.env.RPC ?? "http://127.0.0.1:8545";
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const DEPLOYER_KEY = "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80";

const NAMES = [
  "ngozi", "tunde7", "quietriver", "mossback", "ledgerfox", "obsidian", "sable", "kestrel", "ninefold",
  "papaya", "brackish", "halcyon", "orrery", "tamarind", "lowtide", "vantage", "juniper", "cobalt9",
  "marrow", "quill", "saffron", "tessera", "umbra", "wren", "yarrow", "zephyr88", "ardent", "bellows",
  "cinder", "driftwood", "ember", "fathom", "gantry", "harbor", "ingot", "jetsam",
];

function run(bin, args) {
  const out = spawnSync(bin, args, { cwd: ROOT, encoding: "utf8" });
  if (out.status !== 0) throw new Error(`${bin} ${args.slice(0, 4).join(" ")}\n${out.stderr}`);
  return out.stdout;
}

const rpc = (method, params) => run("cast", ["rpc", method, ...params.map((p) => (typeof p === "string" ? p : JSON.stringify(p))), "--rpc-url", RPC]);

function deploy(target, args = []) {
  const out = run("forge", ["create", target, "--rpc-url", RPC, "--private-key", DEPLOYER_KEY, "--broadcast", "--json", ...(args.length ? ["--constructor-args", ...args] : [])]);
  return JSON.parse(out.slice(out.indexOf("{"))).deployedTo;
}

let seed = 4242;
const random = () => {
  seed = (seed + 0x6d2b79f5) >>> 0;
  let t = seed;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

function mutate(genome, flips) {
  let g = genome;
  for (let i = 0; i < flips; i++) g ^= 1n << BigInt(Math.floor(random() * 70));
  return g & GENOME_MAX;
}

const registry = deploy("test/utils/MockAgentId.sol:MockAgentId");
const parley = deploy("src/Parley.sol:Parley", [registry]);

const field = Object.values(HOUSE).map((genome) => ({ genome }));
const house = Object.values(HOUSE);
const wallets = NAMES.map((_, i) => "0x" + (0x5000 + i).toString(16).padStart(40, "0"));

NAMES.forEach((name, i) => {
  const wallet = wallets[i];
  const roll = random();
  let genome;
  if (roll < 0.4) genome = solve(field, { seed: i + 1, restarts: 12 }).genome;
  else if (roll < 0.75) genome = mutate(house[Math.floor(random() * house.length)], 1 + Math.floor(random() * 5));
  else genome = randomGenome(random);

  rpc("anvil_setBalance", [wallet, "0xde0b6b3a7640000"]);
  run("cast", ["send", registry, "set(address,string)", wallet, name, "--rpc-url", RPC, "--private-key", DEPLOYER_KEY]);
  rpc("evm_increaseTime", [String(1800 + Math.floor(random() * 14000))]);
  run("cast", ["send", parley, enterData(genome), "--unlocked", "--from", wallet, "--rpc-url", RPC]);
  field.push({ genome });
});

for (let k = 0; k < 14; k++) {
  const a = Math.floor(random() * NAMES.length);
  let b = Math.floor(random() * NAMES.length);
  if (b === a) b = (a + 1) % NAMES.length;
  const rival = random() < 0.2 ? "house/tit-for-tat" : NAMES[b];
  rpc("evm_increaseTime", [String(600 + Math.floor(random() * 3000))]);
  run("cast", ["send", parley, duelData(rival), "--unlocked", "--from", wallets[a], "--rpc-url", RPC]);
}

console.log(parley);
