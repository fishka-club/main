import type { Member, Transfer, Vaccine } from './types'

const DAY = 86400000
const day = (s: string) => Math.floor(Date.parse(s.slice(0, 10) + 'T00:00:00Z') / DAY)

export type VirusRow = {
  member: Member
  sickDays: number // засчитанные дни болезни
  infected: number // сколько заразил
  maxHealthy: number // самая длинная серия здоровых дней после первого заражения
  vaccines: number // вакцин получено (сработавших)
  carrier: boolean // носитель сейчас
}

export const virusYears = (t: Transfer[]) =>
  [...new Set(t.map((x) => Number(x.date.slice(0, 4))))].sort((a, b) => b - a)

/*
 Правила расчёта (поменять можно здесь):
 - Первый носитель (from пусто) болеет с даты выдачи.
 - День передачи считается тому, кто передал; новый заражённый считается со следующего дня.
 - Вакцина работает, если участник болел в день вакцины: следующие N дней болезни не засчитываются.
 - Здоровые дни считаются с первого заражения участника.
 - В таблице только те, кто хоть раз болел.
*/
export function virusStandings(members: Member[], transfers: Transfer[], vaccines: Vaccine[], year: number): VirusRow[] {
  const last = Math.min(Math.floor(Date.now() / DAY), day(`${year}-12-31`))
  const ts = transfers.filter((t) => t.date.startsWith(String(year))).sort((a, b) => a.date.localeCompare(b.date))

  type Span = { start: number; end: number | null }
  const spans = new Map<string, Span[]>()
  const open = new Map<string, Span>()
  for (const t of ts) {
    const d = day(t.date)
    if (t.from) {
      const o = open.get(t.from)
      if (o) { o.end = d; open.delete(t.from) }
    }
    const s: Span = { start: t.from ? d + 1 : d, end: null }
    open.set(t.to, s)
    spans.set(t.to, [...(spans.get(t.to) ?? []), s])
  }

  const rows: VirusRow[] = []
  for (const member of members) {
    const sp = (spans.get(member.id) ?? [])
      .map((s) => ({ start: s.start, end: Math.min(s.end ?? last, last) }))
      .filter((s) => s.start <= s.end)
    if (!sp.length) continue

    const sick = new Set<number>()
    sp.forEach((s) => { for (let x = s.start; x <= s.end; x++) sick.add(x) })

    const free = vaccines
      .filter((v) => v.memberId === member.id && v.date.startsWith(String(year)))
      .map((v) => ({ from: day(v.date) + 1, to: day(v.date) + v.days, at: day(v.date) }))
      .filter((w) => sick.has(w.at))

    let counted = 0
    sick.forEach((x) => { if (!free.some((w) => x >= w.from && x <= w.to)) counted++ })

    const first = Math.min(...sp.map((s) => s.start))
    let run = 0, best = 0
    for (let x = first; x <= last; x++) {
      if (sick.has(x)) run = 0
      else { run++; best = Math.max(best, run) }
    }

    rows.push({
      member, sickDays: counted, maxHealthy: best, vaccines: free.length,
      infected: ts.filter((t) => t.from === member.id).length,
      carrier: !!open.get(member.id) && (open.get(member.id)!.start <= last),
    })
  }
  return rows.sort((a, b) => a.sickDays - b.sickDays || b.maxHealthy - a.maxHealthy)
}
