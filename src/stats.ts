import type { Member, Result } from './types'

export const points = (r: Result) => r.points ?? r.km

export type Row = { member: Member; km: number; elevation: number; points: number }

export function standings(members: Member[], results: Result[], year: number): Row[] {
  return members
    .map((member) => {
      const rs = results.filter((r) => r.memberId === member.id && r.year === year)
      return {
        member,
        km: rs.reduce((s, r) => s + (r.contestKm ?? r.km), 0), // в рейтинге только зачётные поездки
        elevation: rs.reduce((s, r) => s + (r.contestElevation ?? r.elevation ?? 0), 0),
        points: rs.reduce((s, r) => s + points(r), 0),
      }
    })
    .filter((r) => r.points > 0 || r.km > 0)
    .sort((a, b) => b.points - a.points || b.km - a.km)
}

export const yearsOf = (results: Result[]) =>
  [...new Set(results.map((r) => r.year))].sort((a, b) => b - a)

// Клубный рейтинг идёт с 2027 года (регламент 2027); до этого очков нет, только общая статистика.
export const RATING_START = 2027
export const ratingYears = (results: Result[]) =>
  [...new Set([RATING_START, ...yearsOf(results).filter((y) => y >= RATING_START)])].sort((a, b) => b - a)

export const fmt = (n: number) => n.toLocaleString('ru-RU')
export const MONTHS = ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек']
