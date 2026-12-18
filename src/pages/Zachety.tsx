import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import { useData } from '../data'
import { Icon } from '../icons'
import { firstTab, sections, type Block } from '../content'
import { MONTHS, fmt, points, ratingYears, standings } from '../stats'
import { AllYearTable } from './AllYear'
import { Status, useYear } from '../ui'
import { Meter, cascade } from '../motion'
import { badgeGroups, badgeImageUrl, badgeIntro, badgeList, secretBadgeNames, secretGroupTitle } from '../badges'

export function Zachety() {
  const { pathname } = useLocation()
  // на очень узких экранах подменю может прокручиваться: показываем активный пункт
  useEffect(() => {
    document.querySelector('.side a.active')?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [pathname])
  return (
    <div className="layout">
      <aside className="side">
        <h2>События</h2>
        {sections.map((s) => (
          <NavLink key={s.key} to={`/zachety/${s.key}`}><Icon name={s.icon} />{s.title}</NavLink>
        ))}
      </aside>
      <div className="content"><Outlet /></div>
    </div>
  )
}

export function SectionLayout() {
  const { section } = useParams()
  const s = sections.find((x) => x.key === section)
  if (!s) return <Navigate to="/zachety/rating" replace />
  return (
    <>
      <h1 className="title">{s.title}</h1>
      <p className="sub">{s.subtitle}</p>
      <div className="tabs">
        {s.tabs.map((t) => <NavLink key={t.key} to={`/zachety/${s.key}/${t.key}`}>{t.label}</NavLink>)}
      </div>
      <Outlet />
    </>
  )
}

const VIEWS: Record<string, Record<string, () => ReactNode>> = {
  rating: { table: RatingTable, months: Months, years: Years, regulation: () => <Text k="rating" f="regulation" /> },
  covidbike: { table: CovidTable, regulation: () => <Text k="covidbike" f="regulation" /> },
  badges: { info: BadgesInfo, done: BadgesDone, regulation: () => <Text k="badges" f="regulation" /> },
  allyear: { table: AllYearTable, regulation: () => <Text k="allyear" f="regulation" /> },
}

export function SectionIndex() {
  const { section = '' } = useParams()
  return <Navigate to={firstTab(section)} replace />
}

export function TabPage() {
  const { section = '', tab = '' } = useParams()
  const View = VIEWS[section]?.[tab]
  if (!View) return <Navigate to={`/zachety/${section}/${firstTab(section)}`} replace />
  return <div key={`${section}/${tab}`} className="fade"><View /></div>
}

function Text({ k, f }: { k: string; f: 'regulation' | 'info' }) {
  const blocks: Block[] = sections.find((s) => s.key === k)![f]
  return (
    <div className="text">
      {blocks.map((b, i) => {
        if (typeof b === 'string') return <p key={i}>{b}</p>
        if (Array.isArray(b)) return <ul key={i}>{b.map((x) => <li key={x}>{x}</li>)}</ul>
        if ('ol' in b) return <ol key={i}>{b.ol.map((x) => <li key={x}>{x}</li>)}</ol>
        if ('table' in b) {
          return (
            <div key={i} className="scroll tbl">
              <table>
                <thead><tr>{b.table.head.map((h, j) => <th key={j} className="l">{h}</th>)}</tr></thead>
                <tbody>{b.table.rows.map((row, j) => <tr key={j}>{row.map((c, k) => <td key={k} className="l">{c}</td>)}</tr>)}</tbody>
              </table>
            </div>
          )
        }
        return <h3 key={i} className="h3">{b.h}</h3>
      })}
    </div>
  )
}

const MEDAL = ['🥇', '🥈', '🥉']

function RatingTable() {
  const { members, results } = useData()
  const { year, select } = useYear(ratingYears(results))
  const rows = standings(members, results, year)
  return (
    <>
      <div className="bar">{select}</div>
      <Status>
        {rows.length === 0 ? <p>За этот период результатов пока нет.</p> : (
          <div className="scroll">
            <table>
              <thead><tr><th>#</th><th></th><th className="l">Участник</th><th>Пробег, км</th><th>Набор, м</th><th>Очки</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={r.member.id} className={`casc${i < 3 ? ` top top${i + 1}` : ''}`} style={cascade(i)}>
                    <td>{i + 1}</td><td>{MEDAL[i] ?? ''}</td><td className="l">{r.member.name}</td>
                    <td>{fmt(r.km)}</td><td>{fmt(r.elevation)}</td><td className="pts">{fmt(r.points)}<Meter part={r.points / (rows[0]?.points || 1)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Status>
    </>
  )
}

function Months() {
  const { members, results } = useData()
  const { year, select } = useYear(ratingYears(results))
  const rows = standings(members, results, year)
  const cell = (id: string, m: number) => {
    const rs = results.filter((r) => r.memberId === id && r.year === year && r.month === m)
    return rs.length ? fmt(rs.reduce((s, r) => s + points(r), 0)) : '—'
  }
  return (
    <>
      <div className="bar">{select}<span className="note">Очки по месяцам</span></div>
      <Status>
        <div className="scroll">
          <table className="matrix">
            <thead><tr><th className="l">Участник</th>{MONTHS.map((m) => <th key={m}>{m}</th>)}<th>Всего</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.member.id}>
                  <td className="l">{r.member.name}</td>
                  {MONTHS.map((_, i) => <td key={i}>{cell(r.member.id, i + 1)}</td>)}
                  <td className="pts">{fmt(r.points)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Status>
    </>
  )
}

function Years() {
  const { members, results } = useData()
  const thisYear = new Date().getFullYear()
  const years = ratingYears(results).filter((y) => y < thisYear)
  return (
    <Status>
      {years.length === 0 ? <p>Итоги появятся после завершения первого сезона.</p> : years.map((y) => (
        <section key={y} className="podium">
          <h3>{y}</h3>
          <ol>
            {standings(members, results, y).slice(0, 3).map((r, i) => (
              <li key={r.member.id}><span>{MEDAL[i]}</span> {r.member.name}<b>{fmt(r.points)}</b></li>
            ))}
          </ol>
        </section>
      ))}
    </Status>
  )
}

function CovidTable() {
  const { members, virus } = useData()
  const rows = members
    .filter((m) => virus?.rows[m.id])
    .map((m) => ({ m, ...virus!.rows[m.id] }))
    .sort((a, b) => a.days - b.days || a.m.name.localeCompare(b.m.name, 'ru'))
  const when = virus?.publishedAt ? new Date(virus.publishedAt).toLocaleDateString('ru-RU') : null
  return (
    <Status>
      <p className="note">
        В таблице только закрытые периоды болезни: дни тех, кто уже передал значок. Кто болен сейчас, не раскрывается, пока значок не передан дальше.
        {when && ` Обновлено ${when}.`}
      </p>
      {rows.length === 0 ? <p>Пока никто не передал значок дальше.</p> : (
        <div className="scroll">
          <table>
            <thead><tr><th>#</th><th className="l">Участник</th><th>Дней болел</th><th>Заразил</th><th>Вакцин</th></tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={r.m.id}>
                  <td>{i + 1}</td><td className="l">{r.m.name}</td>
                  <td className="pts">{r.days}</td><td>{r.given}</td><td>{r.vaccines}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Status>
  )
}

function BadgeImg({ name }: { name: string }) {
  const [ok, setOk] = useState(true)
  return (
    // серый квадрат-заглушка только пока нет картинки значка
    <div className={ok ? 'bimg' : 'bimg ph'}>
      {ok ? <img src={badgeImageUrl(name)} alt={name} loading="lazy" onError={() => setOk(false)} /> : <Icon name="shield" />}
    </div>
  )
}

function BadgesInfo() {
  const { badges, loading } = useData()
  // сколько участников клуба уже получили значок (пока данные грузятся, ничего не приглушаем)
  const got = (name: string) => new Set(badges.filter((a) => a.badge === name).map((a) => a.memberId)).size
  return (
    <>
      <p className="text intro">{badgeIntro}</p>
      {badgeGroups.map((g) => (
        <section key={g.title}>
          <h3 className="h3">{g.title}</h3>
          <ul className="badges">
            {g.badges.map((b) => {
              const n = got(b.name)
              return (
                <li key={b.name}>
                  <BadgeImg name={b.name} />
                  <div>
                    <h3>{b.name}</h3>
                    <span className={`cat${b.category === 'Элита' ? ' elite' : b.category === 'Сложный' ? ' hard' : ''}`}>{b.category}</span>
                    <p>{b.text}</p>
                    {n > 0 && <p className="got">Получили в клубе: {n}</p>}
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <section>
        <h3 className="h3">{secretGroupTitle}</h3>
        <ul className="badges">
          {secretBadgeNames.map((n) => (
            <li key={n} className={`secret${!loading && got(n) ? ' earned' : ''}`}>
              <BadgeImg name={n} />
              <div><h3>{n}</h3><p>Условия скрыты.</p></div>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

const surname = (full: string) => full.trim().split(/\s+/)[0]

function BadgesDone() {
  const { members, badges, loading } = useData()
  const names = [...badgeList.map((b) => b.name), ...new Set(badges.map((a) => a.badge).filter((n) => !badgeList.some((b) => b.name === n)))]
  const who = (badge: string) => [...new Set(
    badges.filter((a) => a.badge === badge)
      .map((a) => members.find((m) => m.id === a.memberId)?.name).filter(Boolean).map((n) => surname(n!)),
  )].sort((a, b) => a.localeCompare(b, 'ru'))
  return (
    <Status>
      {names.length === 0 ? <p>Значки пока не добавлены.</p> : (
        <div className="scroll">
          <table>
            <thead><tr><th className="l">Значок</th><th className="l">Выполнили</th><th>Всего</th></tr></thead>
            <tbody>
              {names.map((n) => {
                const w = who(n)
                return (
                  <tr key={n} className={!loading && !w.length ? 'unearned' : undefined}>
                    <td className="l"><span className="bname"><BadgeImg name={n} />{n}</span></td>
                    <td className="l">{w.length ? w.map((x) => <span key={x} className="chip">{x}</span>) : '—'}</td>
                    <td className="pts">{w.length}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </Status>
  )
}
