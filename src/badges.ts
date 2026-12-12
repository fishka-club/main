// Значки FISHKA 2027 (регламент 2027). Правьте здесь.
// Картинка значка: public/badges/<название>.png — файл называется точно как значок,
// например «CLUB 100.png» или «12 MONTHS BASE.png». Нет картинки — показывается заглушка.
export type Category = 'Базовый' | 'Средний' | 'Сложный' | 'Элита'
export type BadgeInfo = { name: string; category: Category; text: string }
export type BadgeGroup = { title: string; badges: BadgeInfo[] }

export const badgeIntro =
  'Значки — разовые достижения 2027 года. Считаются любые заезды, на любом велосипеде (кроме электровелосипедов), любой длины. Очки за получение значка начисляются в регламенте «Клубный зачёт FISHKA 2027».'

export const badgeGroups: BadgeGroup[] = [
  {
    title: 'Километраж',
    badges: [
      { name: 'CLUB 100', category: 'Базовый', text: 'Проехать 100 километров за 1 поездку.' },
      { name: 'CLUB 150', category: 'Средний', text: 'Проехать 150 километров за 1 поездку.' },
      { name: 'CLUB 200', category: 'Элита', text: 'Проехать 200 километров за 1 поездку.' },
    ],
  },
  {
    title: 'Набор высоты',
    badges: [
      { name: '1000 UP', category: 'Базовый', text: 'Набрать 1000 метров высоты за 1 поездку.' },
      { name: '1500 UP', category: 'Сложный', text: 'Набрать 1500 метров высоты за 1 поездку.' },
      { name: '2000 UP', category: 'Элита', text: 'Набрать 2000 метров высоты за 1 поездку.' },
    ],
  },
  {
    title: 'По времени',
    badges: [
      { name: 'SUNRISE', category: 'Сложный', text: 'Проехать 5 утренних заездов (старт с 04:00 до 05:00) не менее 50 километров.' },
      { name: 'NIGHT RIDER', category: 'Средний', text: 'Проехать 5 ночных заездов (старт с 22:00 до 03:00) не менее 30 километров.' },
    ],
  },
  {
    title: 'Сезонные',
    badges: [
      { name: '12 MONTHS BASE', category: 'Средний', text: '12 месяцев подряд по 50 километров в каждом.' },
      { name: '12 MONTHS PRO', category: 'Элита', text: '12 месяцев подряд по 300 километров в каждом.' },
      { name: '4 SEASONS', category: 'Сложный', text: 'В каждом времени года проехать 100 километров (за 1 заезд). Зима: январь, февраль и декабрь; весна: март–май; лето: июнь–август; осень: сентябрь–ноябрь.' },
      { name: 'FIVE GRAND', category: 'Сложный', text: 'Проехать 5 000 километров за год.' },
      { name: 'TEN GRAND', category: 'Элита', text: 'Проехать 10 000 километров за год.' },
    ],
  },
  {
    title: 'Особые',
    badges: [
      { name: 'CLUB LEGEND', category: 'Средний', text: '20 раз посетить клубный воскресный заезд (больше половины маршрута).' },
      { name: 'CRAZY', category: 'Элита', text: 'Проехать 200 километров с набором высоты 2000 метров (за одну поездку).' },
      { name: 'CENTURY CLUB', category: 'Сложный', text: 'Проехать 100 километров 10 раз (10 отдельных заездов).' },
      { name: 'EXPLORER', category: 'Базовый', text: 'Посетить 20 населённых пунктов (см. примечание в регламенте).' },
    ],
  },
]

// Категория «Секретные»: названия видны, условия скрыты. Картинка: public/badges/TOP SECRET 1.png и т.д. (имя файла с пробелами, как название)
export const secretGroupTitle = 'Секретные'
export const secretBadgeNames = ['TOP SECRET 1', 'TOP SECRET 2', 'TOP SECRET 3']

export const badgeList: BadgeInfo[] = badgeGroups.flatMap((g) => g.badges)

export const badgeImageUrl = (name: string) => `${import.meta.env.BASE_URL}badges/${encodeURIComponent(name)}.png`
