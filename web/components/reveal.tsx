"use client";

import { motion, useReducedMotion } from "motion/react";

export function Headline({ lines, className }: { lines: string[]; className?: string }) {
  const reduced = useReducedMotion();
  let n = 0;
  return (
    <h1 className={className}>
      {lines.map((line, i) => (
        <span key={i} className="block">
          {line.split(" ").map((word, j) => {
            const k = n++;
            return (
              <span key={j} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
                <motion.span
                  className="inline-block"
                  initial={reduced ? false : { y: "105%" }}
                  animate={{ y: 0 }}
                  transition={{ duration: 0.8, delay: 0.1 + k * 0.06, ease: [0.2, 0.7, 0.1, 1] }}
                >
                  {word}
                  {" "}
                </motion.span>
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

export function Rise({ children, delay = 0, className }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay, ease: [0.2, 0.7, 0.1, 1] }}
    >
      {children}
    </motion.div>
  );
}
