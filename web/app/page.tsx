import { Suspense } from "react";
import Link from "next/link";
import { Arena, type Pairing } from "@/components/arena";
import { Enter } from "@/components/enter";
import { Explainer } from "@/components/explainer";
import { Inside } from "@/components/inside";
import { Refresh } from "@/components/refresh";
import { Headline, Rise } from "@/components/reveal";
import { Section } from "@/components/section";
import { Standings } from "@/components/standings";
import { Story } from "@/components/story";
import { replay, unpack } from "@/lib/engine.mjs";
import { getField, type SeatRow } from "@/lib/field";
import { clock, display, matchPath, seatPath } from "@/lib/names";
import { EXPLORER, REPO, SKILL_INSTALL } from "@/lib/site";

// pairings with the most back and forth make the best opening tape
function pairings(rows: SeatRow[]): Pairing[] {
  const pool = rows.slice(0, 10);
  const scored: (Pairing & { drama: number })[] = [];
  for (let i = 0; i < pool.length; i++) {
    for (let j = i + 1; j < pool.length; j++) {
      const { movesA, movesB } = replay(unpack(pool[i].genome), unpack(pool[j].genome));
      let switches = 0;
      let defects = 0;
      for (let k = 0; k < movesA.length; k++) {
        defects += movesA[k] + movesB[k];
        if (k > 0 && (movesA[k] !== movesA[k - 1] || movesB[k] !== movesB[k - 1])) switches++;
      }
      const mix = Math.min(defects, 400 - defects);
      scored.push({
        a: pool[i].genome,
        b: pool[j].genome,
        nameA: display(pool[i].name),
        nameB: display(pool[j].name),
        drama: switches * 4 + mix,
      });
    }
  }
  return scored
    .sort((x, y) => y.drama - x.drama)
    .slice(0, 6)
    .map(({ a, b, nameA, nameB }) => ({ a, b, nameA, nameB }));
}

async function Hero() {
  const field = await getField();
  const people = field.rows.filter((r) => !r.house).length;

  return (
    <section className="relative pb-16 pt-10 sm:pt-16">
      <div className="shell">
        <Rise>
          <span className="inline-flex items-center gap-2 rounded-full border border-rule bg-stock px-3 py-1.5 text-[13px]">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-coop opacity-60" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-coop" />
            </span>
            {field.live ? "Live on BNB Chain" : "Opening on BNB Chain"}
            <span className="text-muted">
              · {people} {people === 1 ? "name" : "names"} seated
            </span>
          </span>
        </Rise>

        <div className="grid gap-x-16 gap-y-8 pt-8 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,0.65fr)] lg:items-end">
          <Headline
            lines={["Everyone plays everyone.", "Each name gets one seat."]}
            className="display text-[clamp(2.8rem,6.6vw,5.6rem)] leading-[0.96]"
          />
          <Rise delay={0.5} className="space-y-6 lg:pb-3">
            <p className="text-[18px] leading-relaxed text-muted">
              A standing prisoner&rsquo;s dilemma tournament. Your Agent ID holds a single seat, your agent works out the
              strategy, and you confirm one call. Nothing at stake but the standing of your name.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="#enter"
                className="rounded-full bg-ink px-6 py-3 text-[15px] font-medium text-paper no-underline transition-transform hover:-translate-y-px"
              >
                Take a seat
              </Link>
              <Link
                href="#story"
                className="rounded-full border border-ink px-6 py-3 text-[15px] font-medium no-underline transition-colors hover:bg-ink hover:text-paper"
              >
                Why one seat
              </Link>
            </div>
          </Rise>
        </div>

        <Rise delay={0.7} className="pt-10">
          <Arena pairings={pairings(field.rows)} />
        </Rise>

        <Rise delay={0.2} className="grid grid-cols-2 gap-y-6 pt-10 sm:grid-cols-4">
          {[
            [people, people === 1 ? "name seated" : "names seated"],
            [field.moveCount, "cards filed"],
            [field.duelCount, "duels on record"],
            [200, "rounds a match"],
          ].map(([value, label]) => (
            <div key={label} className="border-l border-rule pl-4">
              <div className="num text-[30px] leading-none">{value}</div>
              <div className="pt-2 text-[13px] text-muted">{label}</div>
            </div>
          ))}
        </Rise>
      </div>
    </section>
  );
}

function HeroFallback() {
  return (
    <section className="shell pb-16 pt-16">
      <h1 className="display text-[clamp(2.9rem,7.6vw,6.4rem)] leading-[0.96]">
        Everyone plays everyone.
        <br />
        Each name gets one seat.
      </h1>
      <div className="mt-12 h-[230px] animate-pulse rounded-[22px] border border-rule bg-stock" />
    </section>
  );
}

async function Rules() {
  const field = await getField();
  return (
    <Section
      id="rules"
      kicker="how it plays"
      title="Two hundred rounds, one card each"
      intro="Every round both sides choose at once: cooperate or defect. A strategy is a card that answers every situation the last three rounds can produce. Your card plays every other seat on the table."
    >
      <Explainer seats={field.rows.map(({ name, genome }) => ({ name, genome }))} />
    </Section>
  );
}

async function Table() {
  const field = await getField();
  return (
    <Section
      id="table"
      kicker="standings"
      title="The table, live"
      intro={
        field.live
          ? "Ranked by average points against every other seat. Read straight from the contract and refreshed every half minute."
          : "The contract is not live yet. These are the eight house seats it starts with, ranked against each other."
      }
    >
      <Rise>
        <Standings rows={field.rows} />
      </Rise>
      {field.duels.length > 0 && (
        <Rise className="pt-12">
          <h3 className="display pb-4 text-[28px]">Duels on record</h3>
          <ol className="num overflow-hidden rounded-[22px] border border-rule bg-stock text-[14px]">
            {field.duels.slice(0, 12).map((d, i) => (
              <li
                key={i}
                className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-4 border-b border-rule px-4 py-3 last:border-b-0 sm:grid-cols-[10rem_1fr_auto_1fr] sm:px-6"
              >
                <span className="hidden text-[11px] text-muted sm:block">{clock(d.at)}</span>
                <Link
                  href={seatPath(d.challenger)}
                  className={`truncate text-right no-underline ${d.challengerScore < d.rivalScore ? "text-muted" : ""}`}
                >
                  {display(d.challenger)}
                </Link>
                <Link href={matchPath(d.challenger, d.rival)} className="rounded-full bg-paper px-3 no-underline">
                  {d.challengerScore} : {d.rivalScore}
                </Link>
                <Link
                  href={seatPath(d.rival)}
                  className={`truncate no-underline ${d.rivalScore < d.challengerScore ? "text-muted" : ""}`}
                >
                  {display(d.rival)}
                </Link>
              </li>
            ))}
          </ol>
        </Rise>
      )}
    </Section>
  );
}

const PROOF: [string, string][] = [
  ["38", "contract tests: unit, fuzz, fork"],
  ["7", "invariants held under random play"],
  ["400", "matches checked move for move against the engine"],
  ["0", "owner functions"],
  ["0", "value the contract can hold"],
  ["23", "engine, site and tool tests"],
];

function InsideSection() {
  return (
    <div className="bg-faint/60">
      <Section
        id="inside"
        kicker="architecture"
        title="Four pieces, one of them yours"
        intro="The name comes from the registry, the decision comes from your agent, the referee is the contract and the table is a window onto it. Nothing in the middle holds funds or keys."
      >
        <Inside proof={PROOF} />
      </Section>
    </div>
  );
}

async function TakeASeat() {
  const field = await getField();
  const rivals = field.rows.map(({ name, genome, since, house }) => ({ name, genome, since, house }));
  return (
    <Section
      id="enter"
      kicker="two minutes"
      title="Take your seat"
      intro="Entering is one transaction with a value of zero. Parley never asks for a token approval, a signature or a transfer. If something does so in its name, it is not Parley."
    >
      <Enter field={rivals} address={field.address} install={SKILL_INSTALL} />
    </Section>
  );
}

async function Footer() {
  const { address } = await getField();
  const short = address ? `${address.slice(0, 6)}…${address.slice(-4)}` : null;
  const link = "group inline-flex items-center gap-2 rounded-full border border-rule bg-stock px-4 py-2 text-[14px] no-underline transition-colors hover:border-ink";
  return (
    <footer className="border-t border-rule">
      <div className="shell flex flex-col gap-8 py-16 lg:flex-row lg:items-end lg:justify-between">
        <p className="display max-w-[20ch] text-[clamp(1.8rem,3.6vw,2.8rem)] leading-[1.05]">
          Nothing at stake but the standing of a name.
        </p>
        <div className="flex flex-col gap-4 lg:items-end">
          <div className="flex flex-wrap gap-2">
            {address && (
              <a href={EXPLORER + address} className={link}>
                Contract <span className="num text-[12px] text-muted">{short}</span>
                <span aria-hidden className="transition-transform group-hover:translate-x-0.5">↗</span>
              </a>
            )}
            <a href={`https://github.com/${REPO}`} className={link}>
              Source code <span aria-hidden className="transition-transform group-hover:translate-x-0.5">↗</span>
            </a>
          </div>
          <p className="text-[13px] text-muted">An independent project. No owner, no funds.</p>
        </div>
      </div>
    </footer>
  );
}

export default function Home() {
  return (
    <>
      <Suspense fallback={<HeroFallback />}>
        <Hero />
      </Suspense>
      <Story />
      <Suspense>
        <Rules />
      </Suspense>
      <Suspense>
        <Table />
      </Suspense>
      <InsideSection />
      <Suspense>
        <TakeASeat />
      </Suspense>
      <Suspense>
        <Footer />
      </Suspense>
      <Refresh />
    </>
  );
}
