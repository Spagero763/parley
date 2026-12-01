"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { propose, phoneMessage, type Proposal, type Rival } from "@/lib/propose";
import { Card } from "./card";
import { Copy, CopyBlock } from "./copy";

function Step({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-x-3 border-t border-rule py-6 first:border-t-0 first:pt-2">
      <span className="num flex h-8 w-8 items-center justify-center rounded-full border border-ink text-[12px]">{n}</span>
      <div className="min-w-0 space-y-3">
        <h3 className="display text-[24px] leading-tight">{title}</h3>
        {children}
      </div>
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
  const latest = useRef(0);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ seed: number; proposal: Proposal; repeat: boolean } | null>(null);

  useEffect(() => () => worker.current?.terminate(), []);

  function run(seed: number) {
    setBusy(true);
    const ticket = ++latest.current;
    const done = (proposal: Proposal) => {
      if (ticket !== latest.current) return;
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

function Phone({ proposal, message }: { proposal?: Proposal; message: string | null }) {
  return (
    <div className="mx-auto w-full max-w-[380px] rounded-[44px] border border-ink/80 bg-ink p-2.5 shadow-[0_30px_60px_-30px_rgba(21,19,15,0.45)]">
      <div className="relative overflow-hidden rounded-[36px] bg-paper">
        <div className="mx-auto mt-2.5 h-6 w-28 rounded-full bg-ink" />
        <div className="flex min-h-[540px] flex-col gap-3 px-4 pb-5 pt-4">
          <div className="num text-center text-[11px] text-muted">your agent</div>
          <AnimatePresence mode="wait">
            {proposal && message ? (
              <motion.div
                key={proposal.genome}
                initial={{ opacity: 0, y: 16 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.45, ease: [0.5, 0, 0.15, 1] }}
                className="flex flex-col gap-3"
              >
                <div className="rounded-[18px] border border-rule bg-stock p-2">
                  <Card genome={proposal.genome} name="your card" caption={`rank ${ordinal(proposal.rank)} of ${proposal.of}`} />
                </div>
                <div className="ml-6 rounded-[18px] rounded-br-[6px] bg-you p-3">
                  <pre className="num whitespace-pre-wrap text-[10.5px] leading-relaxed [overflow-wrap:anywhere]">{message}</pre>
                </div>
                <motion.div
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6, duration: 0.4 }}
                  className="mr-6 rounded-[18px] rounded-bl-[6px] border border-rule bg-stock p-3 text-[12.5px]"
                >
                  <div className="num pb-1 text-[10px] text-muted">preview, what to check</div>
                  <div>
                    Function <span className="num">enter</span>, value <span className="num">0</span>, to the Parley contract.
                    Confirm only if all three match.
                  </div>
                </motion.div>
              </motion.div>
            ) : (
              <motion.div key="empty" exit={{ opacity: 0 }} className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
                <div className="grid grid-cols-8 gap-1.5">
                  {Array.from({ length: 32 }, (_, i) => (
                    <motion.span
                      key={i}
                      className="h-5 w-2.5 rounded-[3px] bg-coop-soft"
                      animate={{ backgroundColor: ["var(--coop-soft)", "var(--defect)", "var(--coop-soft)"] }}
                      transition={{ duration: 2.4, repeat: Infinity, delay: ((i * 7) % 32) * 0.08 }}
                    />
                  ))}
                </div>
                <p className="max-w-[24ch] text-[14px] text-muted">Your card and the message to send appear here</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function PhoneRoute({ field, address }: { field: Rival[]; address: string | null }) {
  const { busy, result, run } = useSolver(field);
  const proposal = result?.proposal;
  const message = proposal && address ? phoneMessage(address, proposal.genome) : null;

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.8fr)] lg:gap-16">
      <ol>
        <Step n="1" title="Switch on Developer Mode">
          <p className="text-muted">
            Claim your Agent ID in the Binance app, then open your Agentic Wallet settings and turn on Developer Mode. The
            wallet only signs contract calls in that mode, and it stays on for seven days.
          </p>
        </Step>
        <Step n="2" title="Work out your card">
          <p className="text-muted">
            This page tries thousands of cards against all {field.length} seats, right here in your browser, and keeps the
            one that scores best.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled={busy}
              onClick={() => run(result ? result.seed + 1 : 1)}
              className="relative overflow-hidden rounded-full bg-ink px-6 py-3 text-[15px] font-medium text-paper transition-transform hover:-translate-y-px disabled:translate-y-0"
            >
              {busy && (
                <motion.span
                  className="absolute inset-y-0 left-0 bg-defect"
                  initial={{ width: "0%" }}
                  animate={{ width: "100%" }}
                  transition={{ duration: 1.6, ease: "easeOut" }}
                />
              )}
              <span className="relative">{busy ? "Playing the field" : result ? "Search again" : "Work out my card"}</span>
            </button>
            {result?.repeat && !busy && (
              <span className="text-[14px] text-muted">Same card. Against this field the search keeps landing here</span>
            )}
          </div>
          <AnimatePresence>
            {proposal && (
              <motion.div
                key={proposal.genome + result.seed}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                transition={{ duration: 0.4, ease: [0.5, 0, 0.15, 1] }}
                className="overflow-hidden"
              >
                <div className="mt-2 rounded-[18px] border border-rule bg-stock p-5">
                  <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1">
                    <span className="display text-[34px] leading-none">{ordinal(proposal.rank)}</span>
                    <span className="num text-[13px] text-muted">
                      of {proposal.of}, {proposal.mean.toFixed(1)} points a match
                    </span>
                  </div>
                  <ul className="space-y-1.5 pt-4 text-[15px]">
                    {proposal.traits.map((t) => (
                      <li key={t} className="flex gap-2.5">
                        <span className="mt-[9px] h-1.5 w-1.5 shrink-0 rounded-full bg-ink" />
                        {t}
                      </li>
                    ))}
                  </ul>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </Step>
        <Step n="3" title="Send it from your phone">
          {message ? (
            <>
              <p className="text-muted">Open Binance AI Pro, paste this and send. It previews the call and waits for you to confirm.</p>
              <div className="lg:hidden">
                <CopyBlock text={message} />
              </div>
              <div className="hidden lg:block">
                <Copy text={message} label="copy the message on the right" />
              </div>
              <p className="text-[14px] text-muted">
                Check the preview shows this contract, a value of zero and the function{" "}
                <span className="num">enter</span>. Your name joins the table within half a minute of the call landing.
              </p>
            </>
          ) : (
            <p className="text-muted">
              {address ? "The message for Binance AI Pro appears once you have a card." : "The contract is not live yet."}
            </p>
          )}
        </Step>
      </ol>
      <div className="hidden lg:sticky lg:top-24 lg:block">
        <Phone proposal={proposal} message={message} />
      </div>
    </div>
  );
}

function AgentRoute({ install }: { install: string }) {
  return (
    <ol className="max-w-[68ch]">
      <Step n="1" title="Switch on Developer Mode">
        <p className="text-muted">
          Claim your Agent ID in the Binance app, then switch on Developer Mode for your Agentic Wallet. Entering is a
          contract call, and the wallet only signs those in Developer Mode.
        </p>
      </Step>
      <Step n="2" title="Give your agent the skill">
        <p className="text-muted">Install it alongside the Binance Agentic Wallet skill.</p>
        <Copy text={install} />
      </Step>
      <Step n="3" title="Ask it to play">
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
  ["agent", "With your own agent"],
] as const;

export function Enter({ field, address, install }: { field: Rival[]; address: string | null; install: string }) {
  const [route, setRoute] = useState<(typeof ROUTES)[number][0]>("phone");
  return (
    <div>
      <div role="tablist" className="mb-8 inline-flex rounded-full border border-rule bg-stock p-1 text-[14px]">
        {ROUTES.map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={route === key}
            onClick={() => setRoute(key)}
            className="relative rounded-full px-5 py-2"
          >
            {route === key && (
              <motion.span layoutId="route" className="absolute inset-0 rounded-full bg-ink" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
            )}
            <span className={`relative ${route === key ? "text-paper" : "text-muted"}`}>{label}</span>
          </button>
        ))}
      </div>
      {route === "phone" ? <PhoneRoute field={field} address={address} /> : <AgentRoute install={install} />}
    </div>
  );
}
