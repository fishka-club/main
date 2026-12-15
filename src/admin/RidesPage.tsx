import { useMemo, useState } from 'react'
import {
  addDays, badgeKey, calcContest, counted, deleteRide, dow, elevPoints, kmPoints, mondayOf, saveFreezes, saveRide, todayLocal,
  type Ride, type RideDoc, type RideType,
} from '../contest'
import { db } from '../firebase'
import { pendingFor, useStore } from './store'
import { byName, dm, newId, num } from './util'
import { DISTRICTS, EXPLORER_GOAL, districtName, placeName, placesOf } from '../places'

type F = {
  memberId: string; date: string; time: string; type: RideType; km: string; elev: string
  group: boolean; club: boolean; organizer: boolean; race: boolean; stage: string; finished: boolean; place: string
  dz: boolean; km2: string; elev2: string; places: string[]
}
const blank = (memberId: string, date: string): F => ({
  memberId, date, time: '10:00', type: 'bike', km: '', elev: '', group: false, club: false, organizer: false,
  race: false, stage: '', finished: true, place: '', dz: false, km2: '', elev2: '', places: [],
})
const TYPES: Record<RideType, string> = { bike: 'Велосипед', trainer: 'Тренажёр', ebike: 'Электровелосипед' }
const DN = ['вс', 'пн', 'вт', 'ср', 'чт', 'пт', 'сб']
const STAGES = ['Кицканский лес, 27.03', 'Фрунзе, 17.04', 'Orheiul Vechi, 08.05', 'Дойбаны, 23.05', 'Строенцы XCM, 13.06', 'Нистру, 11.07', 'Горка, 04.09', 'Валя Адынка, 02.10', 'Белая Долина, 06.11']

export default function RidesPage() {
  const { members, rides, badges, dismissed, settings, setNotice } = useStore()
  const active = useMemo(() => members.filter((m) => m.active).sort(byName), [members])
  const [week, setWeek] = useState(mondayOf(todayLocal()))
  const [filter, setFilter] = useState('')
  const [f, setF] = useState<F>(() => blank('', mondayOf(todayLocal())))
  const [editing, setEditing] = useState<string | null>(null)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)
  const set = <K extends keyof F>(k: K, v: F[K]) => setF((x) => ({ ...x, [k]: v }))
  const [district, setDistrict] = useState(DISTRICTS[0].key)
  const [showPlaces, setShowPlaces] = useState(false)

  // населённые пункты: что уже отмечено у участника в этом году в других заездах (id → дата), такие выбрать повторно нельзя
  const curMember = f.memberId || active[0]?.id || ''
  const rideYear = f.date.slice(0, 4)
  const visited = useMemo(() => {
    const m = new Map<string, string>()
    for (const r of rides) {
      if (r.memberId !== curMember || r.id === editing || r.type !== 'bike' || !r.date.startsWith(rideYear)) continue
      for (const p of r.places ?? []) if (!m.has(p) || r.date < (m.get(p) as string)) m.set(p, r.date)
    }
    return m
  }, [rides, curMember, editing, rideYear])
  const chosen = f.places.filter((p) => !visited.has(p))
  const exploreTotal = visited.size + chosen.length
  const togglePlace = (id: string) => set('places', f.places.includes(id) ? f.places.filter((p) => p !== id) : [...f.places, id])

  const km = (+f.km || 0) + (f.dz ? +f.km2 || 0 : 0)
  const elev = (+f.elev || 0) + (f.dz ? +f.elev2 || 0 : 0)
  const sunday = !!f.date && dow(f.date) === 0
  const club = f.club && sunday

  const hint = (() => {
    if (f.type !== 'bike') return { ok: false, text: `Тип «${TYPES[f.type].toLowerCase()}»: только в общую статистику, в очки не идёт.` }
    if (km < 10) return { ok: false, text: 'Короче 10 км: только статистика, в очки не идёт.' }
    const t = [`В очки: км ${num(kmPoints(km))}, высота ${num(elevPoints(elev))} (по заезду; за неделю сумма округляется до 0,1).`]
    if (km >= 20) t.push('Считается как день с поездкой от 20 км.')
    if (club) t.push('Клубный заезд: +20.')
    if (f.group && !club && f.organizer) t.push('Организатор: +50 (ставьте, если в группе было от 5 человек).')
    if (f.race) t.push(`Гонка: +50 за участие${f.finished ? ', +50 за финиш и очки за место' : ''}.`)
    return { ok: true, text: t.join(' ') }
  })()

  const contest = useMemo(() => calcContest(members, rides, { frozen: new Set(settings.frozen) }), [members, rides, settings.frozen])
  const goWeek = (w: string) => { setWeek(w); if (!f.date || mondayOf(f.date) !== w) set('date', w) }

  const weekRides = rides
    .filter((r) => mondayOf(r.date) === week && (!filter || r.memberId === filter))
    .sort((a, b) => (a.date + a.time < b.date + b.time ? -1 : 1))
  const name = (id: string) => members.find((m) => m.id === id)?.name ?? '?'

  async function submit() {
    const mid = f.memberId || active[0]?.id
    if (!mid) return setErr('Сначала добавьте участника на вкладке «Участники»')
    if (!f.date) return setErr('Укажите дату')
    if (!km) return setErr('Введите километры')
    if (f.race && f.finished && !f.place) return setErr('Введите место в категории')
    setErr('')
    const ride: Ride = {
      id: editing ?? newId(), memberId: mid, date: f.date, time: f.time || '00:00',
      km: Math.round(km * 100) / 100, elev, type: f.type, group: f.group, club,
      organizer: f.group && !club && f.organizer, race: f.race,
      ...(f.race ? { stage: f.stage.trim(), finished: f.finished, ...(f.finished ? { place: +f.place } : {}) } : {}),
      ...(f.dz ? { merged: { km: +f.km2 || 0, elev: +f.elev2 || 0 } } : {}),
      ...(f.type === 'bike' && chosen.length ? { places: chosen } : {}),
    }
    // какие значки стали выполненными именно после этой поездки
    const before = new Set(pendingFor(members, rides, badges, dismissed).map(badgeKey))
    const after = pendingFor(members, [...rides.filter((r) => r.id !== ride.id), ride], badges, dismissed)
    const fresh = after.filter((c) => !before.has(badgeKey(c)))
    setBusy(true)
    try {
      await saveRide(db!, ride)
      if (fresh.length) setNotice(fresh)
      setEditing(null)
      setF((x) => ({ ...blank(mid, x.date), time: x.time, type: 'bike' }))
      setWeek(mondayOf(ride.date))
    } catch (e) { setErr('Не удалось сохранить: ' + String((e as Error).message ?? e)) }
    setBusy(false)
  }

  function startEdit(r: RideDoc) {
    setEditing(r.id)
    setF({
      memberId: r.memberId, date: r.date, time: r.time, type: r.type, km: String(Math.round((r.km - (r.merged?.km ?? 0)) * 100) / 100),
      elev: String(r.elev - (r.merged?.elev ?? 0)), group: r.group, club: r.club, organizer: r.organizer, race: r.race,
      stage: r.stage ?? '', finished: r.finished ?? true, place: r.place ? String(r.place) : '',
      dz: !!r.merged, km2: r.merged ? String(r.merged.km) : '', elev2: r.merged ? String(r.merged.elev) : '', places: r.places ?? [],
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  function cancel() { setEditing(null); setF((x) => blank(x.memberId, x.date)); setErr('') }
  async function remove(r: RideDoc) {
    if (!window.confirm(`Удалить поездку ${name(r.memberId)}, ${dm(r.date)}, ${r.km} км?`)) return
    await deleteRide(db!, r.id)
    if (editing === r.id) cancel()
  }
  async function toggleFreeze(mid: string) {
    const key = `${mid}|${week}`
    const keys = settings.frozen.includes(key) ? settings.frozen.filter((k) => k !== key) : [...settings.frozen, key]
    await saveFreezes(db!, keys)
  }

  // статистика недели по участникам: все поездки недели (и тренажёр, и электровелосипед), фильтр участника не влияет
  const weekStats = useMemo(() => {
    const m = new Map<string, { id: string; km: number; longest: number; elev: number }>()
    for (const r of rides) {
      if (mondayOf(r.date) !== week) continue
      const x = m.get(r.memberId) ?? { id: r.memberId, km: 0, longest: 0, elev: 0 }
      x.km += r.km; x.elev += r.elev; x.longest = Math.max(x.longest, r.km)
      m.set(r.memberId, x)
    }
    return [...m.values()].sort((a, b) => b.km - a.km || a.id.localeCompare(b.id))
  }, [rides, week])

  const wr = contest.byWeek[week]
  const total = weekRides.reduce((s, r) => ({ km: s.km + r.km, el: s.el + r.elev, ck: s.ck + (counted(r) ? r.km : 0), ce: s.ce + (counted(r) ? r.elev : 0) }), { km: 0, el: 0, ck: 0, ce: 0 })

  return (
    <>
      <h2>{editing ? 'Редактирование поездки' : 'Новая поездка'}</h2>
      <div className="fg">
        <label className="f">Участник
          <select value={f.memberId || active[0]?.id || ''} onChange={(e) => set('memberId', e.target.value)}>
            {active.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
        <label className="f">Дата<input type="date" value={f.date} onChange={(e) => set('date', e.target.value)} /></label>
        <label className="f">Время старта<input type="time" value={f.time} onChange={(e) => set('time', e.target.value)} /></label>
        <label className="f">Тип
          <select value={f.type} onChange={(e) => set('type', e.target.value as RideType)}>
            {Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </label>
        <label className="f">Км<input type="number" min="0" step="0.1" value={f.km} onChange={(e) => set('km', e.target.value)} /></label>
        <label className="f">Набор, м<input type="number" min="0" step="1" value={f.elev} onChange={(e) => set('elev', e.target.value)} /></label>
      </div>
      <div>
        <label className="ck"><input type="checkbox" checked={f.group} onChange={(e) => set('group', e.target.checked)} /> Групповой</label>
        {sunday && <label className="ck"><input type="checkbox" checked={f.club} onChange={(e) => set('club', e.target.checked)} /> Клубный заезд</label>}
        {f.group && !club && <label className="ck"><input type="checkbox" checked={f.organizer} onChange={(e) => set('organizer', e.target.checked)} /> Организатор</label>}
        <label className="ck"><input type="checkbox" checked={f.race} onChange={(e) => set('race', e.target.checked)} /> Гонка</label>
        <label className="ck"><input type="checkbox" checked={f.dz} onChange={(e) => set('dz', e.target.checked)} /> Дозапись</label>
      </div>
      {f.dz && (
        <div className="fg">
          <label className="f">Вторая запись, км<input type="number" min="0" step="0.1" value={f.km2} onChange={(e) => set('km2', e.target.value)} /></label>
          <label className="f">Вторая запись, набор м<input type="number" min="0" step="1" value={f.elev2} onChange={(e) => set('elev2', e.target.value)} /></label>
          <p className="note" style={{ gridColumn: 'span 2' }}>Км и метры первой записи вводите в полях выше. Обе записи складываются в одну поездку: {num(km)} км, {num(elev)} м.</p>
        </div>
      )}
      {f.race && (
        <div className="fg">
          <label className="f">Этап<input type="text" list="stages" value={f.stage} onChange={(e) => set('stage', e.target.value)} placeholder="Выберите или введите" /></label>
          <datalist id="stages">{STAGES.map((s) => <option key={s} value={s} />)}</datalist>
          <label className="f">Результат
            <select value={f.finished ? '1' : '0'} onChange={(e) => set('finished', e.target.value === '1')}>
              <option value="1">Финишировал</option><option value="0">Не финишировал</option>
            </select>
          </label>
          {f.finished && <label className="f">Место в категории<input type="number" min="1" value={f.place} onChange={(e) => set('place', e.target.value)} /></label>}
        </div>
      )}
      {f.type === 'bike' && (
        <div className="places">
          <button type="button" aria-expanded={showPlaces} onClick={() => setShowPlaces((v) => !v)}>
            Населённые пункты{chosen.length ? `: ${chosen.length}` : ''} {showPlaces ? '▲' : '▼'}
          </button>
          <span className="note"> У участника за {rideYear || 'год'}: {exploreTotal} из {EXPLORER_GOAL}</span>
          {showPlaces && (
            <div className="placebox">
              <label className="f">Район
                <select value={district} onChange={(e) => setDistrict(e.target.value)}>
                  {DISTRICTS.map((d) => <option key={d.key} value={d.key}>{d.name}</option>)}
                </select>
              </label>
              <div className="placegrid">
                {placesOf(district).map((p) => {
                  const seen = visited.get(p.id)
                  return (
                    <label key={p.id} className={`ck place${seen ? ' seen' : ''}`} title={seen ? `Уже отмечено ${dm(seen)}` : undefined}>
                      <input type="checkbox" checked={!!seen || chosen.includes(p.id)} disabled={!!seen} onChange={() => togglePlace(p.id)} />
                      {p.name}{seen ? ` (${dm(seen)})` : ''}
                    </label>
                  )
                })}
              </div>
              <p className="note">Отмечайте населённые пункты, внутри границ которых прошёл трек. Серые уже отмечены у этого участника в {rideYear || 'этом'} году. Заезд для EXPLORER должен начинаться и заканчиваться в одном из городов: Тирасполь, Дубоссары, Григориополь, Бендеры, Каменка, Рыбница.</p>
            </div>
          )}
          {chosen.length > 0 && (
            <div className="chips">
              {chosen.map((id) => (
                <button type="button" key={id} className="chip" onClick={() => togglePlace(id)} title="Убрать">
                  {placeName(id)} ({districtName(id.split(':')[0])}) ×
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      <div className={`hint ${hint.ok ? 'ok' : 'warn'}`}>{hint.text}</div>
      <div className="row">
        <button className="primary" disabled={busy} onClick={submit}>{editing ? 'Сохранить изменения' : 'Добавить поездку'}</button>
        {editing && <button onClick={cancel}>Отменить</button>}
        <span className="err">{err}</span>
      </div>

      <h2>Неделя</h2>
      <div className="row">
        <button aria-label="Предыдущая неделя" onClick={() => goWeek(addDays(week, -7))}>←</button>
        <b>{dm(week)} – {dm(addDays(week, 6))} {addDays(week, 6).slice(0, 4)}</b>
        <button aria-label="Следующая неделя" onClick={() => goWeek(addDays(week, 7))}>→</button>
        <input type="date" value={week} onChange={(e) => e.target.value && goWeek(mondayOf(e.target.value))} aria-label="Перейти к дате" />
        <label className="f" style={{ marginLeft: 12 }}>Участник
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">Все участники</option>
            {[...members].sort(byName).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
          </select>
        </label>
      </div>

      <div className="scroll">
        {weekRides.length === 0 ? <p style={{ padding: 12 }}>Поездок за эту неделю нет.</p> : (
          <table>
            <thead><tr><th>Когда</th><th className="l">Участник</th><th>Км / м</th><th>Тип</th><th className="l">Отметки</th><th>В очки</th><th></th></tr></thead>
            <tbody>
              {weekRides.map((r) => {
                const tags = [
                  r.merged ? `дозапись ${num(r.km - r.merged.km)} + ${num(r.merged.km)} км` : '', r.group ? 'группа' : '', r.club ? 'клубный' : '',
                  r.organizer ? 'организатор' : '', r.places?.length ? `пункты: ${r.places.map(placeName).join(', ')}` : '', r.race ? `гонка ${r.stage ?? ''}${r.finished ? `, место ${r.place}` : ', не финиш'}` : '',
                ].filter(Boolean).join(', ')
                return (
                  <tr key={r.id}>
                    <td>{DN[dow(r.date)]} {dm(r.date)} {r.time}</td><td className="l">{name(r.memberId)}</td><td>{num(r.km)} / {r.elev}</td>
                    <td>{TYPES[r.type].toLowerCase()}</td><td className="l">{tags}</td><td>{counted(r) ? 'да' : 'только статистика'}</td>
                    <td><button onClick={() => startEdit(r)}>Изменить</button> <button onClick={() => remove(r)}>Удалить</button></td>
                  </tr>
                )
              })}
              {filter && (
                <tr>
                  <td><b>Итого</b></td><td>{weekRides.length} поездок</td><td><b>{num(total.km)} / {total.el}</b></td><td></td>
                  <td className="l">в очки: {num(total.ck)} км / {total.ce} м</td><td></td><td></td>
                </tr>
              )}
            </tbody>
          </table>
        )}
      </div>

      <h2>Статистика за неделю по участникам</h2>
      <div className="scroll">
        {weekStats.length === 0 ? <p style={{ padding: 12 }}>Поездок за эту неделю нет.</p> : (
          <table>
            <thead><tr><th className="l">Участник</th><th>Километры</th><th>Самый длинный, км</th><th>Высота, м</th></tr></thead>
            <tbody>
              {weekStats.map((x) => (
                <tr key={x.id}><td className="l">{name(x.id)}</td><td>{num(x.km)}</td><td>{num(x.longest)}</td><td>{num(x.elev)}</td></tr>
              ))}
              <tr>
                <td className="l"><b>Всего</b></td>
                <td><b>{num(weekStats.reduce((s, x) => s + x.km, 0))}</b></td>
                <td><b>{num(Math.max(...weekStats.map((x) => x.longest)))}</b></td>
                <td><b>{num(weekStats.reduce((s, x) => s + x.elev, 0))}</b></td>
              </tr>
            </tbody>
          </table>
        )}
      </div>
      <p className="note">Считаются все поездки недели, включая тренажёр и электровелосипед (общая статистика).</p>

      <h2>Очки за неделю</h2>
      <div className="scroll">
        {!wr ? <p style={{ padding: 12 }}>Нет данных за эту неделю.</p> : (
          <table>
            <thead><tr><th className="l">Участник</th><th>Км → очки</th><th>М → очки</th><th>Дни 20+ км</th><th>Серия</th><th>Клуб</th><th>Орг.</th><th>Номин.</th><th>Гонки</th><th>Итого</th><th>Заморозка</th></tr></thead>
            <tbody>
              {members.filter((m) => m.active || wr[m.id]?.rides).sort(byName).map((m) => {
                const x = wr[m.id]
                return (
                  <tr key={m.id}>
                    <td className="l">{m.name}</td><td>{num(x.km)} → {num(x.kmPoints)}</td><td>{x.elev} → {num(x.elevPoints)}</td>
                    <td>{x.activeDays} → {x.dayPoints}</td><td>{x.series}</td><td>{x.club}</td><td>{x.organizer}</td><td>{x.nominations}</td><td>{x.race}</td>
                    <td><b>{num(x.total)}</b></td>
                    <td><input type="checkbox" checked={settings.frozen.includes(`${m.id}|${week}`)} onChange={() => toggleFreeze(m.id)} aria-label={`Заморозка недели: ${m.name}`} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
      <p className="note">Заморозка (болезнь, до 2 недель, раз в квартал): замороженная неделя не рвёт серию и в неё не засчитывается.</p>
    </>
  )
}
