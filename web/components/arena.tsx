"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { replay, unpack } from "@/lib/engine.mjs";

export type Pairing = { a: string; b: string; nameA: string; nameB: string };

const ROUNDS = 200;
const PER_SECOND = 14;
const HOLD_MS = 2600;
const PITCH = 26;
const SHOWN = 64;

const OUTCOME: Record<string, string> = {
  "00": "both cooperate, 3 each",
  "11": "both defect, 1 each",
  "10": "left defects, 5 to 0",
  "01": "right defects, 0 to 5",
};

function tally(a: Uint8Array, b: Uint8Array) {
  const sa = new Uint16Array(ROUNDS + 1);
  const sb = new Uint16Array(ROUNDS + 1);
  for (let i = 0; i < ROUNDS; i++) {
    sa[i + 1] = sa[i] + (a[i] ? (b[i] ? 1 : 5) : b[i] ? 0 : 3);
    sb[i + 1] = sb[i] + (b[i] ? (a[i] ? 1 : 5) : a[i] ? 0 : 3);
  }
  return { sa, sb };
}

function Cell({ move, fresh }: { move: number; fresh: boolean }) {
  return (
    <span
      className={`block h-[26px] w-[20px] rounded-[5px] ${fresh ? "animate-[pop_420ms_var(--ease-feed)]" : ""}`}
      style={{ background: move ? "var(--defect)" : "var(--coop)" }}
    />
  );
}

export function Arena({ pairings }: { pairings: Pairing[] }) {
  const [which, setWhich] = useState(0);
  const pair = pairings[which % pairings.length];
  const { movesA, movesB } = useMemo(() => replay(unpack(pair.a), unpack(pair.b)), [pair]);
  const { sa, sb } = useMemo(() => tally(movesA, movesB), [movesA, movesB]);

  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { amount: 0.2 });
  const [t, setT] = useState(reduced ? ROUNDS : 0);

  const clock = useRef(t);
  useEffect(() => {
    if (reduced || !visible) return;
    let frame = 0;
    let last = performance.now();
    let held = 0;
    const tick = (now: number) => {
      const dt = Math.min(now - last, 100);
      last = now;
      if (clock.current >= ROUNDS) {
        held += dt;
        if (held > HOLD_MS) {
          held = 0;
          clock.current = 0;
          setWhich((w) => w + 1);
        }
      } else clock.current = Math.min(ROUNDS, clock.current + (dt / 1000) * PER_SECOND);
      setT(clock.current);
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [reduced, visible]);

  const head = Math.floor(t);
  const frac = head >= ROUNDS ? 0 : t - head;
  const from = Math.max(0, head - SHOWN);
  const lastKey = head > 0 ? `${movesA[head - 1]}${movesB[head - 1]}` : null;
  const lead = sa[head] - sb[head];
  const done = head >= ROUNDS;

  return (
    <div ref={ref} className="relative overflow-hidden rounded-[22px] border border-rule bg-stock">
      <div className="relative flex items-start justify-between gap-4 px-5 pt-5 sm:px-8 sm:pt-7">
        <Side name={pair.nameA} score={sa[head]} winning={done && lead > 0} />
        <div className="num absolute left-1/2 top-6 -translate-x-1/2 text-center text-[11px] text-muted sm:top-8">
          <div className="text-[12px] text-ink">round {String(Math.min(head, ROUNDS)).padStart(3, "0")}</div>
          <div>of {ROUNDS}</div>
        </div>
        <Side name={pair.nameB} score={sb[head]} winning={done && lead < 0} right />
      </div>

      <div className="relative mt-6 h-[78px]" aria-hidden>
        <div className="absolute inset-y-0 right-[22%] w-px bg-ink/25" />
        <div
          className="absolute inset-y-0 flex items-center"
          style={{ right: "22%", transform: `translateX(${-frac * PITCH}px)` }}
        >
          <div className="flex flex-col gap-[6px]">
            <div className="flex gap-[6px]">
              {Array.from({ length: head - from }, (_, i) => (
                <Cell key={from + i} move={movesA[from + i]} fresh={from + i === head - 1 && !done} />
              ))}
            </div>
            <div className="flex gap-[6px]">
              {Array.from({ length: head - from }, (_, i) => (
                <Cell key={from + i} move={movesB[from + i]} fresh={from + i === head - 1 && !done} />
              ))}
            </div>
          </div>
        </div>
        <div className="absolute inset-y-0 left-[78%] flex items-center pl-[6px]" style={{ opacity: done ? 0 : 1 }}>
          <div className="flex flex-col gap-[6px]">
            {[0, 1].map((r) => (
              <div key={r} className="flex gap-[6px]">
                {Array.from({ length: 12 }, (_, i) => (
                  <span key={i} className="block h-[26px] w-[20px] rounded-[5px] border border-dashed border-rule" style={{ opacity: 1 - i * 0.08 }} />
                ))}
              </div>
            ))}
          </div>
        </div>
        <div className="pointer-events-none absolute inset-y-0 left-0 w-24 bg-gradient-to-r from-stock to-transparent" />
      </div>

      <div className="flex min-h-[52px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 pb-5 pt-4 text-[13px] sm:px-8">
        <AnimatePresence mode="wait">
          <motion.span
            key={done ? "done" : (lastKey ?? "start")}
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            className="num text-muted"
          >
            {done
              ? lead === 0
                ? "level after 200 rounds"
                : `${lead > 0 ? pair.nameA : pair.nameB} by ${Math.abs(lead)}`
              : lastKey
                ? OUTCOME[lastKey]
                : "kick-off"}
          </motion.span>
        </AnimatePresence>
        <span className="flex items-center gap-4 text-[12px] text-muted">
          <Key colour="var(--coop)" label="cooperate" />
          <Key colour="var(--defect)" label="defect" />
        </span>
      </div>
    </div>
  );
}

function Side({ name, score, winning, right }: { name: string; score: number; winning: boolean; right?: boolean }) {
  return (
    <div className={`min-w-0 ${right ? "text-right" : ""}`}>
      <div className="truncate text-[14px] text-muted">{name}</div>
      <div className={`num text-[40px] leading-none tracking-tight sm:text-[52px] ${winning ? "text-defect" : ""}`}>
        {score}
      </div>
    </div>
  );
}

function Key({ colour, label }: { colour: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="inline-block h-3 w-2.5 rounded-[3px]" style={{ background: colour }} />
      {label}
    </span>
  );
}
