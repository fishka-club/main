// Ранг участника: число, которое ставит админ. Участникам сайта не показывается, от него зависят порядок
// и цвет имени в списке «Участники»: меньше число, выше в списке (1 — президент и руководство, 2 — админы, 4 — обычные участники).
// Не задан ранг — считается как у обычного участника (DEFAULT_RANK). Неактивные всегда в конце списка и серые.
export const DEFAULT_RANK = 4
export const INACTIVE_COLOR = '#9a9fa4'
// Цвет имени по рангу. Рангов без цвета (в том числе 4 и выше) — обычный цвет текста. Правьте здесь.
export const RANK_COLORS: Record<number, string> = { 1: '#d60606', 2: '#5f3dc4', 3: '#1c7ed6' }

type M = { name: string; active: boolean; rank?: number }
export const rankOf = (m: M) => (typeof m.rank === 'number' && Number.isFinite(m.rank) ? m.rank : DEFAULT_RANK)
export const memberColor = (m: M): string | undefined => (m.active ? RANK_COLORS[rankOf(m)] : INACTIVE_COLOR)
/** Порядок списка: активные по рангу, затем по алфавиту; неактивные в конце. */
export const byRank = (a: M, b: M) =>
  Number(b.active) - Number(a.active) || (a.active ? rankOf(a) - rankOf(b) : 0) || a.name.localeCompare(b.name, 'ru')
