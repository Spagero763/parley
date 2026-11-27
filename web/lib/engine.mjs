// The same game the contract referees. test/Vectors.t.sol holds the two to identical results.

export const ROUNDS = 200;
export const GENOME_BITS = 70n;
export const GENOME_MAX = (1n << GENOME_BITS) - 1n;

export function unpack(genome) {
  const g = BigInt(genome);
  return {
    lo: Number(g & 0xffffffffn),
    hi: Number((g >> 32n) & 0xffffffffn),
    premise: Number((g >> 64n) & 63n),
  };
}

export function pack({ lo, hi, premise }) {
  return (BigInt(premise & 63) << 64n) | (BigInt(hi >>> 0) << 32n) | BigInt(lo >>> 0);
}

function moveOf(s, h) {
  return h < 32 ? (s.lo >>> h) & 1 : (s.hi >>> (h - 32)) & 1;
}

export function play(a, b, rounds = ROUNDS) {
  let ha = a.premise;
  let hb = b.premise;
  let sa = 0;
  let sb = 0;
  for (let i = 0; i < rounds; i++) {
    const ma = moveOf(a, ha);
    const mb = moveOf(b, hb);
    if (ma === 0) {
      if (mb === 0) {
        sa += 3;
        sb += 3;
      } else sb += 5;
    } else if (mb === 0) sa += 5;
    else {
      sa += 1;
      sb += 1;
    }
    ha = ((ha << 2) | (ma << 1) | mb) & 63;
    hb = ((hb << 2) | (mb << 1) | ma) & 63;
  }
  return [sa, sb];
}

export function replay(a, b, rounds = ROUNDS) {
  const movesA = new Uint8Array(rounds);
  const movesB = new Uint8Array(rounds);
  let ha = a.premise;
  let hb = b.premise;
  for (let i = 0; i < rounds; i++) {
    const ma = moveOf(a, ha);
    const mb = moveOf(b, hb);
    movesA[i] = ma;
    movesB[i] = mb;
    ha = ((ha << 2) | (ma << 1) | mb) & 63;
    hb = ((hb << 2) | (mb << 1) | ma) & 63;
  }
  return { movesA, movesB };
}

export function bitmap(moves) {
  let word = 0n;
  for (let i = 0; i < moves.length; i++) if (moves[i]) word |= 1n << BigInt(i);
  return word;
}

function tableOf(rule) {
  let g = 0n;
  for (let h = 0; h < 64; h++) {
    const theirs = h & 1;
    const mine = (h >> 1) & 1;
    const theirsBefore = (h >> 2) & 1;
    if (rule(theirs, mine, theirsBefore)) g |= 1n << BigInt(h);
  }
  return g;
}

export const HOUSE = {
  "house/always-cooperate": 0n,
  "house/always-defect": (1n << 64n) - 1n,
  "house/tit-for-tat": tableOf((t) => t),
  "house/suspicious-tit-for-tat": tableOf((t) => t) | (1n << 64n),
  "house/tit-for-two-tats": tableOf((t, _m, tb) => t & tb),
  "house/two-tits-for-tat": tableOf((t, _m, tb) => t | tb),
  "house/grim": tableOf((t, m) => t | m),
  "house/pavlov": tableOf((t, m) => t ^ m),
};

// seats: [{ name, genome, since, house }]. Each seat meets every other seat once.
export function standings(seats) {
  const groups = new Map();
  for (const seat of seats) {
    const k = BigInt(seat.genome).toString();
    const g = groups.get(k);
    if (g) g.count += 1;
    else groups.set(k, { strategy: unpack(seat.genome), count: 1, index: groups.size });
  }
  const unique = [...groups.values()];
  const n = unique.length;
  const scores = new Uint16Array(n * n);
  for (let i = 0; i < n; i++) {
    for (let j = i; j < n; j++) {
      const [x, y] = play(unique[i].strategy, unique[j].strategy);
      scores[i * n + j] = x;
      scores[j * n + i] = y;
    }
  }

  const matches = seats.length - 1;
  const rows = seats.map((seat) => {
    const u = groups.get(BigInt(seat.genome).toString()).index;
    let points = -scores[u * n + u];
    let wins = 0;
    let draws = -1;
    let losses = 0;
    for (let v = 0; v < n; v++) {
      const mine = scores[u * n + v];
      const theirs = scores[v * n + u];
      points += mine * unique[v].count;
      if (mine > theirs) wins += unique[v].count;
      else if (mine < theirs) losses += unique[v].count;
      else draws += unique[v].count;
    }
    return { ...seat, points, matches, mean: matches > 0 ? points / matches : 0, wins, draws, losses };
  });

  rows.sort((p, q) => q.points - p.points || Number(p.since) - Number(q.since) || (p.name < q.name ? -1 : 1));
  let rank = 0;
  for (const row of rows) row.rank = ++rank;
  return rows;
}

// Plain-language read of a genome, from how it actually plays the classic probes.
export function describe(genome) {
  const s = unpack(genome);
  const probe = (name) => unpack(HOUSE[name]);
  const vsCooperator = replay(s, probe("house/always-cooperate")).movesA;
  const vsTitForTat = replay(s, probe("house/tit-for-tat"));
  const vsDefector = play(s, probe("house/always-defect"));
  const vsSuspicious = replay(s, probe("house/suspicious-tit-for-tat"));

  const opens = moveOf(s, s.premise) === 0 ? "cooperate" : "defect";
  const nice = !vsTitForTat.movesA.includes(1);
  const exploits = vsCooperator.reduce((n, m) => n + m, 0);
  const tail = (m) => m.slice(-20).reduce((n, x) => n + x, 0);
  const forgives = tail(vsSuspicious.movesA) === 0 && tail(vsSuspicious.movesB) === 0;

  const traits = [];
  traits.push(`opens with ${opens}`);
  traits.push(nice ? "never defects first against tit for tat" : "defects first against tit for tat");
  if (exploits === 0) traits.push("leaves an unconditional cooperator alone");
  else traits.push(`defects ${exploits} of ${ROUNDS} rounds against an unconditional cooperator`);
  traits.push(
    vsDefector[0] >= 190
      ? "holds its ground against a pure defector"
      : `gets exploited by a pure defector (${vsDefector[0]} points)`,
  );
  traits.push(forgives ? "recovers cooperation after an early defection" : "does not settle back into cooperation after an early defection");
  return traits;
}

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

export function randomGenome(random) {
  const word = () => BigInt(Math.floor(random() * 4294967296));
  return (word() | (word() << 32n) | (word() << 64n)) & GENOME_MAX;
}

// Best reply to a field by seeded hill climbing over single-bit flips.
// field: [{ genome }]. Deterministic for a given field and seed.
export function solve(field, { seed = 1, restarts = 24 } = {}) {
  const weights = new Map();
  for (const seat of field) {
    const k = BigInt(seat.genome).toString();
    weights.set(k, (weights.get(k) ?? 0) + 1);
  }
  const rivals = [...weights].map(([k, count]) => ({ strategy: unpack(BigInt(k)), count }));
  const total = (genome) => {
    const s = unpack(genome);
    let sum = 0;
    for (const r of rivals) sum += play(s, r.strategy)[0] * r.count;
    return sum;
  };

  const random = mulberry32(seed);
  const common = [...weights].sort((p, q) => q[1] - p[1]).slice(0, 12).map(([k]) => BigInt(k));
  const starts = [...new Set([...Object.values(HOUSE), ...common])];
  while (starts.length < restarts) starts.push(randomGenome(random));

  const bits = Array.from({ length: Number(GENOME_BITS) }, (_, i) => BigInt(i));
  let best = { genome: 0n, points: -1 };
  for (const start of starts) {
    let genome = start & GENOME_MAX;
    let points = total(genome);
    let improved = true;
    while (improved) {
      improved = false;
      for (let i = bits.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [bits[i], bits[j]] = [bits[j], bits[i]];
      }
      for (const bit of bits) {
        const candidate = genome ^ (1n << bit);
        const score = total(candidate);
        if (score > points) {
          genome = candidate;
          points = score;
          improved = true;
        }
      }
    }
    if (points > best.points || (points === best.points && genome < best.genome)) best = { genome, points };
  }
  return { genome: best.genome, points: best.points, matches: field.length, mean: field.length ? best.points / field.length : 0 };
}
