import { Link } from 'react-router-dom'
import { useData } from '../data'
import { byRank, memberColor } from '../ranks'

export function Home() {
  return (
    <main className="page">
      <h1 className="title">FISHKA</h1>
      <p className="sub">Велоклуб</p>
      <p>
        Зачеты клуба: <Link to="/zachety/rating/table">клубный рейтинг</Link> обновляется каждую неделю, в <Link to="/zachety/covidbike/table">Covidbike</Link> идёт секретная эпидемия, за <Link to="/zachety/badges/info">значки</Link> можно получить очки, а в <Link to="/zachety/allyear/table">All year ride</Link> нужно закрыть все 365 дат года.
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
