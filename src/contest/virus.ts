import { Member } from './types';
import { addDays, diffDays } from './dates';

export const EMPEROR = 'emp';
export interface Transfer { id: string; date: string; from: string; to: string; note?: string; otherRide?: boolean; seq?: number; }
/** Порядок передач: по дате, затем по seq (две передачи в один день). */
export const sortTransfers = (t: Transfer[]): Transfer[] => [...t].sort((a, b) => a.date.localeCompare(b.date) || (a.seq ?? 0) - (b.seq ?? 0));
export interface Vaccine { id: string; memberId: string; date: string; days: number; }
export interface VirusState { transfers: Transfer[]; vaccines: Vaccine[]; excluded: string[]; end?: string; }

interface Stint { memberId: string; from: string; to: string; open: boolean; }

function buildStints(transfers: Transfer[], until: string) {
  const stints: Stint[] = [], received: Record<string, number> = {}, given: Record<string, number> = {};
  const distinct: Record<string, Set<string>> = {}, errors: string[] = [];
  let cur = EMPEROR, since = '';
  transfers.forEach((t, i) => {
    if (t.from !== cur) errors.push(`Передача №${i + 1}: передаёт не текущий носитель`);
    if (cur !== EMPEROR) {
      stints.push({ memberId: cur, from: since, to: t.date, open: false });
      given[cur] = (given[cur] || 0) + 1;
      (distinct[cur] ??= new Set()).add(t.to);
    }
    received[t.to] = (received[t.to] || 0) + 1;
    cur = t.to; since = addDays(t.date, 1); // новому носителю день считается со следующего дня
  });
  if (cur !== EMPEROR) stints.push({ memberId: cur, from: since, to: until, open: true });
  return { stints, received, given, distinct, errors, current: cur, since };
}

const stintDays = (s: Stint) => Math.max(0, diffDays(s.from, s.to) + 1);

export interface VirusRow {
  memberId: string; days: number; saved: number; infections: number; given: number;
  distinct: number; longestHealthy: number; longestSick: number;
}
export interface VirusResult {
  rows: VirusRow[]; vaccineEffects: Record<string, { effective: boolean; saved: number }>;
  current: string; since: string; until: string; started: boolean; errors: string[];
}

/** Штрафные дни считаются по календарю; вакцина снимает N следующих дней, если человек болел в день выдачи. */
export function calcVirus(state: VirusState, members: Member[], opts: { today: string }): VirusResult {
  const until = state.end || opts.today;
  const b = buildStints(state.transfers, until);
  const first = state.transfers.length ? addDays(state.transfers[0].date, 1) : '';
  const effects: VirusResult['vaccineEffects'] = {};
  const rows = members.filter(m => !state.excluded.includes(m.id)).map<VirusRow>(m => {
    const mine = b.stints.filter(s => s.memberId === m.id);
    const vv = state.vaccines.filter(v => v.memberId === m.id).map(v => ({
      id: v.id, d: v.date, e: addDays(v.date, v.days),
      ok: mine.some(s => s.from <= v.date && v.date <= s.to), n: 0,
    }));
    vv.forEach(v => { effects[v.id] = { effective: v.ok, saved: 0 }; });
    let days = 0, saved = 0, carry = 0, heal = 0, prevEnd = first ? addDays(first, -1) : '';
    for (const s of mine) {
      const n = stintDays(s); if (!n) continue;
      carry = Math.max(carry, n);
      heal = Math.max(heal, diffDays(prevEnd, s.from) - 1);
      prevEnd = s.to;
      for (let d = s.from; d <= s.to; d = addDays(d, 1)) {
        const v = vv.find(x => x.ok && d > x.d && d <= x.e);
        if (v) { v.n++; saved++; } else days++;
      }
    }
    if (prevEnd) heal = Math.max(heal, diffDays(prevEnd, until));
    vv.forEach(v => { effects[v.id].saved = v.n; });
    return {
      memberId: m.id, days, saved, infections: b.received[m.id] || 0, given: b.given[m.id] || 0,
      distinct: b.distinct[m.id]?.size || 0, longestHealthy: Math.max(0, heal), longestSick: carry,
    };
  });
  return { rows, vaccineEffects: effects, current: b.current, since: b.since, until, started: state.transfers.length > 0, errors: b.errors };
}

/**
 * Таблица для публичного сайта: только закрытые периоды болезни (человек уже передал значок).
 * Текущий носитель и журнал передач не раскрываются, пока значок не передан дальше.
 */
export interface PublicVirusRow { days: number; given: number; vaccines: number; }
export function publicVirusTable(state: VirusState, members: Member[]): Record<string, PublicVirusRow> {
  const b = buildStints(state.transfers, state.end || '9999-12-31');
  const out: Record<string, PublicVirusRow> = {};
  for (const m of members) {
    if (state.excluded.includes(m.id)) continue;
    const closed = b.stints.filter(s => s.memberId === m.id && !s.open);
    if (!closed.length) continue;
    const vv = state.vaccines.filter(v => v.memberId === m.id && closed.some(x => x.from <= v.date && v.date <= x.to));
    let days = 0, used = new Set<string>();
    for (const s of closed) for (let d = s.from; d <= s.to; d = addDays(d, 1)) {
      const v = vv.find(x => d > x.date && d <= addDays(x.date, x.days));
      if (v) used.add(v.id); else days++;
    }
    out[m.id] = { days, given: closed.length, vaccines: used.size };
  }
  return out;
}

/** Проверка новой передачи по правилам. Возвращает текст ошибки или null. */
export function checkTransfer(state: VirusState, t: { date: string; to: string; otherRide?: boolean }): string | null {
  const cur = buildStints(state.transfers, t.date).current;
  const last = state.transfers[state.transfers.length - 1];
  if (last && t.date < last.date) return 'Дата раньше последней передачи';
  if (t.to === cur) return 'Нельзя передать самому себе';
  if (last && last.date === t.date && !t.otherRide) return 'Нельзя передать в том же заезде, где получил';
  const bad = state.transfers.find(x => x.from === t.to && x.to === cur && diffDays(x.date, t.date) <= 7);
  if (bad) return `Обратное заражение: защита 7 дней после передачи ${bad.date}`;
  return null;
}

export interface VirusTitles { leader: string[]; master: string[]; spreader: string[]; lucky: string[]; immune: string[]; carrier: string[]; }
export function virusTitles(rows: VirusRow[]): VirusTitles {
  const top = (k: keyof VirusRow) => { const mx = Math.max(0, ...rows.map(r => r[k] as number)); return mx > 0 ? rows.filter(r => r[k] === mx).map(r => r.memberId) : []; };
  const minDays = Math.min(...rows.map(r => r.days));
  return {
    leader: rows.length ? rows.filter(r => r.days === minDays).map(r => r.memberId) : [],
    master: top('given'), spreader: top('distinct'),
    lucky: rows.filter(r => r.infections === 0).map(r => r.memberId),
    immune: top('longestHealthy'), carrier: top('longestSick'),
  };
}
