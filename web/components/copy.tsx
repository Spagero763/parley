"use client";

import { useState } from "react";

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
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
  );
}

export function Copy({ text, label }: { text: string; label?: string }) {
  return (
    <div className="flex items-stretch border border-ink bg-stock">
      <code className="num min-w-0 flex-1 overflow-x-auto whitespace-nowrap px-3 py-2 text-[13px]">{label ?? text}</code>
      <CopyButton text={text} />
    </div>
  );
}

export function CopyBlock({ text }: { text: string }) {
  return (
    <div className="flex items-stretch border border-ink bg-stock">
      <pre className="num min-w-0 flex-1 whitespace-pre-wrap px-3 [overflow-wrap:anywhere] py-3 text-[12.5px] leading-relaxed">{text}</pre>
      <CopyButton text={text} />
    </div>
  );
}
