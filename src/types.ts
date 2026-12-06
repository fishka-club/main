export type Member = { id: string; name: string; active: boolean }

// Коллекция monthlyResults: один документ = один участник за один месяц
export type Result = {
  memberId: string
  year: number
  month: number // 1..12
  km: number
  elevation?: number // набор высоты, м
  points?: number // если не задано — очки = км
}
