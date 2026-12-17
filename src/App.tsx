import { Suspense, lazy, useEffect, useState } from 'react'
import { Link, NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Home, Members, Soon } from './pages/Basic'
import { Awards } from './pages/Awards'
import { Events } from './pages/Events'
import { Stats } from './pages/Stats'
import { SectionIndex, SectionLayout, TabPage, Zachety } from './pages/Zachety'
import { useData } from './data'
import { Icon, type IconName } from './icons'
import { CLUB_TITLE, MOTTO } from './content'
import { app } from './firebase'
import { ADMIN_FLAG_EVENT, readAdminFlag, setAdminFlag } from './adminFlag'

const NAV: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'Главная', icon: 'home', end: true },
  { to: '/zachety', label: 'События', icon: 'trophy' },
  { to: '/stats', label: 'Статистика клуба', icon: 'chart' },
  { to: '/events', label: 'Мероприятия', icon: 'calendar' },
  { to: '/gallery', label: 'Галерея', icon: 'image' },
  { to: '/members', label: 'Участники', icon: 'group' },
  { to: '/awards', label: 'Награды', icon: 'star' },
  { to: '/about', label: 'О клубе', icon: 'info' },
  { to: '/contacts', label: 'Контакты', icon: 'mail' },
]

// Баннер: картинка public/banner.webp (запасной вариант banner.jpg, рекомендуется 3200 × 482 px), поверх неё слева логотип
// public/club_fishka.png на всю высоту баннера, правее внизу название клуба (красный), под ним девиз (белый).
// Цвета и размеры: src/styles.css, блок «Баннер».
const BANNERS = ['banner.webp', 'banner.jpg']
function Banner() {
  const [bg, setBg] = useState(0) // индекс в BANNERS; когда файлы кончились, показывается тёмная заглушка
  const [logo, setLogo] = useState(true)
  const base = import.meta.env.BASE_URL
  return (
    <>
      {bg < BANNERS.length
        ? <img className="bannerimg" src={`${base}${BANNERS[bg]}`} alt="" fetchPriority="high" onError={() => setBg(bg + 1)} />
        : <div className="bannerfallback" />}
      <div className="heroover">
        {logo && <img className="herologo" src={`${base}club_fishka.png`} alt="Велоклуб Фишка" onError={() => setLogo(false)} />}
        <div className="herotext">
          <span className="motto2">{CLUB_TITLE}</span>
          <span className="motto1">{MOTTO}</span>
        </div>
      </div>
    </>
  )
}

// Вкладка «Админка» появляется в конце меню, когда в этом браузере выполнен вход.
// firebase/auth подгружается только если флаг входа стоит, обычные посетители его не скачивают.
function useAdminTab(): boolean {
  const [flag, setFlag] = useState(readAdminFlag)
  const [signedIn, setSignedIn] = useState(false)
  useEffect(() => {
    const f = () => setFlag(readAdminFlag())
    window.addEventListener(ADMIN_FLAG_EVENT, f)
    return () => window.removeEventListener(ADMIN_FLAG_EVENT, f)
  }, [])
  useEffect(() => {
    if (!flag || !app) { setSignedIn(false); return }
    let dead = false
    let off = () => {}
    Promise.all([import('firebase/auth'), import('./admin/auth')]).then(([fa, a]) => {
      if (dead || !a.auth) return
      off = fa.onAuthStateChanged(a.auth, (u) => { setSignedIn(!!u); if (!u) setAdminFlag(false) })
    })
    return () => { dead = true; off() }
  }, [flag])
  return signedIn
}

const Admin = lazy(() => import('./admin/AdminApp'))

export default function App() {
  const { demo } = useData()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const isAdmin = useAdminTab()
  const nav = isAdmin ? [...NAV, { to: '/admin', label: 'Админка', icon: 'lock' as IconName }] : NAV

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
            {nav.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}><Icon name={n.icon} />{n.label}</NavLink>
            ))}
          </nav>
        </>
      )}
      <nav className="topnav" aria-label="Основное меню">
        {nav.map((n) => (
          <NavLink key={n.to} to={n.to} end={n.end}><Icon name={n.icon} />{n.label}</NavLink>
        ))}
      </nav>
      {demo && <div className="demo">Демо-данные: Firebase не подключён (см. README)</div>}
      {/* key по первому сегменту пути: при переходе между разделами страница плавно появляется */}
      <div key={pathname.split('/')[1] ?? ''} className="fade">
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
      </div>
      {!isAdmin && (
        <footer className="foot"><Link to="/admin">Вход для администраторов</Link></footer>
      )}
    </>
  )
}
