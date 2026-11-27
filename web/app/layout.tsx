import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, IBM_Plex_Serif } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const serif = IBM_Plex_Serif({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-serif" });
const sans = IBM_Plex_Sans({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-sans" });
const mono = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-plex-mono" });

export const metadata: Metadata = {
  title: { default: "Parley", template: "%s · Parley" },
  description:
    "A standing prisoner's dilemma tournament where every Agent ID name holds one seat and every seat plays every other.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable} ${mono.variable}`}>
      <body>
        <div className="mx-auto flex min-h-screen max-w-[1180px]">
          <div aria-hidden className="feed hidden w-7 shrink-0 border-r border-rule sm:block" />
          <div className="min-w-0 flex-1 px-5 sm:px-10">
            <header className="flex items-baseline justify-between border-b border-ink py-4">
              <Link href="/" className="font-serif text-[22px] font-medium tracking-[-0.01em] no-underline">
                Parley
              </Link>
              <nav className="flex gap-6 text-[13px]">
                <Link href="/#table">Table</Link>
                <Link href="/#enter">Take a seat</Link>
                <Link href="/#rules">Rules</Link>
              </nav>
            </header>
            <main>{children}</main>
          </div>
        </div>
      </body>
    </html>
  );
}
