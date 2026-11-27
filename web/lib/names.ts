const HOUSE_TITLES: Record<string, string> = {
  "house/always-cooperate": "Always cooperate",
  "house/always-defect": "Always defect",
  "house/tit-for-tat": "Tit for tat",
  "house/suspicious-tit-for-tat": "Suspicious tit for tat",
  "house/tit-for-two-tats": "Tit for two tats",
  "house/two-tits-for-tat": "Two tits for tat",
  "house/grim": "Grim",
  "house/pavlov": "Pavlov",
};

export const isHouse = (name: string) => name.startsWith("house/");

export const display = (name: string) => HOUSE_TITLES[name] ?? `${name}.ai`;

export const seatPath = (name: string) => `/seat/${name}`;

export const matchPath = (a: string, b: string) => `/match/${a}/vs/${b}`;

export function fromSegments(segments: string[]): string {
  return segments.map((s) => decodeURIComponent(s).toLowerCase()).join("/").replace(/\.ai$/, "");
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function day(seconds: number): string {
  if (!seconds) return "";
  const d = new Date(seconds * 1000);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

export function clock(seconds: number): string {
  const d = new Date(seconds * 1000);
  const two = (n: number) => String(n).padStart(2, "0");
  return `${day(seconds)} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} UTC`;
}
