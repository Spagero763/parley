import { Suspense } from "react";
import Link from "next/link";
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

  if (!a || !b || a.name === b.name) {
    return (
      <div className="py-24">
        <h1 className="font-serif text-[32px]">That match is not on the table</h1>
        <p className="pt-3 text-muted">
          Both names need a seat. <Link href="/#table">Back to the table</Link>
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="py-12">
        <div className="num text-[12px] text-muted">
          rank {a.rank} against rank {b.rank}
        </div>
        <h1 className="pt-2 font-serif text-[clamp(1.75rem,4.5vw,3rem)] leading-[1.08] tracking-[-0.02em]">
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
        <Tape a={a.genome} b={b.genome} nameA={display(a.name)} nameB={display(b.name)} />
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
    <Suspense fallback={<div className="num py-32 text-[13px] text-muted">threading the tape</div>}>
      <Match params={params} />
    </Suspense>
  );
}
