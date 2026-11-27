const OUTCOMES = ["CC", "CD", "DC", "DD"];

function bits(genome: string) {
  const g = BigInt(genome);
  const table = Array.from({ length: 64 }, (_, h) => Number((g >> BigInt(h)) & 1n));
  const premise = Number((g >> 64n) & 63n);
  return { table, premise };
}

// Column is the two newest rounds, row is the oldest, so each block of four
// columns answers one question: what did the last round look like.
const column = (h: number) => (h & 3) * 4 + ((h >> 2) & 3);
const row = (h: number) => (h >> 4) & 3;

export function Card({ genome, name, caption }: { genome: string; name: string; caption?: string }) {
  const { table, premise } = bits(genome);
  const W = 640;
  const H = 300;
  const left = 64;
  const top = 78;
  const cw = 33;
  const rh = 42;
  const punched = table.reduce((n, b) => n + b, 0);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Strategy card for ${name}: ${punched} of 64 positions defect`} className="block w-full">
      <path d={`M26 1 H${W - 1} V${H - 1} H1 V26 Z`} fill="var(--stock)" stroke="var(--ink)" strokeWidth="1" />
      <text x="40" y="30" className="num" fontSize="13" fill="var(--ink)">
        {name}
      </text>
      <text x={W - 20} y="30" textAnchor="end" className="num" fontSize="11" fill="var(--muted)">
        {genome}
      </text>
      <line x1="20" x2={W - 20} y1="42" y2="42" stroke="var(--rule)" />

      {OUTCOMES.map((o, i) => (
        <g key={o}>
          <text x={left + i * 4 * cw + 2 * cw} y="60" textAnchor="middle" className="num" fontSize="10" fill="var(--muted)">
            last round {o}
          </text>
          {i > 0 && <line x1={left + i * 4 * cw - 3} x2={left + i * 4 * cw - 3} y1="50" y2={top + 4 * rh - 8} stroke="var(--rule)" />}
        </g>
      ))}
      {OUTCOMES.map((o, r) => (
        <text key={o} x="40" y={top + r * rh + 21} textAnchor="middle" className="num" fontSize="10" fill="var(--muted)">
          {o}
        </text>
      ))}

      {table.map((bit, h) => {
        const x = left + column(h) * cw;
        const y = top + row(h) * rh;
        return bit ? (
          <rect key={h} x={x + 8} y={y + 4} width="14" height="28" fill="var(--ink)" />
        ) : (
          <rect key={h} x={x + 8.5} y={y + 4.5} width="13" height="27" fill="none" stroke="var(--rule)" />
        );
      })}

      <text x="40" y={H - 22} className="num" fontSize="10" fill="var(--muted)">
        assumes before round 1
      </text>
      {[2, 1, 0].map((k, i) => {
        const pair = (premise >> (2 * k)) & 3;
        return (
          <text key={k} x={196 + i * 30} y={H - 22} className="num" fontSize="11" fill="var(--ink)">
            {OUTCOMES[pair]}
          </text>
        );
      })}
      <text x={W - 20} y={H - 22} textAnchor="end" className="num" fontSize="10" fill="var(--muted)">
        {caption ?? `${punched} of 64 punched to defect`}
      </text>
    </svg>
  );
}

export function MiniCard({ genome }: { genome: string }) {
  const { table } = bits(genome);
  return (
    <svg viewBox="0 0 80 20" width="80" height="20" aria-hidden className="block">
      {table.map((bit, h) => (
        <rect
          key={h}
          x={column(h) * 5 + 0.5}
          y={row(h) * 5 + 0.5}
          width="3"
          height="4"
          fill={bit ? "var(--ink)" : "none"}
          stroke={bit ? "var(--ink)" : "var(--rule)"}
          strokeWidth="1"
        />
      ))}
    </svg>
  );
}
