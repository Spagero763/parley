"use client";

import { useRef, useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";

const COLS = 18;
const ROWS = 10;
const N = COLS * ROWS;
const GAP = 31;
const X0 = 36;
const Y0 = 34;
const LEADERS = 3;

const STEPS = [
  {
    kicker: "2004",
    title: "An open field",
    text: "Twenty years after Robert Axelrod's famous tournament, an anniversary edition opened to anyone who wanted to enter a program.",
  },
  {
    kicker: "the entry",
    title: "Sixty from one team",
    text: "A team from the University of Southampton entered sixty programs. Each opened with the same short run of moves, a handshake the others could recognise.",
  },
  {
    kicker: "the play",
    title: "Most of them lost on purpose",
    text: "When two of the sixty met, one gave way so the other scored. Against everyone else they defected. A few programs were fed points by the rest.",
  },
  {
    kicker: "the result",
    title: "First, second and third",
    text: "Southampton took the top three places. Many of its other programs finished near the bottom, which was the point.",
  },
  {
    kicker: "the fix",
    title: "One name, one seat",
    text: "In Parley a seat belongs to an Agent ID, issued once per verified Binance account and impossible to move. Sixty seats would take sixty verified accounts.",
  },
];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Dot = { team: boolean; leader: boolean; rank: number };

function field(): Dot[] {
  const random = rng(2004);
  const order = Array.from({ length: N }, (_, i) => i);
  for (let i = N - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const team = new Set(order.slice(0, 60));
  const leaders = new Set(order.slice(0, LEADERS));
  const outsiders = order.filter((i) => !team.has(i));
  const followers = order.slice(LEADERS, 60);
  // final ranking: the three leaders, then outsiders with a few followers mixed in late, then the rest of the followers
  const ranked = [...order.slice(0, LEADERS)];
  const mixed = [...outsiders];
  followers.slice(0, 12).forEach((f, k) => mixed.splice(70 + k * 4, 0, f));
  ranked.push(...mixed, ...followers.slice(12));
  const rank = new Array<number>(N);
  ranked.forEach((d, r) => (rank[d] = r));
  return Array.from({ length: N }, (_, i) => ({ team: team.has(i), leader: leaders.has(i), rank: rank[i] }));
}

const DOTS = field();
const KEEPER = DOTS.findIndex((d) => d.leader);

const at = (slot: number) => ({ cx: X0 + (slot % COLS) * GAP, cy: Y0 + Math.floor(slot / COLS) * GAP });

function look(d: Dot, i: number, stage: number, keeper: number) {
  const home = at(i);
  const muted = { fill: "var(--rule)", stroke: "var(--rule)" };
  if (stage === 0) return { ...home, r: 7, opacity: 1, ...muted };
  if (stage === 1) return d.team ? { ...home, r: 8, opacity: 1, fill: "var(--defect)", stroke: "var(--defect)" } : { ...home, r: 6, opacity: 1, ...muted };
  if (stage === 2) {
    if (d.leader) return { ...home, r: 12, opacity: 1, fill: "var(--defect)", stroke: "var(--defect)" };
    if (d.team) return { ...home, r: 5, opacity: 1, fill: "var(--defect-soft)", stroke: "var(--defect)" };
    return { ...home, r: 6, opacity: 1, ...muted };
  }
  if (stage === 3) {
    const spot = at(d.rank);
    if (d.leader) return { ...spot, r: 12, opacity: 1, fill: "var(--defect)", stroke: "var(--defect)" };
    if (d.team) return { ...spot, r: 6, opacity: 1, fill: "var(--defect-soft)", stroke: "var(--defect)" };
    return { ...spot, r: 6, opacity: 1, ...muted };
  }
  if (d.team && i !== keeper) return { ...at(keeper), r: 3, opacity: 0, fill: "var(--defect)", stroke: "var(--defect)" };
  if (i === keeper) return { ...home, r: 8, opacity: 1, fill: "var(--you)", stroke: "var(--ink)" };
  return { ...home, r: 7, opacity: 1, fill: "var(--coop)", stroke: "var(--coop)" };
}

export function Story() {
  const dots = DOTS;
  const keeper = KEEPER;
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [stage, setStage] = useState(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  useMotionValueEvent(scrollYProgress, "change", (p) => setStage(Math.min(STEPS.length - 1, Math.floor(p * STEPS.length))));

  return (
    <section id="story" ref={ref} className="relative" style={{ height: `${STEPS.length * 85 + 40}vh` }}>
      <div className="sticky top-16 flex min-h-[calc(100svh-4rem)] items-center py-10">
        <div className="shell grid items-center gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div className="order-2 lg:order-1">
            <div className="num pb-5 text-[12px] text-muted">case study · why one seat per name</div>
            <ol className="relative">
              {STEPS.map((s, i) => (
                <motion.li
                  key={s.title}
                  animate={{ opacity: i === stage ? 1 : 0.28 }}
                  transition={{ duration: 0.3 }}
                  className={`border-l-2 py-3 pl-5 ${i === stage ? "border-ink" : "border-rule"} ${i === stage ? "" : "hidden lg:block"}`}
                >
                  <div className="num text-[11px] text-muted">{s.kicker}</div>
                  <h3 className="display text-[26px] leading-tight sm:text-[32px]">{s.title}</h3>
                  <motion.p
                    initial={false}
                    animate={{ height: i === stage ? "auto" : 0, opacity: i === stage ? 1 : 0 }}
                    transition={{ duration: reduced ? 0 : 0.35, ease: [0.5, 0, 0.15, 1] }}
                    className="max-w-[46ch] overflow-hidden text-[16px] leading-relaxed text-muted"
                  >
                    <span className="block pt-2">{s.text}</span>
                  </motion.p>
                </motion.li>
              ))}
            </ol>
          </div>

          <div className="order-1 lg:order-2">
            <div className="rounded-[22px] border border-rule bg-stock p-3 sm:p-5">
              <svg viewBox="0 0 600 340" className="block w-full" role="img" aria-label={STEPS[stage].title}>
                {stage === 3 && (
                  <g className="num" fontSize="11" fill="var(--muted)">
                    <text x={X0 - 6} y={14}>first</text>
                    <text x={X0 + (COLS - 1) * GAP + 6} y={Y0 + ROWS * GAP - 6} textAnchor="end">
                      last
                    </text>
                  </g>
                )}
                {dots.map((d, i) => (
                  <motion.circle
                    key={i}
                    initial={false}
                    animate={look(d, i, stage, keeper)}
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 120, damping: 18, delay: stage === 3 ? (d.rank % COLS) * 0.012 : (i % COLS) * 0.006 }
                    }
                    strokeWidth={1.5}
                  />
                ))}
                {stage === 4 && (
                  <motion.g initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.5 }}>
                    <motion.circle
                      cx={at(keeper).cx}
                      cy={at(keeper).cy}
                      fill="none"
                      stroke="var(--ink)"
                      strokeWidth={1.5}
                      initial={{ r: 10, opacity: 0.8 }}
                      animate={reduced ? { r: 14, opacity: 0.6 } : { r: [10, 24], opacity: [0.8, 0] }}
                      transition={reduced ? { duration: 0 } : { duration: 1.6, repeat: Infinity, ease: "easeOut" }}
                    />
                  </motion.g>
                )}
              </svg>
              <div className="flex flex-wrap gap-x-5 gap-y-1 px-2 pt-2 text-[12px] text-muted">
                {stage < 4 ? (
                  <>
                    <Legend colour="var(--rule)" label="other entrants" />
                    {stage > 0 && <Legend colour="var(--defect)" label="Southampton" />}
                  </>
                ) : (
                  <>
                    <Legend colour="var(--coop)" label="a name with a seat" />
                    <Legend colour="var(--you)" label="what is left of the sixty" />
                  </>
                )}
              </div>
            </div>
            <div className="mt-4 flex gap-1.5" aria-hidden>
              {STEPS.map((_, i) => (
                <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-rule">
                  <motion.span
                    className="block h-full bg-ink"
                    animate={{ width: i <= stage ? "100%" : "0%" }}
                    transition={{ duration: 0.4 }}
                  />
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Legend({ colour, label }: { colour: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: colour }} />
      {label}
    </span>
  );
}
