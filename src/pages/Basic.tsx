import { Link } from 'react-router-dom'
import { useData } from '../data'
import { byRank, memberColor } from '../ranks'
import { clubRide, races } from '../events'
import { untilText } from '../motion'

const MON_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря']
const isoLocal = (d: Date) => d.toLocaleDateString('sv-SE')
const human = (iso: string) => `${Number(iso.slice(8, 10))} ${MON_GEN[Number(iso.slice(5, 7)) - 1]}`

// Ближайшее воскресенье: если сегодня воскресенье, то сегодня.
function nextSunday(): string {
  const d = new Date()
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7))
  return isoLocal(d)
}

function UpcomingRides() {
  const today = isoLocal(new Date())
  const sunday = nextSunday()
  const race = races.find((r) => (r.dateEnd ?? r.date) >= today) // первая из ещё не прошедших гонок календаря
  return (
    <>
    <h2 className="h3">Ближайшие события</h2>
    <div className="next">
      <section className="nextcard">
        <h2>Клубный заезд</h2>
        <p className="when"><b>Воскресенье, {human(sunday)}, {clubRide.time}</b> <span className="until">{untilText(sunday)}</span></p>
        <p>Маршрут и место встречи — в телеграм-канале <a href={clubRide.telegramUrl} target="_blank" rel="noopener noreferrer">{clubRide.telegramLabel}</a>.</p>
      </section>
      <section className="nextcard">
        <h2>Соревнования</h2>
        {race ? (
          <>
            <p className="when"><b>{human(race.date)}{race.dateEnd ? ` – ${human(race.dateEnd)}` : ''}</b> <span className="until">{untilText(race.date, race.dateEnd)}</span></p>
            <p>{race.name}<br /><small>{race.place}</small></p>
            <p><a href={race.url} target="_blank" rel="noopener noreferrer">Подробности и регистрация ↗</a> · <Link to="/events">весь календарь</Link></p>
          </>
        ) : <p>Гонки сезона завершены. <Link to="/events">Мероприятия</Link></p>}
      </section>
    </div>
    </>
  )
}

export function Home() {
  return (
    <main className="page">
      <h1 className="title">FISHKA</h1>
      <p className="sub">Велоклуб</p>
      <UpcomingRides />
      <p>
        События клуба: <Link to="/zachety/rating/table">клубный зачет</Link> обновляется каждую неделю, в <Link to="/zachety/covidbike/table">Covidbike</Link> идёт секретная эпидемия, за <Link to="/zachety/badges/info">значки</Link> можно получить памятный значок, а в <Link to="/zachety/allyear/table">All year ride</Link> нужно закрыть все 365 дат года.
      </p>
    </main>
  )
}

export function Members() {
  const { members, loading } = useData()
  const list = [...members].sort(byRank) // по рангу, неактивные в конце
  return (
    <main className="page">
      <h1 className="title">Участники</h1>
      {loading ? <p>Загрузка…</p> : (
        <ul className="members">{list.map((m) => <li key={m.id} style={{ color: memberColor(m) }}>{m.name}{m.role && <small className="role"> — {m.role}</small>}</li>)}</ul>
      )}
    </main>
  )
}

export function Soon() {
  return (
    <main className="page">
      <h1 className="title">Скоро</h1>
      <p>Этот раздел ещё в работе.</p>
    </main>
  )
}
