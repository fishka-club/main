import { Member, Ride } from './types';
import { addDays, dow, isWinter, mondayOf, round1, weeksBetween } from './dates';

/** Все числа регламента в одном месте. version пишется в снимки недель. */
export const RULES = {
  version: '2027-1.3',
  startYear: 2027, // очки начисляются с 1 января 2027; раньше только статистика километров
  minRideKm: 10,
  kmTiers: [{ upTo: 50, rate: 0.3 }, { upTo: 100, rate: 0.4 }, { upTo: Infinity, rate: 0.6 }],
  elevTiers: [{ upTo: 500, rate: 0.01 }, { upTo: 1000, rate: 0.015 }, { upTo: Infinity, rate: 0.025 }],
  activeDayKm: 20, dayPoints: 3, winterDayPoints: 6,
  series: { weeks: 4, minDays: 2, bonus: 20 },
  club: 20, organizer: 50,
  nomination: { points: 5, minKm: 50, minElev: 500, minLongest: 50 },
  race: { participation: 50, finish: 50, places: { 1: 100, 2: 75, 3: 55 } as Record<number, number>, top10: 25 },
};

type Tier = { upTo: number; rate: number };
export function tiered(x: number, tiers: Tier[]): number {
  let prev = 0, sum = 0;
  for (const t of tiers) { if (x > prev) sum += (Math.min(x, t.upTo) - prev) * t.rate; prev = t.upTo; }
  return sum;
}
export const kmPoints = (km: number) => tiered(km, RULES.kmTiers);
export const roundElev = (m: number) => Math.floor(m / 10 + 0.5) * 10; // до десятков метров, 5 вверх
export const elevPoints = (m: number) => tiered(roundElev(m), RULES.elevTiers);
export function placePoints(place?: number): number {
  if (!place) return 0;
  if (RULES.race.places[place]) return RULES.race.places[place];
  return place >= 4 && place <= 10 ? RULES.race.top10 : 0;
}
/** Идёт ли поездка в очки конкурса: велосипед и не короче 10 км. */
export const counted = (r: Ride) => r.type === 'bike' && r.km >= RULES.minRideKm;

export interface WeekRow {
  rides: number; km: number; elev: number; longest: number;
  kmPoints: number; elevPoints: number;
  activeDays: number; dayPoints: number;
  series: number; club: number; organizer: number; nominations: number; race: number;
  total: number;
}
export interface ContestResult { weeks: string[]; byWeek: Record<string, Record<string, WeekRow>>; }

const emptyRow = (): WeekRow => ({ rides: 0, km: 0, elev: 0, longest: 0, kmPoints: 0, elevPoints: 0, activeDays: 0, dayPoints: 0, series: 0, club: 0, organizer: 0, nominations: 0, race: 0, total: 0 });

/**
 * Очки конкурса по неделям (ключ недели = понедельник).
 * frozen: множество "memberId|weekId" замороженных недель: серию они не рвут и не продлевают.
 */
export function calcContest(members: Member[], rides: Ride[], opts: { frozen?: Set<string> } = {}): ContestResult {
  const starts = rides.map(r => mondayOf(r.date)).sort();
  if (!starts.length) return { weeks: [], byWeek: {} };
  // очки только за недели, воскресенье которых в 2027 году или позже (серия тоже считается с нуля с 2027)
  const first = `${RULES.startYear}-01-01`;
  const weeks = weeksBetween(starts[0], starts[starts.length - 1]).filter(w => addDays(w, 6) >= first);
  const byWeek: ContestResult['byWeek'] = {};
  for (const w of weeks) { byWeek[w] = {}; for (const m of members) byWeek[w][m.id] = emptyRow(); }

  const dayKm: Record<string, Record<string, number>> = {}; // "memberId|week" -> date -> km
  for (const r of rides) {
    if (!counted(r)) continue;
    const w = mondayOf(r.date), row = byWeek[w]?.[r.memberId];
    if (!row) continue;
    row.rides++; row.km += r.km; row.elev += r.elev;
    row.longest = Math.max(row.longest, r.km);
    row.kmPoints += kmPoints(r.km); row.elevPoints += elevPoints(r.elev);
    if (r.club && dow(r.date) === 0) row.club = RULES.club;
    if (r.organizer && r.group && !r.club) row.organizer += RULES.organizer;
    if (r.race) {
      row.race += RULES.race.participation;
      if (r.finished) row.race += RULES.race.finish + placePoints(r.place);
    }
    const k = `${r.memberId}|${w}`;
    (dayKm[k] ??= {})[r.date] = (dayKm[k][r.date] || 0) + r.km;
  }

  for (const w of weeks) {
    const rows = byWeek[w];
    for (const m of members) {
      const row = rows[m.id];
      for (const [d, km] of Object.entries(dayKm[`${m.id}|${w}`] || {})) {
        if (km >= RULES.activeDayKm) { row.activeDays++; row.dayPoints += isWinter(d) ? RULES.winterDayPoints : RULES.dayPoints; }
      }
      row.kmPoints = round1(row.kmPoints);
      row.elevPoints = round1(row.elevPoints);
      row.km = round1(row.km);
    }
    // номинации: лидер по км, по набору и самый длинный заезд; при ничьей получают все
    const rr = members.map(m => rows[m.id]);
    const mk = Math.max(...rr.map(x => x.km)), me = Math.max(...rr.map(x => x.elev)), ml = Math.max(...rr.map(x => x.longest));
    const N = RULES.nomination;
    for (const x of rr) {
      if (mk >= N.minKm && x.km === mk) x.nominations += N.points;
      if (me >= N.minElev && x.elev === me) x.nominations += N.points;
      if (ml >= N.minLongest && x.longest === ml) x.nominations += N.points;
    }
  }

  // серия: 4 недели подряд минимум по 2 дня от 20 км, после награды отсчёт заново
  for (const m of members) {
    let s = 0;
    for (const w of weeks) {
      if (opts.frozen?.has(`${m.id}|${w}`)) continue;
      const row = byWeek[w][m.id];
      if (row.activeDays >= RULES.series.minDays) { s++; if (s === RULES.series.weeks) { row.series = RULES.series.bonus; s = 0; } }
      else s = 0;
    }
  }
  for (const w of weeks) for (const m of members) {
    const x = byWeek[w][m.id];
    x.total = round1(x.kmPoints + x.elevPoints + x.dayPoints + x.series + x.club + x.organizer + x.nominations + x.race);
  }
  return { weeks, byWeek };
}

export function seasonTotals(res: ContestResult, members: Member[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const m of members) out[m.id] = round1(res.weeks.reduce((s, w) => s + res.byWeek[w][m.id].total, 0));
  return out;
}
