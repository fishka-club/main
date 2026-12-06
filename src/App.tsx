import { NavLink, Navigate, Route, Routes } from 'react-router-dom'
import { Home, Members, Soon } from './pages/Basic'
import { Zachety, RegulationPage, RatingPage, InterimPage, YearPage } from './pages/Zachety'
import { useData } from './data'

const NAV = [
  { to: '/', label: 'Главная', end: true },
  { to: '/zachety', label: 'Зачеты' },
  { to: '/events', label: 'Мероприятия' },
  { to: '/gallery', label: 'Галерея' },
  { to: '/members', label: 'Участники' },
  { to: '/awards', label: 'Награды' },
  { to: '/about', label: 'О клубе' },
  { to: '/contacts', label: 'Контакты' },
]

function Gear() {
  return (
    <svg className="gear" viewBox="0 0 64 64" aria-hidden="true">
      <circle cx="32" cy="32" r="20" fill="none" stroke="currentColor" strokeWidth="9" strokeDasharray="7 4.6" />
      <circle cx="32" cy="32" r="14" fill="none" stroke="currentColor" strokeWidth="5" />
    </svg>
  )
}

export default function App() {
  const { demo } = useData()
  return (
    <>
      <header className="banner">
        <Gear />
        <div className="brand">
          <span>Заводные</span>
          <span className="red">фишки</span>
        </div>
        <p className="tagline">Велоклуб для тех, кто любит кататься</p>
      </header>
      <nav className="topnav" aria-label="Основное меню">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>
        ))}
      </nav>
      {demo && <div className="demo">Демо-данные: Firebase не подключён (см. README)</div>}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/zachety" element={<Zachety />}>
          <Route index element={<RegulationPage />} />
          <Route path="rating" element={<RatingPage />} />
          <Route path="interim" element={<InterimPage />} />
          <Route path="year" element={<YearPage />} />
        </Route>
        <Route path="/members" element={<Members />} />
        {['events', 'gallery', 'awards', 'about', 'contacts'].map((p) => (
          <Route key={p} path={`/${p}`} element={<Soon />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
