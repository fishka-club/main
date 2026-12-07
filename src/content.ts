// Тексты разделов. Правьте здесь — это обычный текст.
// Каждый блок: строка = абзац, массив строк = маркированный список.
import type { IconName } from './icons'

export type Block = string | string[]
export type TabKey = 'regulation' | 'table' | 'months' | 'years' | 'info'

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

export const MOTTO = 'Carpe diem, carpe viam'
export const MOTTO_RU = 'Лови момент, наслаждайся дорогой'

export const sections: Section[] = [
  {
    key: 'rating',
    title: 'Клубный рейтинг',
    subtitle: 'Километры и очки за весь год',
    icon: 'chart',
    tabs: [
      { key: 'regulation', label: 'Регламент' },
      { key: 'table', label: 'Таблица' },
      { key: 'months', label: 'По месяцам' },
      { key: 'years', label: 'Итоги года' },
    ],
    regulation: [
      'Клубный рейтинг идёт весь календарный год: катайтесь, набирайте очки и поднимайтесь в таблице.',
      [
        'Зачёт идёт с 1 января по 31 декабря.',
        'Очки начисляются за километры, проеханные в клубных покатушках.',
        'Результаты вносятся раз в месяц, после этого обновляется таблица.',
        'Победители года получают награды клуба.',
      ],
    ],
    info: [],
  },
  {
    key: 'covidbike',
    title: 'Covidbike',
    subtitle: 'Игра на весь сезон: кто меньше всех проболеет',
    icon: 'bike',
    tabs: [
      { key: 'regulation', label: 'Регламент' },
      { key: 'table', label: 'Таблица' },
    ],
    regulation: [
      'В начале сезона значок получает один участник — он «заражён». Кто едет вместе с носителем, может получить значок, а тот, кто передал, выздоравливает.',
      'Побеждает тот, у кого за сезон меньше всего дней заражения.',
      [
        'День передачи считается тому, кто болел; новый заражённый считается со следующего дня.',
        'Вакцина даётся за километры (например, 100 км — защита на 5 дней).',
        'Пороги вакцины клуб определяет сам и может менять между сезонами.',
      ],
    ],
    info: [],
  },
  {
    key: 'badges',
    title: 'Значки',
    subtitle: 'Клубные достижения',
    icon: 'shield',
    tabs: [{ key: 'info', label: 'Информация' }],
    regulation: [],
    info: [
      'Значки выдаются за достижения в клубе. Список значков, условия получения и как они выглядят впишите сюда.',
    ],
  },
]
