"use client";

import Link from "next/link";
import { useState } from "react";
import { motion } from "motion/react";
import type { SeatRow } from "@/lib/field";
import { day, display, isHouse, seatPath } from "@/lib/names";
import { MiniCard } from "./card";

const PAGE = 40;

export function Standings({ rows }: { rows: SeatRow[] }) {
  const [shown, setShown] = useState(PAGE);
  const best = rows[0]?.mean ?? 1;
  const visible = rows.slice(0, shown);

  return (
    <div>
      <div className="num grid grid-cols-[2rem_1fr_4.5rem] items-center gap-x-4 border-b border-ink pb-2 text-[11px] text-muted sm:grid-cols-[2rem_minmax(0,1.3fr)_88px_minmax(0,1fr)_6.5rem_4rem]">
        <span className="text-right">rank</span>
        <span>seat</span>
        <span className="hidden sm:block">card</span>
        <span className="hidden sm:block">points a match</span>
        <span className="text-right sm:hidden">points</span>
        <span className="hidden text-right sm:block">won drew lost</span>
        <span className="hidden text-right sm:block">since</span>
      </div>
      <ol>
        {visible.map((r) => (
          <motion.li
            key={r.name}
            layout="position"
            transition={{ duration: 0.9, ease: [0.5, 0, 0.15, 1] }}
            className="border-b border-rule"
          >
            <Link
              href={seatPath(r.name)}
              className="group grid grid-cols-[2rem_1fr_4.5rem] items-center gap-x-4 py-3 no-underline transition-colors hover:bg-stock sm:grid-cols-[2rem_minmax(0,1.3fr)_88px_minmax(0,1fr)_6.5rem_4rem]"
            >
              <span className={`num text-right text-[13px] ${r.rank === 1 ? "text-accent" : "text-muted"}`}>{r.rank}</span>
              <span className="min-w-0 truncate">
                <span className={isHouse(r.name) ? "text-[14px]" : "num text-[14px]"}>{display(r.name)}</span>
                {isHouse(r.name) && <span className="num pl-2 text-[10px] text-muted">house</span>}
              </span>
              <span className="hidden sm:block">
                <MiniCard genome={r.genome} />
              </span>
              <span className="hidden items-center gap-3 sm:flex">
                <span className="num w-12 text-[14px]">{r.mean.toFixed(1)}</span>
                <span className="h-px flex-1 bg-rule">
                  <span
                    className={`block h-[3px] -translate-y-px ${r.rank === 1 ? "bg-accent" : "bg-ink"}`}
                    style={{ width: `${Math.max(2, (r.mean / best) * 100)}%` }}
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
        <button
          type="button"
          className="num mt-4 border border-ink px-3 py-1 text-[12px] hover:bg-ink hover:text-paper"
          onClick={() => setShown(shown + PAGE)}
        >
          next {Math.min(PAGE, rows.length - shown)} of {rows.length - shown}
        </button>
      )}
    </div>
  );
}
