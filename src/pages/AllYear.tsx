import { Fragment, useState } from 'react'
import { useData } from '../data'
import { Status } from '../ui'
import { Ring, cascade } from '../motion'
import type { CSSProperties } from 'react'

const MONTH_NAMES = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь']
const DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] // февраль с 29: бонусная дата

const dmy = (iso: string) => iso.slice(8, 10) + '.' + iso.slice(5, 7) + '.' + iso.slice(0, 4)

function Calendar({ dates, bonus }: { dates: string[]; bonus: boolean }) {
  const closed = new Set(dates)
  return (
    <div className="cal">
      {MONTH_NAMES.map((name, mi) => {
        // месяц закрыт полностью, если закрыты все его обычные дни (29 февраля бонусная дата и на это не влияет)
        const regular = mi === 1 ? 28 : DAYS[mi]
        const done = Array.from({ length: regular }, (_, di) => closed.has(`${String(mi + 1).padStart(2, '0')}-${String(di + 1).padStart(2, '0')}`)).every(Boolean)
        return (
        <div key={name} className="calm" style={{ ['--m' as string]: mi } as CSSProperties}>
          <b className={done ? 'done' : undefined}>{name}</b>
          <div className="calg">
            {Array.from({ length: DAYS[mi] }, (_, di) => {
              const d = di + 1
              const isBonus = mi === 1 && d === 29
              const key = `${String(mi + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
              const on = isBonus ? bonus : closed.has(key)
              return <span key={d} className={`cd${on ? ' on' : ''}${isBonus ? ' bonus' : ''}`} style={{ ['--d' as string]: di } as CSSProperties} title={isBonus ? 'Бонусная дата' : undefined}>{d}</span>
            })}
          </div>
        </div>
        )
      })}
    </div>
  )
}

export function AllYearTable() {
  const { members, allYear } = useData()
  const [open, setOpen] = useState<string | null>(null)
  const rows = members
    .filter((m) => m.active)
    .map((m) => ({ m, p: allYear.find((a) => a.memberId === m.id) }))
    .sort((a, b) => (b.p?.count ?? 0) - (a.p?.count ?? 0) || a.m.name.localeCompare(b.m.name, 'ru'))
  return (
    <Status>
      <p className="note">Нажмите на имя, чтобы увидеть календарь. Закрытые даты зачёркнуты. Таблица обновляется раз в неделю.</p>
      <div className="scroll">
        <table>
          <thead><tr><th>#</th><th className="l">Участник</th><th>Закрыто</th><th>Осталось</th><th className="l">Статус</th></tr></thead>
          <tbody>
            {rows.map(({ m, p }, i) => (
              <Fragment key={m.id}>
                <tr className="casc" style={cascade(i)}>
                  <td>{i + 1}</td>
                  <td className="l">
                    <button type="button" className="linkbtn" aria-expanded={open === m.id} onClick={() => setOpen(open === m.id ? null : m.id)}>{m.name}</button>
                  </td>
                  <td className="pts"><span className="ringcell"><Ring value={p?.count ?? 0} total={365} />{p?.count ?? 0} <small>из 365</small></span></td>
                  <td>{p?.remaining ?? 365}</td>
                  <td className="l">{p?.completedAt ? `Завершил ${dmy(p.completedAt)}` : ''}</td>
                </tr>
                {open === m.id && (
                  <tr><td colSpan={5}><Calendar dates={p?.dates ?? []} bonus={!!p?.bonus} /></td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </Status>
  )
}
