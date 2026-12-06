import { Link } from 'react-router-dom'
import { useData } from '../data'

export function Home() {
  return (
    <main className="page">
      <h1 className="title">Заводные фишки</h1>
      <p className="sub">Велоклуб для тех, кто любит кататься</p>
      <p>
        Следите за клубным конкурсом: <Link to="/zachety/rating">рейтинг участников</Link> обновляется каждый месяц.
      </p>
    </main>
  )
}

export function Members() {
  const { members, loading } = useData()
  const list = members.filter((m) => m.active).sort((a, b) => a.name.localeCompare(b.name, 'ru'))
  return (
    <main className="page">
      <h1 className="title">Участники</h1>
      {loading ? <p>Загрузка…</p> : (
        <ul className="members">{list.map((m) => <li key={m.id}>{m.name}</li>)}</ul>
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
