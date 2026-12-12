import { Member, Ride } from './types';
import { dow } from './dates';

export interface BadgeInfo { key: string; group: string; level: string; condition: string; manual?: boolean; }
export const BADGES: BadgeInfo[] = [
  { key: 'CLUB 100', group: 'Километраж', level: 'Базовый', condition: '100 км за 1 поездку' },
  { key: 'CLUB 150', group: 'Километраж', level: 'Средний', condition: '150 км за 1 поездку' },
  { key: 'CLUB 200', group: 'Километраж', level: 'Элита', condition: '200 км за 1 поездку' },
  { key: '1000 UP', group: 'Набор высоты', level: 'Базовый', condition: '1000 м набора за 1 поездку' },
  { key: '1500 UP', group: 'Набор высоты', level: 'Сложный', condition: '1500 м набора за 1 поездку' },
  { key: '2000 UP', group: 'Набор высоты', level: 'Элита', condition: '2000 м набора за 1 поездку' },
  { key: 'SUNRISE', group: 'По времени', level: 'Сложный', condition: '5 заездов со стартом 04:00–05:00, каждый от 50 км' },
  { key: 'NIGHT RIDER', group: 'По времени', level: 'Средний', condition: '5 заездов со стартом 22:00–03:00, каждый от 30 км' },
  { key: '12 MONTHS BASE', group: 'Сезонные', level: 'Средний', condition: '12 месяцев подряд по 50 км' },
  { key: '12 MONTHS PRO', group: 'Сезонные', level: 'Элита', condition: '12 месяцев подряд по 300 км' },
  { key: '4 SEASONS', group: 'Сезонные', level: 'Сложный', condition: 'в каждом времени года 100 км за 1 заезд' },
  { key: 'FIVE GRAND', group: 'Сезонные', level: 'Сложный', condition: '5 000 км за год' },
  { key: 'TEN GRAND', group: 'Сезонные', level: 'Элита', condition: '10 000 км за год' },
  { key: 'CLUB LEGEND', group: 'Особые', level: 'Средний', condition: '20 воскресных клубных заездов' },
  { key: 'CRAZY', group: 'Особые', level: 'Элита', condition: '200 км и 2000 м набора за 1 поездку' },
  { key: 'CENTURY CLUB', group: 'Особые', level: 'Сложный', condition: '10 заездов по 100 км' },
  { key: 'EXPLORER', group: 'Особые', level: 'Базовый', condition: '20 разных населённых пунктов за год (по отметкам в заездах)' },
  { key: 'TOP SECRET 1', group: 'Секретные', level: 'Секретный', condition: 'условия скрыты (вручную)', manual: true },
  { key: 'TOP SECRET 2', group: 'Секретные', level: 'Секретный', condition: 'условия скрыты (вручную)', manual: true },
  { key: 'TOP SECRET 3', group: 'Секретные', level: 'Секретный', condition: 'условия скрыты (вручную)', manual: true },
];

/** Очки за значок по уровню (регламент 2027, п. 4.1). Руководитель может изменить при подтверждении. */
export const LEVEL_POINTS: Record<string, number> = { 'Базовый': 15, 'Средний': 30, 'Сложный': 45, 'Элита': 75, 'Секретный': 50 };
export const badgePoints = (key: string): number => LEVEL_POINTS[BADGES.find(b => b.key === key)?.level ?? ''] ?? 0;

export interface BadgeCandidate { memberId: string; key: string; year: number; date: string; }
export interface AwardedBadge extends BadgeCandidate { id: string; points: number; note?: string; manual?: boolean; }
export type DismissedBadge = BadgeCandidate;

// Зимой во времена года: декабрь, январь, февраль того же календарного года (решение клуба).
const SEASON = [1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 1];

/** Кто и когда выполнил значок за год. Считаются поездки на велосипеде любой длины. */
export function badgeCandidates(members: Member[], rides: Ride[], year: number): BadgeCandidate[] {
  const out: BadgeCandidate[] = [];
  for (const m of members) {
    const R = rides
      .filter(r => r.memberId === m.id && r.date.startsWith(String(year)) && r.type === 'bike')
      .sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1));
    const add = (key: string, date: string) => out.push({ memberId: m.id, key, year, date });
    const one = (key: string, fn: (r: Ride) => boolean) => { const r = R.find(fn); if (r) add(key, r.date); };
    const nth = (key: string, fn: (r: Ride) => boolean, n: number) => { const a = R.filter(fn); if (a.length >= n) add(key, a[n - 1].date); };
    one('CLUB 100', r => r.km >= 100); one('CLUB 150', r => r.km >= 150); one('CLUB 200', r => r.km >= 200);
    one('1000 UP', r => r.elev >= 1000); one('1500 UP', r => r.elev >= 1500); one('2000 UP', r => r.elev >= 2000);
    one('CRAZY', r => r.km >= 200 && r.elev >= 2000);
    nth('CENTURY CLUB', r => r.km >= 100, 10);
    nth('SUNRISE', r => r.time >= '04:00' && r.time <= '05:00' && r.km >= 50, 5);
    nth('NIGHT RIDER', r => (r.time >= '22:00' || r.time <= '03:00') && r.km >= 30, 5);
    nth('CLUB LEGEND', r => r.club && dow(r.date) === 0, 20);

    const ms = new Array(12).fill(0) as number[], seasonFirst: Record<number, string> = {};
    let total = 0, g5 = '', g10 = '';
    for (const r of R) {
      const mi = +r.date.slice(5, 7) - 1;
      ms[mi] += r.km; total += r.km;
      if (!g5 && total >= 5000) g5 = r.date;
      if (!g10 && total >= 10000) g10 = r.date;
      if (r.km >= 100 && !seasonFirst[SEASON[mi]]) seasonFirst[SEASON[mi]] = r.date;
    }
    for (const [key, thr] of [['12 MONTHS BASE', 50], ['12 MONTHS PRO', 300]] as const) {
      if (ms.every(v => v >= thr)) {
        let q = 0, d = '';
        for (const r of R) if (r.date.slice(5, 7) === '12') { q += r.km; if (!d && q >= thr) d = r.date; }
        add(key, d);
      }
    }
    // EXPLORER: 20 разных населённых пунктов за год, дата по заезду, на котором набралось 20
    const seen = new Set<string>(); let explorer = '';
    for (const r of R) { for (const p of r.places ?? []) seen.add(p); if (!explorer && seen.size >= 20) explorer = r.date; }
    if (explorer) add('EXPLORER', explorer);
    if (g5) add('FIVE GRAND', g5);
    if (g10) add('TEN GRAND', g10);
    if ([1, 2, 3, 4].every(s => seasonFirst[s])) add('4 SEASONS', [1, 2, 3, 4].map(s => seasonFirst[s]).sort()[3]);
  }
  return out;
}

export const badgeKey = (c: BadgeCandidate) => `${c.memberId}|${c.key}|${c.year}`;

/** Кандидаты, которых ещё не подтвердили и не отклонили. */
export function pendingBadges(cands: BadgeCandidate[], awarded: BadgeCandidate[], dismissed: BadgeCandidate[]): BadgeCandidate[] {
  const seen = new Set([...awarded, ...dismissed].map(badgeKey));
  return cands.filter(c => !seen.has(badgeKey(c)));
}
/** Выданные автоматически значки, условие которых по поездкам больше не выполняется. */
export function staleAwards(awarded: AwardedBadge[], cands: BadgeCandidate[]): AwardedBadge[] {
  const ok = new Set(cands.map(badgeKey));
  return awarded.filter(a => !a.manual && !ok.has(badgeKey(a)));
}
