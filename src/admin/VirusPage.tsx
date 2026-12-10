import { useMemo, useState } from 'react'
import {
  EMPEROR, calcVirus, checkTransfer, deleteTransfer, deleteVaccine, saveTransfer, saveVaccine, saveVirusSettings, todayLocal,
  virusTitles, type VirusState,
} from '../contest'
import { db } from '../firebase'
import { useStore } from './store'
import { byName, dm, dmy, newId } from './util'

export default function VirusPage() {
  const { members, transfers, vaccines, settings } = useStore()
  const nm = (id: string) => (id === EMPEROR ? 'Император' : members.find((m) => m.id === id)?.name ?? '?')
  const state: VirusState = useMemo(() => ({ transfers, vaccines, excluded: settings.excluded, end: settings.end }), [transfers, vaccines, settings])
  const res = useMemo(() => calcVirus(state, members, { today: todayLocal() }), [state, members])
  const players = members.filter((m) => m.active && !settings.excluded.includes(m.id)).sort(byName)

  const [t, setT] = useState({ date: todayLocal(), to: '', note: '', other: false })
  const [v, setV] = useState({ memberId: '', date: todayLocal(), days: '' })
  const [err, setErr] = useState('')
  const [verr, setVerr] = useState('')
  const targets = players.filter((m) => m.id !== res.current)

  async function addTransfer() {
    const to = t.to || targets[0]?.id
    if (!to || !t.date) return setErr('Укажите дату и кому передан значок')
    const e = checkTransfer(state, { date: t.date, to, otherRide: t.other })
    if (e) return setErr(e)
    setErr('')
    await saveTransfer(db!, {
      id: newId(), date: t.date, from: res.current, to, seq: Math.max(-1, ...transfers.map((x) => x.seq ?? 0)) + 1,
      ...(t.note.trim() ? { note: t.note.trim() } : {}), ...(t.other ? { otherRide: true } : {}),
    })
    setT((x) => ({ ...x, note: '', other: false }))
  }
  async function addVaccine() {
    const memberId = v.memberId || players[0]?.id
    if (!memberId || !v.date || !(+v.days >= 1)) return setVerr('Укажите участника, дату и число дней')
    setVerr('')
    await saveVaccine(db!, { id: newId(), memberId, date: v.date, days: Math.round(+v.days) })
    setV((x) => ({ ...x, days: '' }))
  }
  const toggleExcluded = (id: string) => saveVirusSettings(db!, {
    excluded: settings.excluded.includes(id) ? settings.excluded.filter((x) => x !== id) : [...settings.excluded, id], end: settings.end,
  })

  const rows = [...res.rows].sort((a, b) => a.days - b.days)
  const titles = virusTitles(res.rows)
  const names = (ids: string[]) => ids.map(nm).join(', ') || '—'
  const last = transfers[transfers.length - 1]

  return (
    <>
      <p className="note">Игра идёт отдельно от очков. Вы император: дни вам не считаются, отсчёт начинается с первой передачи. Журнал виден только здесь, на сайт попадает таблица закрытых периодов (кнопка на вкладке «Публикация»).</p>

      <h2>Участники игры</h2>
      <div>
        {members.filter((m) => m.active).sort(byName).map((m) => (
          <label className="ck" key={m.id}><input type="checkbox" checked={!settings.excluded.includes(m.id)} onChange={() => toggleExcluded(m.id)} /> {m.name}</label>
        ))}
      </div>
      <div className="row">
        <label className="f">Дата финала (пусто: до сегодня)
          <input type="date" value={settings.end ?? ''} onChange={(e) => saveVirusSettings(db!, { excluded: settings.excluded, end: e.target.value || undefined })} />
        </label>
      </div>

      <h2>Передача значка</h2>
      <p><b>{res.started ? `Сейчас болен: ${nm(res.current)} с ${dm(res.since)}` : 'Эпидемия не началась. Первой записью вы передаёте значок первому участнику.'}</b></p>
      {res.errors.map((e) => <div className="hint warn" key={e}>{e}</div>)}
      <div className="fg">
        <label className="f">Дата передачи<input type="date" value={t.date} onChange={(e) => setT({ ...t, date: e.target.value })} /></label>
        <label className="f">От кого (текущий носитель)<div style={{ padding: '8px 0' }}>{nm(res.current)}</div></label>
        <label className="f">Кому
          <select value={t.to || targets[0]?.id || ''} onChange={(e) => setT({ ...t, to: e.target.value })}>
            {targets.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        <label className="f">Заметка<input type="text" value={t.note} onChange={(e) => setT({ ...t, note: e.target.value })} /></label>
      </div>
      <label className="ck"><input type="checkbox" checked={t.other} onChange={(e) => setT({ ...t, other: e.target.checked })} /> Передано другим заездом (если получил и передал в один день)</label>
      <div className="row"><button className="primary" onClick={addTransfer}>Записать передачу</button><span className="err">{err}</span></div>

      <h2>Журнал передач</h2>
      <div className="scroll">
        {transfers.length === 0 ? <p style={{ padding: 12 }}>Передач пока нет.</p> : (
          <table>
            <thead><tr><th>№</th><th>Дата</th><th className="l">От кого</th><th className="l">Кому</th><th className="l">Заметка</th><th></th></tr></thead>
            <tbody>
              {transfers.map((x, i) => (
                <tr key={x.id}>
                  <td>{i + 1}</td><td>{dmy(x.date)}</td><td className="l">{nm(x.from)}</td><td className="l">{nm(x.to)}</td>
                  <td className="l">{x.note}{x.otherRide ? ' (другой заезд)' : ''}</td>
                  <td>{x === last && <button onClick={() => window.confirm('Удалить последнюю передачу?') && deleteTransfer(db!, x.id)}>Удалить последнюю</button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <h2>Вакцина</h2>
      <p className="note">Если участник болен в день выдачи, следующие N дней болезни ему не засчитываются. Если не болел, вакцина ничего не даёт.</p>
      <div className="fg">
        <label className="f">Участник
          <select value={v.memberId || players[0]?.id || ''} onChange={(e) => setV({ ...v, memberId: e.target.value })}>
            {players.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        <label className="f">Дата выдачи<input type="date" value={v.date} onChange={(e) => setV({ ...v, date: e.target.value })} /></label>
        <label className="f">На сколько дней<input type="number" min="1" step="1" value={v.days} onChange={(e) => setV({ ...v, days: e.target.value })} /></label>
      </div>
      <div className="row"><button onClick={addVaccine}>Записать вакцину</button><span className="err">{verr}</span></div>
      {vaccines.length > 0 && (
        <div className="scroll">
          <table>
            <thead><tr><th className="l">Участник</th><th>Дата</th><th>Дней</th><th className="l">Результат</th><th></th></tr></thead>
            <tbody>
              {vaccines.map((x) => {
                const e = res.vaccineEffects[x.id]
                return (
                  <tr key={x.id}>
                    <td className="l">{nm(x.memberId)}</td><td>{dmy(x.date)}</td><td>{x.days}</td>
                    <td className="l">{e ? (e.effective ? `сработала, не засчитано дней: ${e.saved}` : 'не болел в этот день, эффекта нет') : '—'}</td>
                    <td><button onClick={() => deleteVaccine(db!, x.id)}>Удалить</button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      <h2>Дни заражения</h2>
      <div className="scroll">
        <table>
          <thead><tr><th className="l">Участник</th><th>Дней болел</th><th>Спасено вакциной</th><th>Заражений</th><th>Передал</th><th>Разных заразил</th><th>Макс. здоров подряд</th><th>Макс. болел подряд</th></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.memberId}>
                <td className="l">{nm(r.memberId)}</td><td><b>{r.days}</b></td><td>{r.saved}</td><td>{r.infections}</td><td>{r.given}</td>
                <td>{r.distinct}</td><td>{r.longestHealthy}</td><td>{r.longestSick}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Титулы</h2>
      {res.started ? (
        <ul>
          <li>Лидер (меньше всего дней): <b>{names(titles.leader)}</b></li>
          <li>VIRUS MASTER (больше всего передач): <b>{names(titles.master)}</b></li>
          <li>PLAGUE SPREADER (разных заразил): <b>{names(titles.spreader)}</b></li>
          <li>LUCKY RIDER (ни разу не заражён): <b>{names(titles.lucky)}</b></li>
          <li>IMMUNE LEGEND (дольше всех здоров): <b>{names(titles.immune)}</b></li>
          <li>THE CARRIER (дольше всех непрерывно болел): <b>{names(titles.carrier)}</b></li>
        </ul>
      ) : <p className="note">Появятся после первой передачи.</p>}
    </>
  )
}
