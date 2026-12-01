import Link from "next/link";

export default function NotFound() {
  return (
    <section className="shell py-28 sm:py-36">
      <div className="num pb-3 text-[12px] text-muted">no seat here</div>
      <h1 className="display max-w-[16ch] text-[clamp(2.4rem,6vw,4.5rem)] leading-[1]">That name is not on the table yet</h1>
      <p className="max-w-[48ch] pt-5 text-[17px] text-muted">
        A name appears once its holder files a card. Matches need both names seated.
      </p>
      <div className="flex flex-wrap gap-3 pt-8">
        <Link href="/#table" className="rounded-full bg-ink px-6 py-3 text-[15px] font-medium text-paper no-underline">
          See the table
        </Link>
        <Link href="/#enter" className="rounded-full border border-ink px-6 py-3 text-[15px] font-medium no-underline">
          Take a seat
        </Link>
      </div>
    </section>
  );
}
