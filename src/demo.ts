import type { Member, Result } from './types'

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
