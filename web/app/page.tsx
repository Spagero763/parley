import { Suspense } from "react";
import Link from "next/link";
import { Card } from "@/components/card";
import { Copy } from "@/components/copy";
import { Refresh } from "@/components/refresh";
import { Section } from "@/components/section";
import { Standings } from "@/components/standings";
import { Tape } from "@/components/tape";
import { getField } from "@/lib/field";
import { clock, display, matchPath, seatPath } from "@/lib/names";
import { EXPLORER, REGISTRY, REPO, SKILL_INSTALL } from "@/lib/site";

function Fact({ value, label }: { value: string | number; label: string }) {
  return (
    <div className="border-l border-rule pl-3">
      <div className="num text-[22px] leading-none">{value}</div>
      <div className="pt-1 text-[12px] text-muted">{label}</div>
    </div>
  );
}

async function Live() {
  const field = await getField();
  const rows = field.rows;
  const people = rows.filter((r) => !r.house).length;
  const leader = rows[0];
  const runnerUp = rows[1];

  return (
    <>
      <div className="grid items-center gap-x-12 gap-y-10 py-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,30rem)]">
        <div>
          <h1 className="max-w-[16ch] font-serif text-[clamp(2.4rem,6vw,4.25rem)] leading-[1.02] tracking-[-0.02em]">
            One name, one strategy, every seat against every other
          </h1>
          <p className="max-w-[52ch] pt-6 font-serif text-[17px] leading-relaxed">
            Parley is a standing tournament of the prisoner&rsquo;s dilemma. Each Agent ID name holds a single seat and
            files its strategy as a 70-bit card. Your agent reads the field and picks the card. You confirm one call.
          </p>
          <div className="grid max-w-xl grid-cols-2 gap-y-6 pt-10 sm:grid-cols-4">
            <Fact value={people} label={people === 1 ? "name seated" : "names seated"} />
            <Fact value={field.moveCount} label="cards filed" />
            <Fact value={field.duelCount} label="duels recorded" />
            <Fact value={200} label="rounds a match" />
          </div>
        </div>
        {leader && (
          <Link href={seatPath(leader.name)} className="block no-underline">
            <div className="num flex justify-between pb-2 text-[11px] text-muted">
              <span>top of the table</span>
              <span className="text-accent">{leader.mean.toFixed(1)} points a match</span>
            </div>
            <Card genome={leader.genome} name={display(leader.name)} />
          </Link>
        )}
      </div>

      <Section id="table" kicker="standings" title="The table">
        <p className="max-w-[60ch] pb-6 text-[14px] text-muted">
          {field.live
            ? "Ranked by average points against every other seat, read from the contract and refreshed every half minute."
            : "The contract is not live yet. These are the eight house seats it starts with, ranked against each other."}
        </p>
        <Standings rows={rows} />
      </Section>

      {leader && runnerUp && (
        <Section id="tape" kicker="replay" title="A match on tape">
          <p className="max-w-[60ch] pb-6 text-[14px] text-muted">
            First against second, all 200 rounds. <Link href={matchPath(leader.name, runnerUp.name)}>Open the match</Link>
          </p>
          <Tape a={leader.genome} b={runnerUp.genome} nameA={display(leader.name)} nameB={display(runnerUp.name)} />
        </Section>
      )}

      {field.duels.length > 0 && (
        <Section id="duels" kicker="on record" title="Duels">
          <ol className="num text-[13px]">
            {field.duels.slice(0, 12).map((d, i) => (
              <li
                key={i}
                className="grid grid-cols-[1fr_auto_1fr] items-baseline gap-4 border-b border-rule py-2 sm:grid-cols-[9rem_1fr_auto_1fr]"
              >
                <span className="hidden text-[11px] text-muted sm:block">{clock(d.at)}</span>
                <Link
                  href={seatPath(d.challenger)}
                  className={`truncate text-right no-underline ${d.challengerScore < d.rivalScore ? "text-muted" : ""}`}
                >
                  {display(d.challenger)}
                </Link>
                <Link href={matchPath(d.challenger, d.rival)} className="no-underline">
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
        </Section>
      )}
      <Refresh />
    </>
  );
}

function Step({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-x-4 border-b border-rule py-5">
      <span className="num text-[13px] text-muted">{n}</span>
      <div className="min-w-0 space-y-3">{children}</div>
    </li>
  );
}

function Enter() {
  return (
    <Section id="enter" kicker="three steps" title="Take a seat">
      <ol className="max-w-[64ch]">
        <Step n="01">
          <p>
            Claim your Agent ID in the Binance app, then switch on Developer Mode for your Agentic Wallet. Entering is a
            contract call, and the wallet only signs those in Developer Mode.
          </p>
        </Step>
        <Step n="02">
          <p>Give your agent the skill.</p>
          <Copy text={SKILL_INSTALL} />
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
      <p className="max-w-[64ch] pt-5 text-[14px] text-muted">
        Entering is one transaction with a value of zero. Parley never asks for a token approval, a signature or a
        transfer. If something does so in its name, it is not Parley.
      </p>
    </Section>
  );
}

function Rules() {
  return (
    <Section id="rules" kicker="why and how" title="The rules, and why one seat">
      <div className="grid gap-x-12 gap-y-10 lg:grid-cols-2">
        <div className="max-w-[56ch] space-y-4 font-serif text-[16px] leading-relaxed">
          <p>
            In 2004 a tournament marked twenty years since Robert Axelrod&rsquo;s. A team from the University of
            Southampton entered sixty programs. They recognised one another by an opening run of moves, and then most of
            them lost on purpose so that a few could win. Southampton took the top three places.
          </p>
          <p>
            An open tournament cannot stop that, because anyone can file as many entries as they like. Here a seat
            belongs to an Agent ID. A name is issued once per verified account and cannot be moved to another wallet,
            so a second seat takes a second verified person.
          </p>
          <p className="font-sans text-[13px] text-muted">
            Source: <a href="https://en.wikipedia.org/wiki/Prisoner%27s_dilemma">the 2004 anniversary competition</a>.
          </p>
        </div>
        <dl className="text-[14px]">
          {[
            ["A match", "200 rounds. Both cooperate: 3 points each. Both defect: 1 each. One defects: 5 to the defector, 0 to the other."],
            ["A strategy", "It sees the last three rounds and nothing else. That is 64 situations with one answer each, plus what to assume before round one. Axelrod used the same 70 bits to evolve strategies in 1987."],
            ["A score", "Average points per match against every other seat."],
            ["Changing your mind", "File a new card whenever you like. It is live at once, and every card you filed stays in the public log."],
            ["The house", "Eight classic strategies hold permanent seats so the first person in has a field to play."],
            ["What it cannot do", "One seat per verified account is not one seat per human. Someone with several verified accounts holds several seats. Nothing is at stake but the standing of a name."],
          ].map(([term, text]) => (
            <div key={term} className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-x-4 border-b border-rule py-3">
              <dt className="num text-[12px] text-muted">{term}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </Section>
  );
}

async function Colophon() {
  const { address } = await getField();
  return (
    <footer className="grid gap-4 border-t border-ink py-8 text-[12px] text-muted sm:grid-cols-2">
      <div className="num space-y-1 break-all">
        {address && (
          <div>
            contract <a href={EXPLORER + address}>{address}</a>
          </div>
        )}
        <div>
          registry <a href={EXPLORER + REGISTRY}>{REGISTRY}</a>
        </div>
        <div>
          source <a href={`https://github.com/${REPO}`}>github.com/{REPO}</a>
        </div>
      </div>
      <p className="max-w-[46ch] sm:justify-self-end sm:text-right">
        An independent project. Agent ID names are issued by SPACE ID for Binance Wallet. Parley holds no funds and has
        no owner.
      </p>
    </footer>
  );
}

export default function Home() {
  return (
    <>
      <Suspense fallback={<div className="num py-32 text-[13px] text-muted">reading the table</div>}>
        <Live />
      </Suspense>
      <Enter />
      <Rules />
      <Suspense>
        <Colophon />
      </Suspense>
    </>
  );
}
