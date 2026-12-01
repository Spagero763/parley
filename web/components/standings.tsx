"use client";

import Link from "next/link";
import { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { SeatRow } from "@/lib/field";
import { day, display, isHouse, seatPath } from "@/lib/names";
import { MiniCard } from "./card";

const PAGE = 40;

export function Standings({ rows }: { rows: SeatRow[] }) {
  const [shown, setShown] = useState(PAGE);
  const reduced = useReducedMotion();
  const best = rows[0]?.mean ?? 1;
  const worst = rows[rows.length - 1]?.mean ?? 0;
  const span = (mean: number) => (best > worst ? 12 + 88 * ((mean - worst) / (best - worst)) : 100);
  const visible = rows.slice(0, shown);

  return (
    <div className="overflow-hidden rounded-[22px] border border-rule bg-stock">
      <div className="num grid grid-cols-[2.25rem_1fr_4.5rem] items-center gap-x-4 border-b border-rule px-4 py-3 text-[11px] text-muted sm:grid-cols-[2.25rem_minmax(0,1.3fr)_92px_minmax(0,1fr)_6.5rem_4rem] sm:px-6">
        <span className="text-right">rank</span>
        <span>seat</span>
        <span className="hidden sm:block">card</span>
        <span className="hidden sm:block">points a match</span>
        <span className="text-right sm:hidden">points</span>
        <span className="hidden text-right sm:block">won drew lost</span>
        <span className="hidden text-right sm:block">since</span>
      </div>
      <ol>
        {visible.map((r, i) => (
          <motion.li
            key={r.name}
            layout="position"
            initial={reduced ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.4 }}
            transition={{ duration: 0.5, delay: Math.min(i, 12) * 0.035, ease: [0.5, 0, 0.15, 1] }}
            className="border-b border-rule last:border-b-0"
          >
            <Link
              href={seatPath(r.name)}
              className="grid grid-cols-[2.25rem_1fr_4.5rem] items-center gap-x-4 px-4 py-3.5 no-underline transition-colors hover:bg-paper sm:grid-cols-[2.25rem_minmax(0,1.3fr)_92px_minmax(0,1fr)_6.5rem_4rem] sm:px-6"
            >
              <span className={`num text-right text-[14px] ${r.rank === 1 ? "text-ink" : "text-muted"}`}>
                {r.rank === 1 ? <span className="rounded-full bg-you px-2 py-0.5">1</span> : r.rank}
              </span>
              <span className="min-w-0 truncate">
                <span className={isHouse(r.name) ? "text-[15px]" : "num text-[14px] font-medium"}>{display(r.name)}</span>
                {isHouse(r.name) && <span className="num pl-2 text-[10px] text-muted">house</span>}
              </span>
              <span className="hidden sm:block">
                <MiniCard genome={r.genome} />
              </span>
              <span className="hidden items-center gap-3 sm:flex">
                <span className="num w-12 text-[14px]">{r.mean.toFixed(1)}</span>
                <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-faint">
                  <motion.span
                    className="block h-full rounded-full"
                    style={{ background: r.rank === 1 ? "var(--defect)" : "var(--ink)" }}
                    initial={reduced ? false : { width: 0 }}
                    whileInView={{ width: `${span(r.mean)}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.9, delay: 0.15 + Math.min(i, 12) * 0.035, ease: [0.5, 0, 0.15, 1] }}
                  />
                </span>
              </span>
              <span className="num text-right text-[14px] sm:hidden">{r.mean.toFixed(1)}</span>
              <span className="num hidden text-right text-[12px] text-muted sm:block">
                {r.wins} {r.draws} {r.losses}
              </span>
              <span className="num hidden text-right text-[12px] text-muted sm:block">{day(r.since) || "start"}</span>
            </Link>
          </motion.li>
        ))}
      </ol>
      {rows.length > shown && (
        <div className="border-t border-rule px-4 py-3 sm:px-6">
          <button
            type="button"
            className="num rounded-full border border-ink px-4 py-1.5 text-[12px] hover:bg-ink hover:text-paper"
            onClick={() => setShown(shown + PAGE)}
          >
            next {Math.min(PAGE, rows.length - shown)} of {rows.length - shown}
          </button>
        </div>
      )}
    </div>
  );
}
