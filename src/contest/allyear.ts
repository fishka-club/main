import { Member, Ride } from './types';

/** All year ride: 365 дат года, заезд от 15 км, год не важен, учёт с 1 января 2027. */
export const ALLYEAR = { minKm: 15, from: '2027-01-01', total: 365 };

export interface AllYearProgress {
  memberId: string;
  dates: string[];        // закрытые даты "MM-DD" (без 29 февраля), по порядку календаря
  bonus: boolean;         // закрыто 29 февраля (в 365 не входит)
  count: number;          // закрыто из 365
  remaining: number;
  completedAt?: string;   // дата заезда, закрывшего последнюю дату
}

const counted = (r: Ride) => r.type === 'bike' && r.km >= ALLYEAR.minKm && r.date >= ALLYEAR.from;

export function calcAllYear(members: Member[], rides: Ride[]): AllYearProgress[] {
  return members.map(m => {
    const mine = rides.filter(r => r.memberId === m.id && counted(r)).sort((a, b) => (a.date < b.date ? -1 : 1));
    const seen = new Set<string>();
    let bonus = false, completedAt: string | undefined;
    for (const r of mine) {
      const md = r.date.slice(5);
      if (md === '02-29') { bonus = true; continue; }
      if (!seen.has(md)) {
        seen.add(md);
        if (seen.size === ALLYEAR.total) completedAt = r.date;
      }
    }
    const dates = [...seen].sort();
    return { memberId: m.id, dates, bonus, count: dates.length, remaining: ALLYEAR.total - dates.length, ...(completedAt ? { completedAt } : {}) };
  });
}
