import { useMemo, useState } from 'react'
import {
  BADGES, awardBadge, badgeCandidates, badgeKey, badgePoints, dismissBadge, removeBadge, restoreBadge, staleAwards, todayLocal,
  type BadgeCandidate,
} from '../contest'
import { db } from '../firebase'
import { useStore } from './store'
import { byName, dmy, newId, num } from './util'

export default function BadgesPage() {
  const { members, rides, badges, dismissed, pending } = useStore()
  const years = useMemo(() => [...new Set([...rides.map((r) => +r.date.slice(0, 4)), ...badges.map((b) => b.year), 2027])].sort(), [rides, badges])
  const [year, setYear] = useState<number>(() => years[years.length - 1])
  const [pts, setPts] = useState<Record<string, string>>({})
  const [m, setM] = useState({ memberId: '', key: BADGES[0].key, date: todayLocal(), points: '', note: '' })
  const [err, setErr] = useState('')
  const name = (id: string) => members.find((x) => x.id === id)?.name ?? '?'

  const pend = pending.filter((c) => c.year === year)
  const awards = badges.filter((b) => b.year === year).sort((a, b) => (a.date < b.date ? -1 : 1))
  const stale = new Set(staleAwards(awards, badgeCandidates(members, rides, year)).map((a) => a.id))
  const dis = dismissed.filter((b) => b.year === year)
  const ptsOf = (c: BadgeCandidate) => pts[badgeKey(c)] ?? String(badgePoints(c.key))

  const confirm = (c: BadgeCandidate) => awardBadge(db!, { ...c, id: newId(), points: +ptsOf(c) || 0 })

  async function manual() {
    const memberId = m.memberId || members.find((x) => x.active)?.id
    if (!memberId || !m.date) return setErr('Укажите участника, значок и дату')
    const y = +m.date.slice(0, 4)
    if (badges.some((b) => b.memberId === memberId && b.key === m.key && b.year === y)) return setErr(`Этот значок у участника уже выдан за ${y} год`)
    setErr('')
    await awardBadge(db!, { id: newId(), memberId, key: m.key, year: y, date: m.date, points: +m.points || 0, note: m.note.trim() || undefined, manual: true })
    setM((x) => ({ ...x, points: '', note: '' }))
  }

  return (
    <>
      <p className="note">Программа сама находит, кто выполнил значок по поездкам (велосипед любой длины, без тренажёра и электровелосипеда). Вы подтверждаете. Очки по умолчанию как в регламенте: базовый 15, средний 30, сложный 45, элита 75; их можно изменить или обнулить.</p>
      <div className="row"><label className="f">Год
        <select value={year} onChange={(e) => setYear(+e.target.value)}>{years.map((y) => <option key={y}>{y}</option>)}</select>
      </label></div>

      <h2>Ожидают подтверждения</h2>
      <div className="scroll">
        {pend.length === 0 ? <p style={{ padding: 12 }}>Нет значков, ожидающих подтверждения.</p> : (
          <table>
            <thead><tr><th className="l">Участник</th><th>Значок</th><th>Выполнен</th><th>Очки</th><th></th></tr></thead>
            <tbody>
              {pend.map((c) => (
                <tr key={badgeKey(c)}>
                  <td className="l">{name(c.memberId)}</td><td><b>{c.key}</b></td><td>{dmy(c.date)}</td>
                  <td><input type="number" step="0.1" style={{ width: 80 }} value={ptsOf(c)} onChange={(e) => setPts((p) => ({ ...p, [badgeKey(c)]: e.target.value }))} /></td>
                  <td><button className="primary" onClick={() => confirm(c)}>Подтвердить</button> <button onClick={() => dismissBadge(db!, c)}>Отклонить</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {dis.length > 0 && (
        <p className="note">Отклонено: {dis.map((b) => (
          <span key={badgeKey(b)}>{name(b.memberId)} — {b.key} <button onClick={() => restoreBadge(db!, b)}>вернуть</button> </span>
        ))}</p>
      )}

      <h2>Выдать вручную</h2>
      <div className="fg">
        <label className="f">Участник
          <select value={m.memberId || members.find((x) => x.active)?.id || ''} onChange={(e) => setM({ ...m, memberId: e.target.value })}>
            {members.filter((x) => x.active).sort(byName).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
          </select>
        </label>
        <label className="f">Значок<select value={m.key} onChange={(e) => setM({ ...m, key: e.target.value })}>{BADGES.map((b) => <option key={b.key}>{b.key}</option>)}</select></label>
        <label className="f">Дата<input type="date" value={m.date} onChange={(e) => setM({ ...m, date: e.target.value })} /></label>
        <label className="f">Очки<input type="number" step="0.1" value={m.points} placeholder={String(badgePoints(m.key))} onChange={(e) => setM({ ...m, points: e.target.value })} /></label>
        <label className="f">Заметка<input type="text" value={m.note} onChange={(e) => setM({ ...m, note: e.target.value })} /></label>
      </div>
      <div className="row"><button onClick={manual}>Выдать значок</button><span className="err">{err}</span></div>
      <p className="note">Для EXPLORER и спорных случаев. Если очки не ввести, начисляется 0.</p>

      <h2>Выданные значки</h2>
      <div className="scroll">
        {awards.length === 0 ? <p style={{ padding: 12 }}>Пока никто не получил значков.</p> : (
          <table>
            <thead><tr><th className="l">Участник</th><th>Значок</th><th>Дата</th><th>Очки</th><th className="l">Заметка</th><th></th></tr></thead>
            <tbody>
              {awards.map((b) => (
                <tr key={b.id}>
                  <td className="l">{name(b.memberId)}</td>
                  <td><b>{b.key}</b>{stale.has(b.id) && <span className="hint warn" style={{ marginLeft: 6 }}>условие по поездкам больше не выполняется</span>}</td>
                  <td>{dmy(b.date)}</td>
                  <td><input type="number" step="0.1" style={{ width: 80 }} defaultValue={b.points} onBlur={(e) => +e.target.value !== b.points && awardBadge(db!, { ...b, points: +e.target.value || 0 })} /></td>
                  <td className="l">{b.note}</td>
                  <td><button onClick={() => window.confirm('Забрать значок?') && removeBadge(db!, b.id)}>Забрать</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h2>Список значков и кто выполнил</h2>
      <div className="scroll">
        <table>
          <thead><tr><th className="l">Значок</th><th className="l">Условие</th><th>Очки</th><th className="l">Выполнили</th></tr></thead>
          <tbody>
            {BADGES.map((b) => (
              <tr key={b.key}>
                <td className="l"><b>{b.key}</b></td><td className="l">{b.condition}</td><td>{num(badgePoints(b.key))}</td>
                <td className="l">{awards.filter((a) => a.key === b.key).map((a) => name(a.memberId)).join(', ') || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
