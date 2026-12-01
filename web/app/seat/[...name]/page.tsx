import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card, MiniCard } from "@/components/card";
import { Section } from "@/components/section";
import { describe, play, unpack } from "@/lib/engine.mjs";
import { getField } from "@/lib/field";
import { clock, day, display, fromSegments, isHouse, matchPath, seatPath } from "@/lib/names";

async function Seat({ params }: { params: Promise<{ name: string[] }> }) {
  const name = fromSegments((await params).name);
  const field = await getField();
  const seat = field.rows.find((r) => r.name === name);

  if (!seat) notFound();

  const mine = unpack(seat.genome);
  const versus = field.rows
    .filter((r) => r.name !== seat.name)
    .map((r) => {
      const [yours, theirs] = play(mine, unpack(r.genome));
      return { ...r, yours, theirs };
    });
  const filed = field.moves.filter((m) => m.name === seat.name);
  const duels = field.duels.filter((d) => d.challenger === seat.name || d.rival === seat.name);

  return (
    <>
      <div className="shell grid items-end gap-x-12 gap-y-8 pb-8 pt-12 sm:pt-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,34rem)]">
        <div>
          <div className="num text-[12px] text-muted">
            rank <span className={seat.rank === 1 ? "rounded-full bg-you px-1.5 text-ink" : "text-ink"}>{seat.rank}</span>{" "}
            of {field.rows.length}
            {isHouse(seat.name) ? " · house seat" : seat.since ? ` · card filed ${day(seat.since)}` : ""}
          </div>
          <h1
            className={`break-words pt-2 text-[clamp(2rem,5vw,3.5rem)] leading-[1.05] tracking-[-0.02em] ${isHouse(seat.name) ? "display" : "num"}`}
          >
            {display(seat.name)}
          </h1>
          <div className="num grid max-w-md grid-cols-3 gap-y-4 pt-8 text-[13px]">
            <div className="border-l border-rule pl-3">
              <div className="text-[22px] leading-none">{seat.mean.toFixed(1)}</div>
              <div className="pt-1 text-[12px] text-muted">points a match</div>
            </div>
            <div className="border-l border-rule pl-3">
              <div className="text-[22px] leading-none">
                {seat.wins} {seat.draws} {seat.losses}
              </div>
              <div className="pt-1 text-[12px] text-muted">won drew lost</div>
            </div>
            <div className="border-l border-rule pl-3">
              <div className="text-[22px] leading-none">{seat.points}</div>
              <div className="pt-1 text-[12px] text-muted">points in all</div>
            </div>
          </div>
        </div>
        <Card genome={seat.genome} name={display(seat.name)} />
      </div>

      <Section kicker="in plain words" title="How it plays">
        <ul className="max-w-[60ch] overflow-hidden rounded-[22px] border border-rule bg-stock text-[16px] leading-relaxed">
          {describe(seat.genome).map((t) => (
            <li key={t} className="border-b border-rule px-5 py-3 last:border-b-0 first-letter:uppercase">
              {t}
            </li>
          ))}
        </ul>
      </Section>

      <Section kicker={`${versus.length} matches`} title="Against the field">
        <ol className="overflow-hidden rounded-[22px] border border-rule bg-stock">
          {versus.map((v) => (
            <li key={v.name} className="border-b border-rule last:border-b-0">
              <Link
                href={matchPath(seat.name, v.name)}
                className="grid grid-cols-[2rem_minmax(0,1fr)_5.5rem] items-center gap-x-4 px-4 py-2.5 no-underline transition-colors hover:bg-paper sm:px-6 sm:grid-cols-[2rem_minmax(0,1fr)_88px_5.5rem_4rem]"
              >
                <span className="num text-right text-[12px] text-muted">{v.rank}</span>
                <span className="truncate">
                  <span className={isHouse(v.name) ? "text-[14px]" : "num text-[14px]"}>{display(v.name)}</span>
                  {isHouse(v.name) && <span className="num pl-2 text-[10px] text-muted">house</span>}
                </span>
                <span className="hidden sm:block">
                  <MiniCard genome={v.genome} />
                </span>
                <span className="num text-right text-[14px]">
                  <span className={v.yours < v.theirs ? "text-muted" : ""}>{v.yours}</span>{" "}
                  <span className="text-muted">:</span> <span className={v.yours > v.theirs ? "text-muted" : ""}>{v.theirs}</span>
                </span>
                <span className="num hidden text-right text-[11px] text-muted sm:block">
                  {v.yours > v.theirs ? "won" : v.yours < v.theirs ? "lost" : "drew"}
                </span>
              </Link>
            </li>
          ))}
        </ol>
      </Section>

      {filed.length > 1 && (
        <Section kicker={`${filed.length} cards`} title="Cards filed">
          <ol className="overflow-hidden rounded-[22px] border border-rule bg-stock">
            {filed.map((m, i) => (
              <li key={i} className="grid grid-cols-[9rem_88px_minmax(0,1fr)] items-center gap-x-4 border-b border-rule px-4 py-2.5 last:border-b-0 sm:px-6">
                <span className="num text-[11px] text-muted">{clock(m.at)}</span>
                <MiniCard genome={m.genome} />
                <span className="num truncate text-[11px] text-muted">{i === 0 ? "in the seat now" : m.genome}</span>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {duels.length > 0 && (
        <Section kicker="on record" title="Duels">
          <ol className="num overflow-hidden rounded-[22px] border border-rule bg-stock text-[13px]">
            {duels.map((d, i) => (
              <li key={i} className="grid grid-cols-[9rem_minmax(0,1fr)_auto] items-baseline gap-x-4 border-b border-rule px-4 py-2.5 last:border-b-0 sm:px-6">
                <span className="text-[11px] text-muted">{clock(d.at)}</span>
                <span className="truncate">
                  {d.challenger === seat.name ? "challenged " : "challenged by "}
                  <Link href={seatPath(d.challenger === seat.name ? d.rival : d.challenger)}>
                    {display(d.challenger === seat.name ? d.rival : d.challenger)}
                  </Link>
                </span>
                <span>
                  {d.challenger === seat.name ? d.challengerScore : d.rivalScore} :{" "}
                  {d.challenger === seat.name ? d.rivalScore : d.challengerScore}
                </span>
              </li>
            ))}
          </ol>
        </Section>
      )}
    </>
  );
}

export default function Page({ params }: { params: Promise<{ name: string[] }> }) {
  return (
    <Suspense fallback={<div className="shell num py-32 text-[13px] text-muted">pulling the card</div>}>
      <Seat params={params} />
    </Suspense>
  );
}
