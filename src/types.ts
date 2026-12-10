export type Member = { id: string; name: string; active: boolean }

// monthlyResults: один документ = один участник за один месяц
export type Result = {
  memberId: string
  year: number
  month: number // 1..12
  km: number
  elevation?: number // набор высоты, м
  points?: number // если не задано — очки = км
}

// virusTransfers: передача значка Covidbike. from пусто — значок выдан в начале сезона
export type Transfer = { date: string; from?: string | null; to: string } // date: 'YYYY-MM-DD'

// virusVaccines: вакцина участнику на N дней
export type Vaccine = { memberId: string; date: string; days: number }


// badgeAwards: кто выполнил значок. badge — название значка точно как в src/badges.ts
export type BadgeAward = { memberId: string; badge: string; date?: string }
