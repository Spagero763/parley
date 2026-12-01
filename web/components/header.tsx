"use client";

import Link from "next/link";
import { motion, useMotionValueEvent, useScroll } from "motion/react";
import { useState } from "react";

const LINKS = [
  ["/#story", "Why one seat"],
  ["/#rules", "How it plays"],
  ["/#table", "Table"],
  ["/#inside", "Inside"],
];

export function Header() {
  const { scrollY } = useScroll();
  const [raised, setRaised] = useState(false);
  useMotionValueEvent(scrollY, "change", (y) => setRaised(y > 24));

  return (
    <header className="sticky top-0 z-40">
      <motion.div
        animate={{
          backgroundColor: raised ? "rgba(245,241,232,0.86)" : "rgba(245,241,232,0)",
          borderColor: raised ? "rgba(221,213,196,1)" : "rgba(221,213,196,0)",
        }}
        transition={{ duration: 0.25 }}
        className="border-b backdrop-blur-md"
      >
        <div className="shell flex h-16 items-center justify-between gap-6">
          <Link href="/" className="flex items-center gap-2.5 no-underline">
            <Mark />
            <span className="display text-[24px] leading-none">Parley</span>
          </Link>
          <nav className="hidden items-center gap-7 text-[14px] md:flex">
            {LINKS.map(([href, label]) => (
              <Link key={href} href={href} className="text-muted no-underline transition-colors hover:text-ink">
                {label}
              </Link>
            ))}
          </nav>
          <Link
            href="/#enter"
            className="rounded-full bg-ink px-4 py-2 text-[14px] font-medium text-paper no-underline transition-transform hover:-translate-y-px"
          >
            Take a seat
          </Link>
        </div>
      </motion.div>
    </header>
  );
}

function Mark() {
  return (
    <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden>
      <rect x="1" y="1" width="9" height="20" rx="2" fill="var(--coop)" />
      <rect x="12" y="1" width="9" height="20" rx="2" fill="var(--defect)" />
      <circle cx="5.5" cy="6" r="1.6" fill="var(--paper)" />
      <circle cx="16.5" cy="11" r="1.6" fill="var(--paper)" />
    </svg>
  );
}
