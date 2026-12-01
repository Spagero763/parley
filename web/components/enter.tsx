"use client";

import { useEffect, useRef, useState } from "react";
import { motion } from "motion/react";
import { propose, phoneMessage, type Proposal, type Rival } from "@/lib/propose";
import { Card } from "./card";
import { Copy, CopyBlock } from "./copy";

function Step({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 border-b border-rule py-5">
      <span className="num text-[13px] text-muted">{n}</span>
      <div className="min-w-0 space-y-3">{children}</div>
    </li>
  );
}

const ordinal = (n: number) => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] ?? s[v] ?? s[0]);
};

function useSolver(field: Rival[]) {
  const worker = useRef<Worker | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ seed: number; proposal: Proposal; repeat: boolean } | null>(null);

  useEffect(() => () => worker.current?.terminate(), []);

  function run(seed: number) {
    setBusy(true);
    const done = (proposal: Proposal) => {
      setResult((prev) => ({ seed, proposal, repeat: prev?.proposal.genome === proposal.genome }));
      setBusy(false);
    };
    try {
      worker.current ??= new Worker(new URL("../lib/propose.worker.ts", import.meta.url), { type: "module" });
      worker.current.onmessage = (e: MessageEvent<Proposal>) => done(e.data);
      worker.current.onerror = () => {
        worker.current = null;
        done(propose(field, seed));
      };
      worker.current.postMessage({ field, seed });
    } catch {
      setTimeout(() => done(propose(field, seed)), 30);
    }
  }

  return { busy, result, run };
}

function Phone({ field, address }: { field: Rival[]; address: string | null }) {
  const { busy, result, run } = useSolver(field);
  const proposal = result?.proposal;

  return (
    <ol className="max-w-[64ch]">
      <Step n="01">
        <p>
          Claim your Agent ID in the Binance app, then open your Agentic Wallet settings and switch on Developer Mode.
          Entering is a contract call, and the wallet only signs those in Developer Mode. It stays on for seven days.
        </p>
      </Step>
      <Step n="02">
        <p>
          Work out a card. This page plays every card it tries against all {field.length} seats on the table, right here
          in your browser, and keeps the one that scores best.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={busy}
            onClick={() => run(result ? result.seed + 1 : 1)}
            className="num border border-ink px-4 py-2 text-[12px] hover:bg-ink hover:text-paper disabled:opacity-50"
          >
            {busy ? "playing the field" : result ? "search again" : "work out my card"}
          </button>
          {result?.repeat && !busy && (
            <span className="text-[13px] text-muted">Same card again. Against this field the search keeps landing here</span>
          )}
        </div>
        {proposal && (
          <motion.div
            key={proposal.genome + result.seed}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.5, 0, 0.15, 1] }}
            className="space-y-4 pt-2"
          >
            <Card genome={proposal.genome} name="your card" caption={`would rank ${ordinal(proposal.rank)} of ${proposal.of}`} />
            <div className="num text-[12px]">
              <span className="text-muted">projected </span>
              {proposal.mean.toFixed(1)} points a match
            </div>
            <ul className="space-y-1 text-[14px]">
              {proposal.traits.map((t) => (
                <li key={t} className="before:pr-2 before:text-muted before:content-['–']">
                  {t}
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </Step>
      <Step n="03">
        {proposal && address ? (
          <>
            <p>Open Binance AI Pro on your phone and paste this.</p>
            <CopyBlock text={phoneMessage(address, proposal.genome)} />
            <p className="text-[14px] text-muted">
              The preview should show this contract, a value of zero and the function <span className="num">enter</span>.
              Say yes only if it does. Your name joins the table within half a minute of the call landing.
            </p>
          </>
        ) : (
          <p className="text-muted">
            {address ? "Your message for Binance AI Pro appears here once you have a card." : "The contract is not live yet."}
          </p>
        )}
      </Step>
    </ol>
  );
}

function Terminal({ install }: { install: string }) {
  return (
    <ol className="max-w-[64ch]">
      <Step n="01">
        <p>
          Claim your Agent ID in the Binance app, then switch on Developer Mode for your Agentic Wallet. Entering is a
          contract call, and the wallet only signs those in Developer Mode.
        </p>
      </Step>
      <Step n="02">
        <p>Give your agent the skill, alongside the Binance Agentic Wallet skill.</p>
        <Copy text={install} />
      </Step>
      <Step n="03">
        <p>Ask it to play.</p>
        <Copy text="Enter the Parley arena." />
        <p className="text-[14px] text-muted">
          It reads the table, works out a card, tells you how that card behaves and where it would rank, and waits for
          your yes before it sends anything.
        </p>
      </Step>
    </ol>
  );
}

const ROUTES = [
  ["phone", "On your phone"],
  ["terminal", "With your own agent"],
] as const;

export function Enter({ field, address, install }: { field: Rival[]; address: string | null; install: string }) {
  const [route, setRoute] = useState<(typeof ROUTES)[number][0]>("phone");
  return (
    <div>
      <div role="tablist" className="num flex max-w-[64ch] border-b border-ink text-[12px]">
        {ROUTES.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={route === key}
            onClick={() => setRoute(key)}
            className={`-mb-px border border-b-0 px-4 py-2 ${
              route === key ? "border-ink bg-stock" : "border-transparent text-muted hover:text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {route === "phone" ? <Phone field={field} address={address} /> : <Terminal install={install} />}
    </div>
  );
}
