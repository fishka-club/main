import { useState } from 'react'
import { deleteMember, saveMember, saveVirusSettings, type Member } from '../contest'
import { db } from '../firebase'
import { useStore } from './store'
import { newId } from './util'
import { DEFAULT_RANK, byRank, memberColor, rankOf } from '../ranks'

/** Ключ для сравнения имён: без регистра, ё = е, лишних пробелов и порядка слов («Иванов Иван» = «Иван Иванов»). */
const nameKey = (s: string) => s.toLowerCase().replace(/ё/g, 'е').split(/\s+/).filter(Boolean).sort().join(' ')
const clean = (s: string) => s.trim().replace(/\s+/g, ' ')

export default function MembersPage() {
  const { members, rides, badges, dismissed, transfers, vaccines, settings } = useStore()
  const [name, setName] = useState('')
  const [role, setRole] = useState('')
  const [rank, setRank] = useState('')
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null)

  /** Участник с таким же именем (кроме самого себя) или null. */
  const twin = (n: string, selfId?: string) => members.find((m) => m.id !== selfId && nameKey(m.name) === nameKey(n)) ?? null

  const add = async () => {
    const n = clean(name)
    if (!n) return
    const t = twin(n)
    if (t) return setMsg({ ok: false, text: `Такой участник уже есть: «${t.name}»${t.active ? '' : ' (неактивен, включите его галочкой «Активен»)'}.` })
    await saveMember(db!, { id: newId(), name: n, active: true, role: clean(role) || undefined, rank: rank.trim() === '' ? undefined : +rank })
    setName(''); setRole(''); setRank(''); setMsg({ ok: true, text: `Добавлен: ${n}` })
  }

  const rename = async (m: Member, input: HTMLInputElement) => {
    const n = clean(input.value)
    if (!n || n === m.name) { input.value = m.name; return }
    const t = twin(n, m.id)
    if (t) {
      input.value = m.name
      return setMsg({ ok: false, text: `Нельзя переименовать: участник «${t.name}» уже есть.` })
    }
    await saveMember(db!, { ...m, name: n }); setMsg(null)
  }

  const setRoleOf = async (m: Member, input: HTMLInputElement) => {
    const r = clean(input.value)
    if (r === (m.role ?? '')) return
    await saveMember(db!, { ...m, role: r || undefined })
  }

  const setRankOf = async (m: Member, input: HTMLInputElement) => {
    const v = input.value.trim()
    const r = v === '' || !Number.isFinite(+v) ? undefined : Math.round(+v)
    if (r === m.rank) return
    await saveMember(db!, { ...m, rank: r })
  }

  const remove = async (m: Member) => {
    if (transfers.some((t) => t.from === m.id || t.to === m.id) || vaccines.some((v) => v.memberId === m.id)) {
      return setMsg({ ok: false, text: `«${m.name}» есть в журнале Covidbike (передачи или вакцины). Сначала удалите эти записи на вкладке Covidbike или просто снимите «Активен».` })
    }
    const myRides = rides.filter((r) => r.memberId === m.id)
    const myBadges = badges.filter((b) => b.memberId === m.id)
    const myDismissed = dismissed.filter((b) => b.memberId === m.id)
    const what = myRides.length || myBadges.length
      ? `\n\nВместе с ним будут удалены: поездок ${myRides.length}, выданных значков ${myBadges.length}. Это нельзя отменить. Если участник просто больше не ездит, лучше снять «Активен».`
      : ''
    if (!window.confirm(`Удалить участника «${m.name}»?${what}`)) return
    await deleteMember(db!, m.id, myRides.map((r) => r.id), myBadges.map((b) => b.id), myDismissed)
    if (settings.excluded.includes(m.id)) await saveVirusSettings(db!, { excluded: settings.excluded.filter((x) => x !== m.id), end: settings.end })
    setMsg({ ok: true, text: `Удалён: ${m.name}. Чтобы он пропал с сайта, нажмите «Опубликовать» на вкладке «Публикация».` })
  }

  return (
    <>
      <p className="note">Имя пишите как на сайте: «Фамилия Имя». Фамилия берётся для страниц «Выполнение» и «Награды». Неактивные не попадают в формы ввода, а на странице «Участники» идут в конце списка серым. Должность (например «Президент») показывается на странице «Участники». Ранг (число) участникам не виден: от него зависят порядок и цвет имени в списке (меньше число, выше в списке; пусто = 4, как у обычных участников).</p>
      <div className="row">
        <input type="text" value={name} placeholder="Фамилия Имя" onChange={(e) => { setName(e.target.value); setMsg(null) }} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <input type="text" value={role} placeholder="Должность (не обязательно)" onChange={(e) => setRole(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <input type="number" step="1" min="1" style={{ width: 90 }} value={rank} placeholder={`Ранг (${DEFAULT_RANK})`} onChange={(e) => setRank(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} aria-label="Ранг" />
        <button className="primary" onClick={add}>Добавить участника</button>
      </div>
      {msg && <div className={`hint ${msg.ok ? 'ok' : 'warn'}`} role="status">{msg.text}</div>}
      <div className="scroll">
        <table>
          <thead><tr><th className="l">Имя</th><th className="l">Должность</th><th>Ранг</th><th>Активен</th><th></th></tr></thead>
          <tbody>
            {[...members].sort(byRank).map((m) => (
              <tr key={m.id}>
                <td className="l"><input type="text" defaultValue={m.name} style={{ color: memberColor(m) }} onBlur={(e) => rename(m, e.target)} aria-label={`Имя: ${m.name}`} /></td>
                <td className="l"><input type="text" defaultValue={m.role ?? ''} placeholder="—" onBlur={(e) => setRoleOf(m, e.target)} aria-label={`Должность: ${m.name}`} /></td>
                <td><input type="number" step="1" min="1" style={{ width: 70 }} defaultValue={m.rank ?? ''} placeholder={String(DEFAULT_RANK)} key={`${m.id}-${rankOf(m)}`} onBlur={(e) => setRankOf(m, e.target)} aria-label={`Ранг: ${m.name}`} /></td>
                <td><input type="checkbox" checked={m.active} onChange={(e) => saveMember(db!, { ...m, active: e.target.checked })} aria-label={`Активен: ${m.name}`} /></td>
                <td><button onClick={() => remove(m)}>Удалить</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
