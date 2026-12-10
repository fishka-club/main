import type { AllYear, BadgeAward, Member, RaceResult, Result, VirusPublic } from './types'

const names = ['Иванов Иван', 'Петров Сергей', 'Сидоров Алексей', 'Кузнецов Дмитрий', 'Васильев Андрей']
const year = new Date().getFullYear()

export const demoMembers: Member[] = names.map((name, i) => ({ id: `m${i}`, name, active: true }))
export const demoResults: Result[] = demoMembers.flatMap((m, i) =>
  Array.from({ length: 10 }, (_, k) => ({
    memberId: m.id, year, month: k + 1,
    km: Math.round(90 - i * 9 + ((k * 37 + i * 11) % 40)),
    elevation: Math.round(600 + ((k * 211 + i * 97) % 900)),
    points: Math.round(80 - i * 8 + ((k * 29 + i * 7) % 30)),
  })),
)
export const demoBadges: BadgeAward[] = [
  { memberId: 'm0', badge: 'CLUB 100' }, { memberId: 'm1', badge: 'CLUB 100' }, { memberId: 'm2', badge: '1000 UP' },
]
export const demoRaces: RaceResult[] = [
  { memberId: 'm0', year, date: `${year}-05-08`, stage: 'Orheiul Vechi', place: 3 },
  { memberId: 'm1', year, date: `${year}-06-13`, stage: 'Строенцы XCM', place: 1 },
]
const days = (n: number) => Array.from({ length: n }, (_, i) => {
  const d = new Date(Date.UTC(2027, 0, 1 + ((i * 3) % 364)))
  return d.toISOString().slice(5, 10)
}).filter((v, i, a) => a.indexOf(v) === i).sort()
export const demoAllYear: AllYear[] = [
  { memberId: 'm0', dates: days(120), bonus: false, count: days(120).length, remaining: 365 - days(120).length },
  { memberId: 'm1', dates: days(40), bonus: true, count: days(40).length, remaining: 365 - days(40).length },
]
export const demoVirus: VirusPublic = {
  rows: { m0: { days: 12, given: 1, vaccines: 0 }, m2: { days: 9, given: 1, vaccines: 1 } },
  publishedAt: `${year}-06-01T20:00:00Z`,
}
