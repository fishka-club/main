import { Suspense, lazy, useEffect, useState } from 'react'
import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Home, Members, Soon } from './pages/Basic'
import { Awards } from './pages/Awards'
import { Events } from './pages/Events'
import { Stats } from './pages/Stats'
import { SectionIndex, SectionLayout, TabPage, Zachety } from './pages/Zachety'
import { useData } from './data'
import { Icon, type IconName } from './icons'
import { MOTTO, MOTTO_RU } from './content'

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Главная', icon: 'home', end: true },
  { to: '/zachety', label: 'Зачеты', icon: 'trophy' },
  { to: '/stats', label: 'Статистика клуба', icon: 'chart' },
  { to: '/events', label: 'Мероприятия', icon: 'calendar' },
  { to: '/gallery', label: 'Галерея', icon: 'image' },
  { to: '/members', label: 'Участники', icon: 'group' },
  { to: '/awards', label: 'Награды', icon: 'star' },
  { to: '/about', label: 'О клубе', icon: 'info' },
  { to: '/contacts', label: 'Контакты', icon: 'mail' },
]

// Баннер: положите свою картинку в public/banner.jpg (рекомендуется 1600 × 300 px)
function Banner() {
  const [ok, setOk] = useState(true)
  return ok
    ? <img className="bannerimg" src={`${import.meta.env.BASE_URL}banner.jpg`} alt="FISHKA" onError={() => setOk(false)} />
    : <div className="bannerfallback">FISHKA</div>
}

const Admin = lazy(() => import('./admin/AdminApp'))

export default function App() {
  const { demo } = useData()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()

  // меню закрывается при переходе, по Esc; пока оно открыто, страница под ним не прокручивается
  useEffect(() => setOpen(false), [pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = '' }
  }, [open])

  return (
    <>
      <header className="hero">
        <Banner />
        <div className="motto">
          <span className="la">{MOTTO}</span>
          <small>({MOTTO_RU})</small>
        </div>
      </header>
      <div className="mobilebar">
        <button type="button" className="burger" aria-label="Меню" aria-expanded={open} onClick={() => setOpen(true)}>
          <Icon name="menu" />
        </button>
        <span className="mobilebrand">FISHKA</span>
      </div>
      {open && (
        <>
          <div className="overlay" onClick={() => setOpen(false)} />
          <nav className="drawer" aria-label="Меню сайта">
            <button type="button" className="drawerclose" aria-label="Закрыть меню" onClick={() => setOpen(false)}>
              <Icon name="close" />
            </button>
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}><Icon name={n.icon} />{n.label}</NavLink>
            ))}
          </nav>
        </>
      )}
      <nav className="topnav" aria-label="Основное меню">
        {NAV.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}><Icon name={n.icon} />{n.label}</NavLink>
        ))}
      </nav>
      {demo && <div className="demo">Демо-данные: Firebase не подключён (см. README)</div>}
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/zachety" element={<Zachety />}>
          <Route index element={<Navigate to="rating" replace />} />
          <Route path=":section" element={<SectionLayout />}>
            <Route index element={<SectionIndex />} />
            <Route path=":tab" element={<TabPage />} />
          </Route>
        </Route>
        <Route path="/stats" element={<Stats />} />
        <Route path="/events" element={<Events />} />
        <Route path="/members" element={<Members />} />
        <Route path="/awards" element={<Awards />} />
        <Route path="/admin/*" element={<Suspense fallback={<main className="page">Загрузка…</main>}><Admin /></Suspense>} />
        {['gallery', 'about', 'contacts'].map((p) => (
          <Route key={p} path={`/${p}`} element={<Soon />} />
        ))}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
