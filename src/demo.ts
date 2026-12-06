import type { BadgeAward, Member, Result, Transfer, Vaccine } from './types'

const names = ['Иванов Иван', 'Петров Сергей', 'Сидоров Алексей', 'Кузнецов Дмитрий', 'Васильев Андрей']
const year = new Date().getFullYear()

export const demoMembers: Member[] = names.map((name, i) => ({ id: `m${i}`, name, active: true }))
export const demoResults: Result[] = demoMembers.flatMap((m, i) =>
  Array.from({ length: 10 }, (_, k) => ({
    memberId: m.id, year, month: k + 1,
    km: Math.round(90 - i * 9 + ((k * 37 + i * 11) % 40)),
    elevation: Math.round(600 + ((k * 211 + i * 97) % 900)),
  })),
)
export const demoTransfers: Transfer[] = [
  { date: `${year}-03-01`, from: null, to: 'm0' },
  { date: `${year}-03-15`, from: 'm0', to: 'm2' },
  { date: `${year}-04-10`, from: 'm2', to: 'm1' },
  { date: `${year}-05-20`, from: 'm1', to: 'm3' },
  { date: `${year}-06-25`, from: 'm3', to: 'm0' },
]
export const demoVaccines: Vaccine[] = [{ memberId: 'm1', date: `${year}-04-20`, days: 5 }]
export const demoBadges: BadgeAward[] = [
  { memberId: 'm0', badge: '1000 км' }, { memberId: 'm0', badge: 'Первый подъём' },
  { memberId: 'm1', badge: '1000 км' }, { memberId: 'm2', badge: 'Первый подъём' },
]
