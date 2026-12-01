#!/usr/bin/env node
import { GENOME_MAX, describe, play, solve, standings, unpack } from "./engine.mjs";
import { CHAIN_ID, deployment, duelData, enterData, readDuels, readField, readSeatOfHolder } from "./chain.mjs";

const USAGE = `parley <command> [options]

  standings [--top 20] [--name <name>]      the live table
  seat --address <wallet>                   the seat held by that wallet's name
  propose --address <wallet> [--seed 1]     work out a strategy against the current field
  rate --genome <n> [--name <name>]         where a strategy of your own would rank right now
  enter --address <wallet> --genome <n>     build the call that takes or updates the seat
  duel --address <wallet> --rival <name>    build the call that duels a seated name
  match --a <name> --b <name>               how two seated names fare against each other
  duels [--last 20]                         recent duels

  --json   machine-readable output`;

function parse(argv) {
  const [command, ...rest] = argv;
  const options = {};
  for (let i = 0; i < rest.length; i++) {
    if (!rest[i].startsWith("--")) throw new Error(`Unexpected argument ${rest[i]}`);
    const key = rest[i].slice(2);
    if (key === "json") options.json = true;
    else options[key] = rest[++i];
  }
  return { command, options };
}

function need(options, key) {
  if (options[key] === undefined) throw new Error(`Missing --${key}`);
  return options[key];
}

function genomeOf(text) {
  if (!/^(\d+|0x[0-9a-f]+)$/i.test(text)) throw new Error("A genome is a whole number below 2^70.");
  const genome = BigInt(text);
  if (genome < 0n || genome > GENOME_MAX) throw new Error("A genome is a whole number below 2^70.");
  return genome;
}

const label = (name) => (name.startsWith("house/") ? name : `${name}.ai`);
const bare = (name) =>
  name
    .normalize("NFKC")
    .replace(/\p{Cf}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/\.ai$/, "");
const hex = (genome) => "0x" + genome.toString(16).padStart(18, "0");

function callFor(wallet, to, inputData) {
  return {
    binanceChainId: String(CHAIN_ID),
    from: wallet,
    to,
    value: "0",
    inputData,
    preview: `baw contract-call preview --binanceChainId ${CHAIN_ID} --from ${wallet} --to ${to} --value 0 --inputData ${inputData} --json`,
  };
}

function row(r) {
  return {
    rank: r.rank,
    name: label(r.name),
    house: r.house,
    mean: Number(r.mean.toFixed(2)),
    points: r.points,
    wins: r.wins,
    draws: r.draws,
    losses: r.losses,
    genome: r.genome.toString(),
  };
}

function printTable(rows) {
  console.log("rank  mean     w/d/l         name");
  for (const r of rows) {
    const record = `${r.wins}/${r.draws}/${r.losses}`;
    console.log(`${String(r.rank).padStart(4)}  ${r.mean.toFixed(2).padStart(7)}  ${record.padEnd(12)}  ${r.name}`);
  }
}

const commands = {
  async standings(options) {
    const { parley } = deployment();
    const rows = standings(await readField(parley)).map(row);
    const top = rows.slice(0, Number(options.top ?? 20));
    const mine = options.name ? rows.find((r) => r.name === label(bare(options.name))) : undefined;
    if (options.json) return { seats: rows.length, top, mine };
    console.log(`${rows.length} seats`);
    printTable(mine && !top.includes(mine) ? [...top, mine] : top);
  },

  async seat(options) {
    const { parley } = deployment();
    const seat = await readSeatOfHolder(parley, need(options, "address"));
    if (!seat.name) throw new Error("This wallet holds no Agent ID.");
    const out = { name: label(seat.name), seated: seat.seated };
    if (seat.seated) {
      const rows = standings(await readField(parley));
      const mine = rows.find((r) => r.name === seat.name);
      Object.assign(out, row(mine), { seats: rows.length, changes: seat.changes, traits: describe(seat.genome) });
    }
    if (options.json) return out;
    if (!seat.seated) return console.log(`${out.name} has no seat yet.`);
    console.log(`${out.name}: rank ${out.rank} of ${out.seats}, ${out.mean} points a match`);
    for (const t of out.traits) console.log(`  ${t}`);
  },

  async propose(options) {
    const { parley } = deployment();
    const wallet = need(options, "address");
    const seat = await readSeatOfHolder(parley, wallet);
    if (!seat.name) throw new Error("This wallet holds no Agent ID.");

    const field = await readField(parley);
    const others = field.filter((s) => s.name !== seat.name);
    const best = solve(others, { seed: Number(options.seed ?? 1) });
    const projected = standings([...others, { name: seat.name, genome: best.genome, since: Date.now() / 1000, house: false }]);
    const mine = projected.find((r) => r.name === seat.name);
    const me = unpack(best.genome);
    const versus = projected
      .filter((r) => r.name !== seat.name)
      .slice(0, 8)
      .map((r) => {
        const [yours, theirs] = play(me, unpack(r.genome));
        return { name: label(r.name), yours, theirs };
      });

    const out = {
      name: label(seat.name),
      seated: seat.seated,
      current: seat.seated ? row(standings(field).find((r) => r.name === seat.name)) : null,
      proposal: {
        genome: best.genome.toString(),
        hex: hex(best.genome),
        mean: Number(best.mean.toFixed(2)),
        projectedRank: mine.rank,
        seats: projected.length,
        traits: describe(best.genome),
        versusLeaders: versus,
      },
      unchanged: seat.seated && seat.genome === best.genome,
    };
    out.call = out.unchanged ? null : callFor(wallet, parley, enterData(best.genome));
    if (options.json) return out;
    console.log(`${out.name}: proposed genome ${out.proposal.genome}`);
    console.log(`projected rank ${mine.rank} of ${projected.length}, ${out.proposal.mean} points a match`);
    for (const t of out.proposal.traits) console.log(`  ${t}`);
    for (const v of versus) console.log(`  vs ${v.name}: ${v.yours} to ${v.theirs}`);
    if (out.unchanged) console.log("This is already the strategy in the seat.");
    else console.log(`\n${out.call.preview}`);
  },

  async rate(options) {
    const { parley } = deployment();
    const genome = genomeOf(need(options, "genome"));
    const me = options.name ? bare(options.name) : "";
    const others = (await readField(parley)).filter((s) => s.name !== me);
    const projected = standings([...others, { name: me, genome, since: Date.now() / 1000, house: false }]);
    const mine = projected.find((r) => r.name === me);
    const strategy = unpack(genome);
    const out = {
      genome: genome.toString(),
      mean: Number(mine.mean.toFixed(2)),
      projectedRank: mine.rank,
      seats: projected.length,
      record: { wins: mine.wins, draws: mine.draws, losses: mine.losses },
      traits: describe(genome),
      versusLeaders: projected
        .filter((r) => r.name !== me)
        .slice(0, 8)
        .map((r) => {
          const [yours, theirs] = play(strategy, unpack(r.genome));
          return { name: label(r.name), yours, theirs };
        }),
    };
    if (options.json) return out;
    console.log(`rank ${out.projectedRank} of ${out.seats}, ${out.mean} points a match`);
    for (const t of out.traits) console.log(`  ${t}`);
    for (const v of out.versusLeaders) console.log(`  vs ${v.name}: ${v.yours} to ${v.theirs}`);
  },

  async enter(options) {
    const { parley } = deployment();
    const genome = genomeOf(need(options, "genome"));
    const out = { genome: genome.toString(), traits: describe(genome), call: callFor(need(options, "address"), parley, enterData(genome)) };
    if (options.json) return out;
    console.log(out.call.preview);
  },

  async duel(options) {
    const { parley } = deployment();
    const wallet = need(options, "address");
    const rival = bare(need(options, "rival"));
    const [seat, field] = await Promise.all([readSeatOfHolder(parley, wallet), readField(parley)]);
    if (!seat.seated) throw new Error("Take a seat before duelling.");
    const them = field.find((s) => s.name === rival);
    if (!them) throw new Error(`${label(rival)} has no seat.`);
    if (them.name === seat.name) throw new Error("A seat cannot duel itself.");
    const [yours, theirs] = play(unpack(seat.genome), unpack(them.genome));
    const out = { you: label(seat.name), rival: label(rival), yours, theirs, call: callFor(wallet, parley, duelData(them.name)) };
    if (options.json) return out;
    console.log(`${out.you} ${yours} to ${theirs} ${out.rival}`);
    console.log(`\n${out.call.preview}`);
  },

  async match(options) {
    const { parley } = deployment();
    const field = await readField(parley);
    const find = (name) => {
      const seat = field.find((s) => s.name === bare(name));
      if (!seat) throw new Error(`${label(bare(name))} has no seat.`);
      return seat;
    };
    const a = find(need(options, "a"));
    const b = find(need(options, "b"));
    const [x, y] = play(unpack(a.genome), unpack(b.genome));
    const out = { a: label(a.name), b: label(b.name), scoreA: x, scoreB: y };
    if (options.json) return out;
    console.log(`${out.a} ${x} to ${y} ${out.b}`);
  },

  async duels(options) {
    const { parley } = deployment();
    const [log, field] = await Promise.all([readDuels(parley, Number(options.last ?? 20)), readField(parley)]);
    const out = log.duels.reverse().map((d) => ({
      challenger: label(field[d.challenger].name),
      rival: label(field[d.rival].name),
      challengerScore: d.challengerScore,
      rivalScore: d.rivalScore,
      at: new Date(d.at * 1000).toISOString(),
    }));
    if (options.json) return { total: log.total, duels: out };
    for (const d of out) console.log(`${d.at}  ${d.challenger} ${d.challengerScore} to ${d.rivalScore} ${d.rival}`);
  },
};

const { command, options } = parse(process.argv.slice(2));
if (!command || !commands[command]) {
  console.log(USAGE);
  process.exit(command ? 1 : 0);
}
try {
  const out = await commands[command](options);
  if (out !== undefined) console.log(JSON.stringify({ success: true, data: out }, null, 2));
} catch (error) {
  if (options.json) console.log(JSON.stringify({ success: false, error: error.message }, null, 2));
  else console.error(error.message);
  process.exit(1);
}
