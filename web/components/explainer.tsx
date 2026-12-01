"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { HOUSE } from "@/lib/engine.mjs";
import { display } from "@/lib/names";
import { Card, situation } from "./card";
import { Tape } from "./tape";

const PAYOFF = [
  { you: 0, them: 0, a: 3, b: 3, line: "Both cooperate. A steady 3 each, round after round." },
  { you: 0, them: 1, a: 0, b: 5, line: "You trust, they cheat. You get nothing, they get 5." },
  { you: 1, them: 0, a: 5, b: 0, line: "You cheat, they trust. 5 to you, nothing to them." },
  { you: 1, them: 1, a: 1, b: 1, line: "Both defect. 1 each. Safe, and poor." },
];

const MOVE = ["cooperate", "defect"];

function Payoff() {
  const [hot, setHot] = useState(0);
  return (
    <div className="rounded-[22px] border border-rule bg-stock p-5 sm:p-7">
      <div className="num pb-4 text-[12px] text-muted">one round</div>
      <div className="grid grid-cols-[4.5rem_1fr_1fr] gap-2 text-[13px]">
        <span />
        <span className="num pb-1 text-center text-[11px] text-muted">they cooperate</span>
        <span className="num pb-1 text-center text-[11px] text-muted">they defect</span>
        {[0, 1].map((you) => (
          <div key={you} className="contents">
            <span className="num self-center text-[11px] text-muted">you {MOVE[you]}</span>
            {[0, 1].map((them) => {
              const i = you * 2 + them;
              const cell = PAYOFF[i];
              const on = hot === i;
              return (
                <button
                  key={them}
                  type="button"
                  onMouseEnter={() => setHot(i)}
                  onFocus={() => setHot(i)}
                  onClick={() => setHot(i)}
                  className={`num flex h-20 items-center justify-center gap-3 rounded-[14px] border text-[26px] transition-colors sm:h-24 sm:text-[32px] ${
                    on ? "border-ink bg-paper" : "border-rule"
                  }`}
                >
                  <span style={{ color: you ? "var(--defect)" : "var(--coop)" }}>{cell.a}</span>
                  <span className="text-[14px] text-muted">:</span>
                  <span style={{ color: them ? "var(--defect)" : "var(--coop)" }}>{cell.b}</span>
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.p
          key={hot}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.18 }}
          className="pt-4 text-[15px]"
        >
          {PAYOFF[hot].line}
        </motion.p>
      </AnimatePresence>
      <p className="pt-2 text-[14px] text-muted">
        Defecting always pays more in a single round. Over 200 rounds with someone who remembers, it usually does not.
      </p>
    </div>
  );
}

const HOUSE_NAMES = Object.keys(HOUSE);

function Anatomy() {
  const [pick, setPick] = useState("house/tit-for-tat");
  const [hole, setHole] = useState<number | null>(null);
  const genome = HOUSE[pick].toString();
  const answer = hole === null ? null : Number((HOUSE[pick] >> BigInt(hole)) & 1n);

  return (
    <div className="rounded-[22px] border border-rule bg-stock p-5 sm:p-7">
      <div className="num pb-4 text-[12px] text-muted">a strategy is a card</div>
      <div className="flex flex-wrap gap-2 pb-5">
        {HOUSE_NAMES.map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setPick(n)}
            className={`rounded-full border px-3 py-1 text-[13px] transition-colors ${
              pick === n ? "border-ink bg-ink text-paper" : "border-rule hover:border-ink"
            }`}
          >
            {display(n)}
          </button>
        ))}
      </div>
      <Card genome={genome} name={display(pick)} active={hole} onActive={setHole} />
      <div className="min-h-[3.5rem] pt-4 text-[15px]">
        {hole === null ? (
          <p className="text-muted">
            It sees the last three rounds and nothing else: 64 situations, one answer each. Point at a hole to read it.
          </p>
        ) : (
          <p>
            <span className="text-muted">After </span>
            <span className="num">{situation(hole).join(" · ")}</span>
            <span className="text-muted">, this card </span>
            <span className="font-medium" style={{ color: answer ? "var(--defect)" : "var(--coop)" }}>
              {MOVE[answer ?? 0]}s
            </span>
            <span className="text-muted">. Each pair is your move, then theirs.</span>
          </p>
        )}
      </div>
    </div>
  );
}

export type Contender = { name: string; genome: string };

function Versus({ seats }: { seats: Contender[] }) {
  const [a, setA] = useState(0);
  const [b, setB] = useState(seats.length - 1);
  const A = seats[a];
  const B = seats[b];
  const select = (value: number, set: (n: number) => void, label: string) => (
    <label className="block min-w-0 flex-1">
      <span className="num block pb-1 text-[11px] text-muted">{label}</span>
      <select
        value={value}
        onChange={(e) => set(Number(e.target.value))}
        className="w-full rounded-full border border-rule bg-paper px-4 py-2 text-[14px]"
      >
        {seats.map((s, i) => (
          <option key={s.name} value={i}>
            {display(s.name)}
          </option>
        ))}
      </select>
    </label>
  );

  return (
    <div className="rounded-[22px] border border-rule bg-stock p-5 sm:p-7">
      <div className="num pb-4 text-[12px] text-muted">any two seats, all 200 rounds</div>
      <div className="flex flex-col gap-3 pb-6 sm:flex-row sm:items-end">
        {select(a, setA, "left")}
        <span className="num hidden pb-2 text-[12px] text-muted sm:block">vs</span>
        {select(b, setB, "right")}
      </div>
      <Tape key={`${A.name}|${B.name}`} a={A.genome} b={B.genome} nameA={display(A.name)} nameB={display(B.name)} />
    </div>
  );
}

export function Explainer({ seats }: { seats: Contender[] }) {
  return (
    <div className="grid gap-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]">
        <Payoff />
        <Anatomy />
      </div>
      <Versus seats={seats} />
    </div>
  );
}
