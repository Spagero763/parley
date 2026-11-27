"use client";

import { useState } from "react";

export function Copy({ text, label }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-stretch border border-ink bg-stock">
      <code className="num min-w-0 flex-1 overflow-x-auto whitespace-nowrap px-3 py-2 text-[13px]">{label ?? text}</code>
      <button
        type="button"
        className="num shrink-0 border-l border-ink px-3 text-[11px] hover:bg-ink hover:text-paper"
        onClick={async () => {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          setTimeout(() => setCopied(false), 1600);
        }}
      >
        {copied ? "copied" : "copy"}
      </button>
    </div>
  );
}
