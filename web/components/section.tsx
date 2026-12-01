export function Section({
  id,
  kicker,
  title,
  intro,
  children,
}: {
  id?: string;
  kicker: string;
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-16 py-16 sm:py-24">
      <div className="shell">
        <header className="grid gap-x-16 gap-y-4 pb-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-end">
          <div>
            <div className="num pb-3 text-[12px] text-muted">{kicker}</div>
            <h2 className="display max-w-[18ch] text-[clamp(2.2rem,5vw,3.6rem)] leading-[1.02]">{title}</h2>
          </div>
          {intro && <div className="max-w-[52ch] text-[17px] leading-relaxed text-muted">{intro}</div>}
        </header>
        {children}
      </div>
    </section>
  );
}
