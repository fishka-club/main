import { useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { db } from '../firebase'
import { auth } from './auth'
import { StoreProvider, useStore } from './store'
import { awardBadge, badgePoints, badgeKey } from '../contest'
import { dm, newId } from './util'
import { setAdminFlag } from '../adminFlag'
import RidesPage from './RidesPage'
import BadgesPage from './BadgesPage'
import VirusPage from './VirusPage'
import MembersPage from './MembersPage'
import PublishPage from './PublishPage'

export default function AdminApp() {
  if (!db || !auth) {
    return <main className="page"><h1 className="title">Админка</h1><p>Firebase не подключён (см. README), админка недоступна.</p></main>
  }
  return <Gate />
}

function Gate() {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [admin, setAdmin] = useState<boolean | null>(null)
  const [email, setEmail] = useState('')
  const [pass, setPass] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => onAuthStateChanged(auth!, async (u) => {
    setUser(u); setAdmin(null); setAdminFlag(!!u)
    if (u) {
      try { setAdmin((await getDoc(doc(db!, 'admins', u.uid))).exists()) } catch { setAdmin(false) }
    }
  }), [])

  const login = async (e: React.FormEvent) => {
    e.preventDefault(); setErr('')
    try { await signInWithEmailAndPassword(auth!, email, pass) } catch { setErr('Неверная почта или пароль') }
  }

  if (user === undefined) return <main className="page">Загрузка…</main>
  if (!user) {
    return (
      <main className="page adm">
        <h1 className="title">Вход</h1>
        <form onSubmit={login}>
          <div className="fg" style={{ maxWidth: 320 }}>
            <label className="f">Почта<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" /></label>
            <label className="f">Пароль<input type="password" value={pass} onChange={(e) => setPass(e.target.value)} autoComplete="current-password" /></label>
          </div>
          <button className="primary" type="submit">Войти</button> <span className="err">{err}</span>
        </form>
      </main>
    )
  }
  if (admin === null) return <main className="page">Проверка доступа…</main>
  if (!admin) {
    return (
      <main className="page adm">
        <h1 className="title">Нет доступа</h1>
        <p>Для этого пользователя нет документа admins/{user.uid} в Firestore. Создайте его в консоли Firebase.</p>
        <button onClick={() => signOut(auth!)}>Выйти</button>
      </main>
    )
  }
  return <StoreProvider><Shell email={user.email ?? ''} /></StoreProvider>
}

const TABS = [
  ['rides', 'Поездки'], ['badges', 'Значки'], ['virus', 'Covidbike'], ['members', 'Участники'], ['publish', 'Публикация'],
] as const

function Shell({ email }: { email: string }) {
  const { ready } = useStore()
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('rides')
  return (
    <main className="content adm">
      <h1 className="title">Админка</h1>
      <div className="row"><span className="note">{email}</span><button onClick={() => signOut(auth!)}>Выйти</button></div>
      <div className="tabs">
        {TABS.map(([k, label]) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{label}</button>)}
      </div>
      <Banner />
      {!ready ? <p>Загрузка данных…</p> : (
        <div key={tab} className="fade">
          {tab === 'rides' && <RidesPage />}
          {tab === 'badges' && <BadgesPage />}
          {tab === 'virus' && <VirusPage />}
          {tab === 'members' && <MembersPage />}
          {tab === 'publish' && <PublishPage />}
        </div>
      )}
    </main>
  )
}

/** Уведомление: человек выполнил значок, нужно подтвердить. Показывает только то, что всё ещё выполнено и не подтверждено. */
function Banner() {
  const { notice, setNotice, pending, members } = useStore()
  const keys = new Set(pending.map(badgeKey))
  const list = notice.filter((c) => keys.has(badgeKey(c)))
  if (!list.length) return null
  const name = (id: string) => members.find((m) => m.id === id)?.name ?? '?'
  return (
    <div className="nt" role="status">
      <b>Выполнены значки, нужно подтвердить:</b>
      {list.map((c) => (
        <div key={badgeKey(c)}>
          {name(c.memberId)}: <b>{c.key}</b> ({dm(c.date)}) {' '}
          <button onClick={() => awardBadge(db!, { ...c, id: newId(), points: badgePoints(c.key) })}>Подтвердить (+{badgePoints(c.key)})</button>
        </div>
      ))}
      <div><button onClick={() => setNotice([])}>Позже (останутся во вкладке «Значки»)</button></div>
    </div>
  )
}
