"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";

const NODES = [
  {
    name: "Your Agent ID",
    where: "Binance app",
    lines: ["A name issued once per verified account", "Soulbound to your Agentic Wallet", "The registry answers handleOf(wallet)"],
  },
  {
    name: "Your agent",
    where: "AI Pro or the skill",
    lines: ["Reads the table and searches 70-bit cards", "Shows you how the card plays and where it ranks", "Previews one zero-value call, waits for your yes"],
  },
  {
    name: "Parley contract",
    where: "BNB Chain",
    lines: ["enter(card) seats the caller's name", "Plays all 200 rounds itself, in Solidity", "No owner, no funds, no upgrade path"],
  },
  {
    name: "The table",
    where: "This site",
    lines: ["Reads contract state every half minute", "Replays any match in your browser", "Never asks to connect a wallet"],
  },
];

const LINKS = ["signs as your name", "one call, value 0", "public state"];

export function Inside({ proof }: { proof: [string, string][] }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { amount: 0.3 });
  const reduced = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!inView || reduced) return;
    const id = setInterval(() => setStep((s) => (s + 1) % (NODES.length * 2 + 1)), 900);
    return () => clearInterval(id);
  }, [inView, reduced]);

  return (
    <div ref={ref}>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] lg:items-stretch lg:gap-0">
        {NODES.map((n, i) => (
          <div key={n.name} className="contents">
            <motion.div
              animate={{
                borderColor: step === i * 2 || reduced ? "var(--ink)" : "var(--rule)",
                y: step === i * 2 ? -4 : 0,
              }}
              transition={{ duration: 0.35, ease: [0.5, 0, 0.15, 1] }}
              className="rounded-[20px] border bg-stock p-5"
            >
              <div className="num flex items-center justify-between text-[11px] text-muted">
                <span>{String(i + 1).padStart(2, "0")}</span>
                <span>{n.where}</span>
              </div>
              <div className="display pt-3 text-[24px] leading-tight">{n.name}</div>
              <ul className="space-y-1.5 pt-3 text-[14px] text-muted">
                {n.lines.map((l) => (
                  <li key={l}>{l}</li>
                ))}
              </ul>
            </motion.div>
            {i < LINKS.length && <Connector label={LINKS[i]} live={!reduced && step === i * 2 + 1} />}
          </div>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border border-rule bg-rule sm:grid-cols-3 lg:grid-cols-6">
        {proof.map(([value, label]) => (
          <div key={label} className="bg-stock p-4 sm:p-5">
            <div className="num text-[26px] leading-none">{value}</div>
            <div className="pt-2 text-[13px] text-muted">{label}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Connector({ label, live }: { label: string; live: boolean }) {
  const travel = { duration: 0.9, ease: [0.5, 0, 0.15, 1] as const };
  return (
    <div className="relative flex h-12 items-center justify-center lg:h-auto lg:w-24">
      <div className="absolute left-1/2 top-0 h-full border-l border-dashed border-ink/30 lg:left-0 lg:top-1/2 lg:h-0 lg:w-full lg:border-l-0 lg:border-t" />
      <motion.span
        className="absolute left-1/2 -ml-[5px] h-2.5 w-2.5 rounded-full bg-defect lg:hidden"
        animate={live ? { top: ["0%", "100%"], opacity: [0, 1, 1, 0] } : { opacity: 0 }}
        transition={travel}
      />
      <motion.span
        className="absolute top-1/2 -mt-[5px] hidden h-2.5 w-2.5 rounded-full bg-defect lg:block"
        animate={live ? { left: ["0%", "100%"], opacity: [0, 1, 1, 0] } : { opacity: 0 }}
        transition={travel}
      />
      <span className="num relative bg-paper px-2 text-[10px] text-muted lg:hidden">{label}</span>
      <span className="num absolute top-1/2 hidden w-24 translate-y-[12px] px-1 text-center text-[10px] leading-tight text-muted lg:block">
        {label}
      </span>
    </div>
  );
}
