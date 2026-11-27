export function Section({
  id,
  kicker,
  title,
  children,
}: {
  id?: string;
  kicker: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 border-t border-ink py-12">
      <div className="grid gap-x-10 gap-y-6 lg:grid-cols-[11rem_minmax(0,1fr)]">
        <header>
          <div className="num text-[11px] text-muted">{kicker}</div>
          <h2 className="font-serif text-[26px] leading-tight tracking-[-0.01em]">{title}</h2>
        </header>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  );
}
