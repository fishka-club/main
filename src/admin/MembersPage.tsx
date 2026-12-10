import { useState } from 'react'
import { saveMember } from '../contest'
import { db } from '../firebase'
import { useStore } from './store'
import { byName, newId } from './util'

export default function MembersPage() {
  const { members } = useStore()
  const [name, setName] = useState('')
  const add = async () => {
    const n = name.trim()
    if (!n) return
    await saveMember(db!, { id: newId(), name: n, active: true })
    setName('')
  }
  return (
    <>
      <p className="note">Имя пишите как на сайте: «Фамилия Имя». Фамилия берётся для страниц «Выполнение» и «Награды». Неактивные не показываются на сайте и в формах.</p>
      <div className="row">
        <input type="text" value={name} placeholder="Фамилия Имя" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="primary" onClick={add}>Добавить участника</button>
      </div>
      <div className="scroll">
        <table>
          <thead><tr><th className="l">Имя</th><th>Активен</th></tr></thead>
          <tbody>
            {[...members].sort(byName).map((m) => (
              <tr key={m.id}>
                <td className="l"><input type="text" defaultValue={m.name} onBlur={(e) => e.target.value.trim() && e.target.value.trim() !== m.name && saveMember(db!, { ...m, name: e.target.value.trim() })} /></td>
                <td><input type="checkbox" checked={m.active} onChange={(e) => saveMember(db!, { ...m, active: e.target.checked })} aria-label={`Активен: ${m.name}`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}
