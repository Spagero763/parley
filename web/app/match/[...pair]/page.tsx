import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Card } from "@/components/card";
import { Section } from "@/components/section";
import { Tape } from "@/components/tape";
import { getField } from "@/lib/field";
import { display, fromSegments, seatPath } from "@/lib/names";

async function Match({ params }: { params: Promise<{ pair: string[] }> }) {
  const { pair } = await params;
  const cut = pair.indexOf("vs");
  const field = await getField();
  const find = (segments: string[]) => field.rows.find((r) => r.name === fromSegments(segments));
  const a = cut > 0 ? find(pair.slice(0, cut)) : undefined;
  const b = cut > 0 ? find(pair.slice(cut + 1)) : undefined;

  if (!a || !b || a.name === b.name) notFound();

  return (
    <>
      <div className="shell pb-4 pt-12 sm:pt-16">
        <div className="num text-[12px] text-muted">
          rank {a.rank} against rank {b.rank}
        </div>
        <h1 className="display pt-2 text-[clamp(2.2rem,5.5vw,4rem)] leading-[1.02]">
          <Link href={seatPath(a.name)} className="no-underline">
            {display(a.name)}
          </Link>{" "}
          <span className="text-muted">against</span>{" "}
          <Link href={seatPath(b.name)} className="no-underline">
            {display(b.name)}
          </Link>
        </h1>
      </div>

      <Section kicker="200 rounds" title="The tape">
        <div className="rounded-[22px] border border-rule bg-stock p-5 sm:p-7">
          <Tape a={a.genome} b={b.genome} nameA={display(a.name)} nameB={display(b.name)} />
        </div>
      </Section>

      <Section kicker="what each side filed" title="The cards">
        <div className="grid gap-8 lg:grid-cols-2">
          <Link href={seatPath(a.name)} className="block no-underline">
            <Card genome={a.genome} name={display(a.name)} />
          </Link>
          <Link href={seatPath(b.name)} className="block no-underline">
            <Card genome={b.genome} name={display(b.name)} />
          </Link>
        </div>
      </Section>
    </>
  );
}

export default function Page({ params }: { params: Promise<{ pair: string[] }> }) {
  return (
    <Suspense fallback={<div className="shell num py-32 text-[13px] text-muted">threading the tape</div>}>
      <Match params={params} />
    </Suspense>
  );
}
