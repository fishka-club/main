export type Member = { id: string; name: string; active: boolean; role?: string; rank?: number } // role: должность, rank: порядок и цвет в списке (задаются в админке)

// monthlyResults: один документ = один участник за один месяц. Пишет админка (кнопка «Опубликовать»).
// km и elevation: общая статистика (все поездки); contestKm и contestElevation: только зачётные поездки.
export type Result = {
  memberId: string
  year: number
  month: number // 1..12
  km: number
  elevation?: number // набор высоты, м
  contestKm?: number
  contestElevation?: number
  points?: number // если не задано, очки = км
}

// badgeAwards: кто выполнил значок. badge: название значка точно как в src/badges.ts
export type BadgeAward = { memberId: string; badge: string; date?: string }

// raceResults: места в гонках для страницы «Награды»
export type RaceResult = { memberId: string; date: string; year: number; stage: string; place: number }

// allYear/<memberId>: прогресс конкурса All year ride. dates: закрытые даты «ММ-ДД»
export type AllYear = { memberId: string; dates: string[]; bonus: boolean; count: number; remaining: number; completedAt?: string }

// virusPublic/table: публикуется админкой. Только закрытые периоды болезни, текущий носитель не раскрывается
export type VirusRow = { days: number; given: number; vaccines: number }
export type VirusPublic = { rows: Record<string, VirusRow>; publishedAt?: string }
