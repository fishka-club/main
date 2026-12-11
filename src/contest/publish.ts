import { Member, Ride } from './types';
import { AwardedBadge } from './badges';
import { ContestResult, RULES, counted } from './rules';
import { addDays, round1 } from './dates';

/** Документ monthlyResults для сайта. km и elevation: общая статистика (все поездки), contest*: только зачётные. */
export interface MonthlyResult {
  memberId: string; year: number; month: number;
  km: number; elevation: number; contestKm: number; contestElevation: number; points: number;
}
export interface RaceResult { memberId: string; date: string; year: number; stage: string; place: number; }

/**
 * Итоги по месяцам. Километры и набор считаются по дате поездки. Очки недели идут в месяц её воскресенья,
 * очки за значки в месяц даты выдачи.
 */
export function buildMonthlyResults(members: Member[], rides: Ride[], badges: AwardedBadge[], contest: ContestResult): MonthlyResult[] {
  const map = new Map<string, MonthlyResult>();
  const get = (memberId: string, year: number, month: number) => {
    const k = `${memberId}|${year}|${month}`;
    let r = map.get(k);
    if (!r) { r = { memberId, year, month, km: 0, elevation: 0, contestKm: 0, contestElevation: 0, points: 0 }; map.set(k, r); }
    return r;
  };
  const ids = new Set(members.map(m => m.id));
  for (const r of rides) {
    if (!ids.has(r.memberId)) continue;
    const x = get(r.memberId, +r.date.slice(0, 4), +r.date.slice(5, 7));
    x.km += r.km; x.elevation += r.elev;
    if (counted(r)) { x.contestKm += r.km; x.contestElevation += r.elev; }
  }
  for (const w of contest.weeks) {
    const sunday = addDays(w, 6);
    for (const m of members) {
      const total = contest.byWeek[w][m.id].total;
      if (total) get(m.id, +sunday.slice(0, 4), +sunday.slice(5, 7)).points += total;
    }
  }
  for (const b of badges) if (ids.has(b.memberId) && b.points && +b.date.slice(0, 4) >= RULES.startYear) get(b.memberId, +b.date.slice(0, 4), +b.date.slice(5, 7)).points += b.points;
  return [...map.values()].map(r => ({
    ...r, km: round1(r.km), contestKm: round1(r.contestKm), points: round1(r.points),
  }));
}

export const monthlyId = (r: Pick<MonthlyResult, 'memberId' | 'year' | 'month'>) =>
  `${r.year}_${String(r.month).padStart(2, '0')}_${r.memberId}`;

export function buildRaceResults(rides: Ride[]): (RaceResult & { id: string })[] {
  return rides.filter(r => r.race && r.finished && r.place)
    .map(r => ({ id: r.id, memberId: r.memberId, date: r.date, year: +r.date.slice(0, 4), stage: r.stage || '', place: r.place! }));
}
