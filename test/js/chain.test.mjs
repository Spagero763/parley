// Drives the command-line tool against a local chain: real ABI output in, decoded seats out.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { HOUSE } from "../../skills/parley/scripts/engine.mjs";
import { duelData, enterData } from "../../skills/parley/scripts/chain.mjs";

const PORT = 8599;
const RPC = `http://127.0.0.1:${PORT}`;
const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const CLI = fileURLToPath(new URL("../../skills/parley/scripts/parley.mjs", import.meta.url));

// anvil's published development accounts
const ADA = { address: "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266", key: "0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80" };
const BAYO = { address: "0x70997970C51812dc3A010C7d01b50e0d17dc79C8", key: "0x59c6995e998f97a5a0044966f0945389dc9e86dae88c7a8412f4603b6b78690d" };
const STRANGER = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC";

const has = (bin) => spawnSync(bin, ["--version"]).status === 0;
const skip = !has("anvil") || !has("forge") || !has("cast") ? "foundry is not on PATH" : false;

let anvil;
let parley;

function run(bin, args) {
  const out = spawnSync(bin, args, { cwd: ROOT, encoding: "utf8" });
  if (out.status !== 0) throw new Error(`${bin} ${args.join(" ")}\n${out.stderr}`);
  return out.stdout;
}

function deploy(target, args = []) {
  const out = run("forge", ["create", target, "--rpc-url", RPC, "--private-key", ADA.key, "--broadcast", "--json", ...(args.length ? ["--constructor-args", ...args] : [])]);
  return JSON.parse(out.slice(out.indexOf("{"))).deployedTo;
}

const send = (key, to, ...rest) => run("cast", ["send", to, ...rest, "--rpc-url", RPC, "--private-key", key]);

function cli(...args) {
  const out = spawnSync("node", [CLI, ...args, "--json"], {
    encoding: "utf8",
    env: { ...process.env, BSC_RPC_URL: RPC, PARLEY_ADDRESS: parley },
  });
  return JSON.parse(out.stdout);
}

before(async () => {
  if (skip) return;
  anvil = spawn("anvil", ["--port", String(PORT), "--silent"], { stdio: "ignore" });
  for (let i = 0; i < 100; i++) {
    if (spawnSync("cast", ["block-number", "--rpc-url", RPC]).status === 0) break;
    await new Promise((r) => setTimeout(r, 100));
  }
  const registry = deploy("test/utils/MockAgentId.sol:MockAgentId");
  parley = deploy("src/Parley.sol:Parley", [registry]);
  send(ADA.key, registry, "set(address,string)", ADA.address, "ada");
  send(ADA.key, registry, "set(address,string)", BAYO.address, "bayo");
});

after(() => anvil?.kill());

test("the built calldata is accepted by the contract", { skip }, () => {
  send(ADA.key, parley, enterData(HOUSE["house/always-defect"]));
  send(BAYO.key, parley, enterData(HOUSE["house/tit-for-tat"]));
  send(ADA.key, parley, duelData("bayo"));
});

test("standings decode every seat", { skip }, () => {
  const { success, data } = cli("standings", "--top", "50", "--name", "bayo.ai");
  assert.ok(success);
  assert.equal(data.seats, 10);
  assert.equal(data.top.filter((r) => r.house).length, 8);
  assert.equal(data.mine.name, "bayo.ai");
  assert.equal(data.mine.genome, HOUSE["house/tit-for-tat"].toString());
  assert.ok(data.top.some((r) => r.name === "ada.ai"));
  assert.ok(data.top.some((r) => r.name === "house/suspicious-tit-for-tat"));
});

test("seat reads a holder by wallet and refuses a stranger", { skip }, () => {
  const mine = cli("seat", "--address", ADA.address);
  assert.equal(mine.data.name, "ada.ai");
  assert.equal(mine.data.seated, true);
  assert.equal(mine.data.changes, 1);
  assert.equal(mine.data.seats, 10);

  const none = cli("seat", "--address", STRANGER);
  assert.equal(none.success, false);
  assert.match(none.error, /no Agent ID/);
});

test("propose returns a better strategy and a ready preview command", { skip }, () => {
  const { data } = cli("propose", "--address", ADA.address);
  assert.equal(data.name, "ada.ai");
  assert.ok(data.proposal.projectedRank <= data.current.rank);
  assert.ok(data.proposal.mean >= data.current.mean);
  assert.equal(data.call.to, parley);
  assert.equal(data.call.value, "0");
  assert.equal(data.call.inputData, enterData(BigInt(data.proposal.genome)));
  assert.ok(data.call.preview.startsWith(`baw contract-call preview --binanceChainId 56 --from ${ADA.address} --to ${parley}`));

  send(ADA.key, parley, data.call.inputData);
  const after = cli("seat", "--address", ADA.address);
  assert.equal(after.data.genome, data.proposal.genome);
  assert.equal(after.data.rank, data.proposal.projectedRank);
  assert.equal(cli("propose", "--address", ADA.address).data.unchanged, true);
});

test("duel previews the result and lists the recorded one", { skip }, () => {
  const preview = cli("duel", "--address", BAYO.address, "--rival", "ada.ai");
  assert.equal(preview.data.call.inputData, duelData("ada"));
  send(BAYO.key, parley, preview.data.call.inputData);

  const log = cli("duels");
  assert.equal(log.data.total, 2);
  assert.equal(log.data.duels[0].challenger, "bayo.ai");
  assert.equal(log.data.duels[0].rival, "ada.ai");
  assert.equal(log.data.duels[0].challengerScore, preview.data.yours);
  assert.equal(log.data.duels[0].rivalScore, preview.data.theirs);
  assert.equal(log.data.duels[1].challenger, "ada.ai");
  assert.deepEqual([log.data.duels[1].challengerScore, log.data.duels[1].rivalScore], [204, 199]);

  const self = cli("duel", "--address", ADA.address, "--rival", "ada");
  assert.match(self.error, /cannot duel itself/);
  const missing = cli("duel", "--address", ADA.address, "--rival", "nobody");
  assert.match(missing.error, /no seat/);
});

test("match compares two seated names", { skip }, () => {
  const { data } = cli("match", "--a", "house/always-cooperate", "--b", "house/always-defect");
  assert.deepEqual([data.scoreA, data.scoreB], [0, 1000]);
});

test("enter refuses anything but a whole number below 2^70", { skip }, () => {
  for (const genome of ["", " ", "1.5", "-1", "1e3", "1180591620717411303424"]) {
    const out = cli("enter", "--address", ADA.address, "--genome", genome);
    assert.equal(out.success, false, JSON.stringify(genome));
    assert.match(out.error, /below 2\^70/);
  }
  const max = cli("enter", "--address", ADA.address, "--genome", "0x3fffffffffffffffff");
  assert.equal(max.data.call.inputData, enterData((1n << 70n) - 1n));
});

test("rival names are matched the way the registry writes them", { skip }, () => {
  const { data } = cli("duel", "--address", BAYO.address, "--rival", " ADA.ai ");
  assert.equal(data.rival, "ada.ai");
  assert.equal(data.call.inputData, duelData("ada"));
});
