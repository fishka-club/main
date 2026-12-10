// Тексты разделов. Правьте здесь — это обычный текст.
// Блок: строка = абзац, массив строк = маркированный список, {ol: [...]} = нумерованный, {h: '...'} = подзаголовок.
import type { IconName } from './icons'
import { allyearRegulation, badgesRegulation, covidbikeRegulation, ratingRegulation } from './regulations'

export type Block = string | string[] | { ol: string[] } | { h: string } | { table: { head: string[]; rows: string[][] } }
export type TabKey = 'regulation' | 'table' | 'months' | 'years' | 'info' | 'done'

export const firstTab = (key: string) => sections.find((s) => s.key === key)?.tabs[0]?.key ?? 'regulation'

export type Section = {
  key: string
  title: string
  subtitle: string
  icon: IconName
  tabs: { key: TabKey; label: string }[]
  regulation: Block[]
  info: Block[]
}

export const MOTTO = 'Carpe viam, carpe diem'
export const MOTTO_RU = 'Лови дорогу, лови день'

export const sections: Section[] = [
  {
    key: 'rating',
    title: 'Клубный рейтинг',
    subtitle: 'Очки клубного зачёта, обновляются каждую неделю',
    icon: 'chart',
    tabs: [
      { key: 'table', label: 'Таблица' },
      { key: 'months', label: 'По месяцам' },
      { key: 'years', label: 'Итоги года' },
      { key: 'regulation', label: 'Регламент' },
    ],
    regulation: ratingRegulation,
    info: [],
  },
  {
    key: 'covidbike',
    title: 'Covidbike',
    subtitle: 'Секретная эпидемия: кто меньше всех проболеет',
    icon: 'bike',
    tabs: [
      { key: 'table', label: 'Таблица' },
      { key: 'regulation', label: 'Регламент' },
    ],
    regulation: covidbikeRegulation,
    info: [],
  },
  {
    key: 'badges',
    title: 'Значки',
    subtitle: 'Разовые достижения 2027 года',
    icon: 'shield',
    tabs: [
      { key: 'info', label: 'Информация' },
      { key: 'done', label: 'Выполнение' },
      { key: 'regulation', label: 'Регламент' },
    ],
    regulation: badgesRegulation,
    info: [],
  },
  {
    key: 'allyear',
    title: 'All year ride',
    subtitle: 'Закрой все 365 дат года заездом от 15 км',
    icon: 'calendar',
    tabs: [
      { key: 'table', label: 'Таблица' },
      { key: 'regulation', label: 'Регламент' },
    ],
    regulation: allyearRegulation,
    info: [],
  },
]
