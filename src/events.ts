// Мероприятия. Правьте здесь.
export const rides = {
  title: 'Выезды',
  when: 'Каждое воскресенье',
  text: 'Маршрут и место встречи публикуются в группе клуба.',
  groupUrl: '', // вставьте ссылку на группу — появится кнопка «Открыть группу»
}

export type Race = {
  date: string // 'YYYY-MM-DD', первый день
  dateEnd?: string // для многодневок
  name: string
  place: string
  distances?: string
  kind?: string
  url: string
}

export const races: Race[] = [
  { date: '2027-03-27', name: 'КИЦКАНСКИЙ ЛЕС XCM 2027', place: 'Тирасполь, Кицканский лес', distances: '63 км, 42 км, 21 км, детская — 3 км', kind: 'MTB велогонка', url: 'http://hi-trail.ru/kickanskij-les-xcm-2027/' },
  { date: '2027-04-17', name: 'ФРУНЗЕ XCM 2027', place: 'Фрунзе, Слободзейский район', distances: 'детская — 5 км, 22 км, 44 км, 66 км', kind: 'MTB велогонка', url: 'http://hi-trail.ru/frunze-xcm-2027/' },
  { date: '2027-05-08', name: 'ORHEIUL VECHI XCM 2027', place: 'Butuceni, Moldova', url: 'https://mtb.md/' },
  { date: '2027-05-23', name: 'ДОЙБАНЫ XCM 2027', place: 'Дойбаны, Дубоссарский район', distances: '66 км, 44 км, 22 км, детская — 4 км', kind: 'MTB велогонка', url: 'http://hi-trail.ru/dojbany-xcm-2027/' },
  { date: '2027-06-12', dateEnd: '2027-06-13', name: 'СТРОЕНЦЫ XCS 2027', place: 'Строенцы, Рыбницкий район', distances: 'короткая, средняя, длинная', kind: 'MTB веломногодневка', url: 'http://hi-trail.ru/stroency-xcs-2027/' },
  { date: '2027-06-13', name: 'СТРОЕНЦЫ XCM 2027', place: 'Строенцы, Рыбницкий район', distances: '60 км, 40 км, 20 км, детская — 4 км', kind: 'MTB велогонка', url: 'http://hi-trail.ru/stroency-xcm-2027/' },
  { date: '2027-07-11', name: 'НИСТРУ XCM 2027', place: 'Гояны, Дубоссарский район', distances: '69 км, 46 км, 23 км, детская — 4 км', kind: 'MTB велогонка', url: 'http://hi-trail.ru/nistru-xcm-2027/' },
  { date: '2027-09-04', name: 'ГОРКА XCM 2027', place: 'Красногорка, Григориопольский район', distances: '57 км, 38 км, 19 км, детская — 4 км', kind: 'MTB велогонка', url: 'http://hi-trail.ru/gorka-xcm-2027/' },
  { date: '2027-10-02', name: 'ВАЛЯ АДЫНКА XCM 2027', place: 'Валя Адынка, Каменский район', distances: '63 км, 42 км, 21 км, детская — 4 км', kind: 'MTB велогонка', url: 'http://hi-trail.ru/valya-adynka-xcm-2027/' },
  { date: '2027-11-06', name: 'БЕЛАЯ ДОЛИНА XCM 2027', place: 'Большой Молокиш, Рыбницкий район', distances: '57 км, 31 км, 11 км, детская — 4 км', kind: 'MTB велогонка', url: 'http://hi-trail.ru/belaya-dolina-xcm-2027/' },
]

// Клубный заезд на главной: каждое воскресенье, дата подставляется автоматически (ближайшее воскресенье).
export const clubRide = {
  time: '10:00',
  telegramUrl: 'https://t.me/club_fishka',
  telegramLabel: 't.me/club_fishka',
}
