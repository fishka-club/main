// Все даты хранятся строкой "YYYY-MM-DD" (местная дата старта), без часовых поясов.
const DAY = 864e5;
export const parse = (s: string): number => {
  const [y, m, d] = s.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};
export const fmt = (t: number): string => new Date(t).toISOString().slice(0, 10);
export const dow = (s: string): number => new Date(parse(s)).getUTCDay(); // 0 = воскресенье
export const addDays = (s: string, n: number): string => fmt(parse(s) + n * DAY);
export const diffDays = (a: string, b: string): number => Math.round((parse(b) - parse(a)) / DAY);
export const mondayOf = (s: string): string => addDays(s, -((dow(s) + 6) % 7));
export const isWinter = (s: string): boolean => { const m = +s.slice(5, 7); return m === 12 || m < 3; };
export const round1 = (x: number): number => Math.round(x * 10 + 1e-9) / 10;
export const todayLocal = (): string => new Date().toLocaleDateString('sv-SE');
export function weeksBetween(first: string, last: string): string[] {
  const out: string[] = [];
  for (let w = first; w <= last; w = addDays(w, 7)) out.push(w);
  return out;
}
