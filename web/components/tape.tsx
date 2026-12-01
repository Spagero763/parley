"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { replay, unpack } from "@/lib/engine.mjs";

const ROUNDS = 200;
const BLOCK = 50;
const FEED_MS = 9000;

function scores(a: Uint8Array, b: Uint8Array) {
  const sa = new Uint16Array(ROUNDS + 1);
  const sb = new Uint16Array(ROUNDS + 1);
  for (let i = 0; i < ROUNDS; i++) {
    const x = a[i];
    const y = b[i];
    sa[i + 1] = sa[i] + (x ? (y ? 1 : 5) : y ? 0 : 3);
    sb[i + 1] = sb[i] + (y ? (x ? 1 : 5) : x ? 0 : 3);
  }
  return { sa, sb };
}

function Strip({ moves, from, head }: { moves: Uint8Array; from: number; head: number }) {
  return (
    <div className="flex gap-px">
      {Array.from({ length: BLOCK }, (_, i) => {
        const round = from + i;
        const shown = round < head;
        return (
          <span
            key={i}
            className="h-4 min-w-0 flex-1 rounded-[2px] transition-opacity duration-150"
            style={{ background: moves[round] ? "var(--defect)" : "var(--coop)", opacity: shown ? 1 : 0.12 }}
          />
        );
      })}
    </div>
  );
}

export function Tape({ a, b, nameA, nameB }: { a: string; b: string; nameA: string; nameB: string }) {
  const { movesA, movesB } = useMemo(() => replay(unpack(a), unpack(b)), [a, b]);
  const { sa, sb } = useMemo(() => scores(movesA, movesB), [movesA, movesB]);

  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.4 });
  // the finished match is the first paint; it rewinds and feeds once it is seen
  const [head, setHead] = useState(ROUNDS);
  const [running, setRunning] = useState(false);
  const fed = useRef(false);

  useEffect(() => {
    if (!inView || fed.current || reduced) return;
    fed.current = true;
    setHead(0);
    setRunning(true);
  }, [inView, reduced]);

  useEffect(() => {
    if (!running || !inView || head >= ROUNDS) return;
    let frame = 0;
    const origin = performance.now() - (head / ROUNDS) * FEED_MS;
    const tick = (now: number) => {
      const next = Math.min(ROUNDS, Math.floor(((now - origin) / FEED_MS) * ROUNDS));
      setHead(next);
      if (next < ROUNDS) frame = requestAnimationFrame(tick);
      else setRunning(false);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // head is read once as the starting point of this run
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, inView]);

  const lead = sa[head] - sb[head];
  const done = head >= ROUNDS;

  return (
    <div ref={ref}>
      <div className="num flex items-end justify-between gap-4 pb-3 text-[13px]">
        <div>
          <div className="text-muted">{nameA}</div>
          <div className={`text-[34px] leading-none ${lead > 0 && done ? "text-defect" : ""}`}>{sa[head]}</div>
        </div>
        <div className="pb-1 text-center text-[11px] text-muted">
          round {String(Math.min(head, ROUNDS)).padStart(3, "0")} of {ROUNDS}
          <div>{lead === 0 ? "level" : `${lead > 0 ? nameA : nameB} +${Math.abs(lead)}`}</div>
        </div>
        <div className="text-right">
          <div className="text-muted">{nameB}</div>
          <div className={`text-[34px] leading-none ${lead < 0 && done ? "text-defect" : ""}`}>{sb[head]}</div>
        </div>
      </div>

      <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((k) => (
          <div key={k}>
            <div className="num pb-1 text-[10px] text-muted">
              {String(k * BLOCK + 1).padStart(3, "0")} to {String((k + 1) * BLOCK).padStart(3, "0")}
            </div>
            <div className="grid gap-1">
              <Strip moves={movesA} from={k * BLOCK} head={head} />
              <Strip moves={movesB} from={k * BLOCK} head={head} />
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-4 text-[12px] text-muted">
        <button
          type="button"
          className="num rounded-full bg-ink px-4 py-1.5 text-paper transition-transform hover:-translate-y-px"
          onClick={() => {
            if (done) setHead(0);
            setRunning(done ? true : !running);
          }}
        >
          {done ? "run again" : running ? "pause" : "run"}
        </button>
        <input
          type="range"
          min={0}
          max={ROUNDS}
          value={head}
          aria-label="Round"
          className="h-1 w-48 accent-[var(--defect)]"
          onChange={(e) => {
            setRunning(false);
            setHead(Number(e.target.value));
          }}
        />
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-2.5 rounded-[2px] bg-coop" /> cooperated
        </span>
        <span className="flex items-center gap-2">
          <span className="inline-block h-3 w-2.5 rounded-[2px] bg-defect" /> defected
        </span>
      </div>
    </div>
  );
}
