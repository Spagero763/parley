"use client";

import { motion, useReducedMotion } from "motion/react";

const OUTCOMES = ["CC", "CD", "DC", "DD"];

function bits(genome: string) {
  const g = BigInt(genome);
  const table = Array.from({ length: 64 }, (_, h) => Number((g >> BigInt(h)) & 1n));
  const premise = Number((g >> 64n) & 63n);
  return { table, premise };
}

// Column is the two newest rounds, row is the oldest, so each block of four
// columns answers one question: what did the last round look like.
const column = (h: number) => (h & 3) * 4 + ((h >> 2) & 3);
const row = (h: number) => (h >> 4) & 3;

export function situation(h: number) {
  const round = (k: number) => OUTCOMES[(h >> (2 * k)) & 3];
  return [round(2), round(1), round(0)];
}

export function Card({
  genome,
  name,
  caption,
  active,
  onActive,
}: {
  genome: string;
  name: string;
  caption?: string;
  active?: number | null;
  onActive?: (h: number | null) => void;
}) {
  const { table, premise } = bits(genome);
  const reduced = useReducedMotion();
  const W = 640;
  const H = 300;
  const left = 64;
  const top = 78;
  const cw = 33;
  const rh = 42;
  const punched = table.reduce((n, b) => n + b, 0);

  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      role="img"
      aria-label={`Strategy card for ${name}: ${punched} of 64 positions defect`}
      className="block w-full"
      onMouseLeave={() => onActive?.(null)}
    >
      <path
        d={`M30 1 H${W - 15} Q${W - 1} 1 ${W - 1} 15 V${H - 15} Q${W - 1} ${H - 1} ${W - 15} ${H - 1} H15 Q1 ${H - 1} 1 ${H - 15} V30 Z`}
        fill="var(--stock)"
        stroke="var(--rule)"
        strokeWidth="1.5"
      />
      <text x="40" y="31" fontSize="15" fill="var(--ink)" style={{ fontFamily: "var(--font-serif)" }}>
        {name}
      </text>
      <text x={W - 22} y="31" textAnchor="end" className="num" fontSize="10.5" fill="var(--muted)">
        {genome}
      </text>
      <line x1="22" x2={W - 22} y1="44" y2="44" stroke="var(--rule)" />

      {OUTCOMES.map((o, i) => (
        <g key={o}>
          <text x={left + i * 4 * cw + 2 * cw} y="62" textAnchor="middle" className="num" fontSize="10" fill="var(--muted)">
            last round {o}
          </text>
          {i > 0 && <line x1={left + i * 4 * cw - 3} x2={left + i * 4 * cw - 3} y1="52" y2={top + 4 * rh - 8} stroke="var(--rule)" />}
        </g>
      ))}
      {OUTCOMES.map((o, r) => (
        <text key={o} x="40" y={top + r * rh + 21} textAnchor="middle" className="num" fontSize="10" fill="var(--muted)">
          {o}
        </text>
      ))}

      {table.map((bit, h) => {
        const x = left + column(h) * cw;
        const y = top + row(h) * rh;
        const on = active === h;
        return (
          <g key={h} onMouseEnter={() => onActive?.(h)} style={{ cursor: onActive ? "pointer" : undefined }}>
            <rect x={x + 2} y={y} width={cw - 4} height={rh - 6} fill="transparent" />
            <motion.rect
              x={x + 8}
              y={y + 4}
              width="14"
              height="28"
              rx="4"
              initial={false}
              animate={{
                fill: bit ? "var(--defect)" : "var(--coop-soft)",
                scale: on ? 1.25 : 1,
              }}
              transition={reduced ? { duration: 0 } : { duration: 0.35, delay: (column(h) + row(h)) * 0.012 }}
              style={{ transformOrigin: `${x + 15}px ${y + 18}px` }}
              stroke={on ? "var(--ink)" : "none"}
              strokeWidth="1.5"
            />
          </g>
        );
      })}

      <text x="40" y={H - 22} className="num" fontSize="10" fill="var(--muted)">
        assumes before round 1
      </text>
      {[2, 1, 0].map((k, i) => {
        const pair = (premise >> (2 * k)) & 3;
        return (
          <text key={k} x={196 + i * 30} y={H - 22} className="num" fontSize="11" fill="var(--ink)">
            {OUTCOMES[pair]}
          </text>
        );
      })}
      <text x={W - 22} y={H - 22} textAnchor="end" className="num" fontSize="10" fill="var(--muted)">
        {caption ?? `${punched} of 64 answer defect`}
      </text>
    </svg>
  );
}

export function MiniCard({ genome }: { genome: string }) {
  const { table } = bits(genome);
  return (
    <svg viewBox="0 0 80 20" width="80" height="20" aria-hidden className="block">
      {table.map((bit, h) => (
        <rect
          key={h}
          x={column(h) * 5 + 0.5}
          y={row(h) * 5 + 0.5}
          width="3.5"
          height="4"
          rx="1"
          fill={bit ? "var(--defect)" : "var(--coop-soft)"}
        />
      ))}
    </svg>
  );
}
