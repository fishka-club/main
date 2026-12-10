import { useMemo, useState } from 'react'
import {
  buildMonthlyResults, calcContest, convertPrototype, importAll, publicVirusTable, publishResults, round1,
  type PrototypeExport,
} from '../contest'
import { db } from '../firebase'
import { useStore } from './store'
import { num } from './util'

export default function PublishPage() {
  const { members, rides, badges, transfers, vaccines, settings } = useStore()
  const years = useMemo(() => [...new Set(rides.map((r) => +r.date.slice(0, 4)))].sort(), [rides])
  const [year, setYear] = useState<number>(() => years[years.length - 1] ?? new Date().getFullYear())
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [text, setText] = useState('')

  const virus = { transfers, vaccines, excluded: settings.excluded, end: settings.end }
  const monthly = useMemo(
    () => buildMonthlyResults(members, rides, badges, calcContest(members, rides, { frozen: new Set(settings.frozen) })),
    [members, rides, badges, settings.frozen],
  )
  const table = members.map((m) => {
    const rs = monthly.filter((r) => r.memberId === m.id && r.year === year)
    const sum = (k: 'km' | 'elevation' | 'contestKm' | 'points') => rs.reduce((s, r) => s + r[k], 0)
    return { m, km: sum('km'), ckm: sum('contestKm'), pts: round1(sum('points')) }
  }).filter((r) => r.km || r.pts).sort((a, b) => b.pts - a.pts)
  const hidden = Object.keys(publicVirusTable(virus, members)).length

  async function publish() {
    setBusy(true); setMsg('')
    try {
      const r = await publishResults(db!, { members, rides, badges, virus, frozen: settings.frozen })
      setMsg(`Опубликовано: ${r.monthly} месячных итогов, всего записей ${r.ops}. Сайт покажет новые данные после обновления страницы.`)
    } catch (e) { setMsg('Ошибка публикации: ' + String((e as Error).message ?? e)) }
    setBusy(false)
  }
  async function doImport() {
    try {
      const data = convertPrototype(JSON.parse(text) as PrototypeExport)
      if (!window.confirm(`Загрузить: участников ${data.members.length}, поездок ${data.rides.length}, значков ${data.badges.length}, передач ${data.virus.transfers.length}? Существующие записи с теми же id будут перезаписаны.`)) return
      setBusy(true)
      const n = await importAll(db!, data)
      setMsg(`Загружено документов: ${n}`); setText('')
    } catch (e) { setMsg('Не удалось загрузить: ' + String((e as Error).message ?? e)) }
    setBusy(false)
  }

  return (
    <>
      <p className="note">Публикация пересчитывает итоги из всех поездок и обновляет сайт: рейтинг и «По месяцам», общую статистику, награды, All year ride и таблицу Covidbike. Делайте её после внесения недели (понедельник, 20:00).</p>
      <div className="row"><label className="f">Проверить итоги за год
        <select value={year} onChange={(e) => setYear(+e.target.value)}>{(years.length ? years : [year]).map((y) => <option key={y}>{y}</option>)}</select>
      </label></div>
      <div className="scroll">
        <table>
          <thead><tr><th className="l">Участник</th><th>Км (вся статистика)</th><th>Км (зачётные)</th><th>Очки с значками</th></tr></thead>
          <tbody>
            {table.map((r) => <tr key={r.m.id}><td className="l">{r.m.name}</td><td>{num(r.km)}</td><td>{num(r.ckm)}</td><td><b>{num(r.pts)}</b></td></tr>)}
            {table.length === 0 && <tr><td className="l" colSpan={4}>Нет данных</td></tr>}
          </tbody>
        </table>
      </div>
      <div className="row">
        <button className="primary" disabled={busy} onClick={publish}>Опубликовать итоги на сайт</button>
        <span className="note">В таблицу Covidbike на сайте попадут {hidden} участников с закрытыми периодами. Текущий носитель не публикуется.</span>
      </div>
      {msg && <div className="hint ok">{msg}</div>}

      <h2>Загрузка данных из пробной админки</h2>
      <p className="note">Вставьте текст из блока «Данные» пробной версии. Поездки, значки и журнал Covidbike попадут в Firestore.</p>
      <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="{&quot;members&quot;: [...], &quot;rides&quot;: [...]}" />
      <div className="row"><button disabled={busy || !text.trim()} onClick={doImport}>Загрузить</button></div>
      <p className="note">Участников после загрузки проверьте на вкладке «Участники»: в пробной версии имена могли быть в формате «Имя Фамилия».</p>
    </>
  )
}
