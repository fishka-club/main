import { useState, type ReactNode } from 'react'
import { useData } from './data'

export function useYear(years: number[]) {
  const [picked, setPicked] = useState<number | null>(null)
  const year = picked ?? years[0] ?? new Date().getFullYear()
  const select = (
    <label className="period">
      Период:
      <select value={year} onChange={(e) => setPicked(Number(e.target.value))}>
        {(years.length ? years : [year]).map((y) => <option key={y} value={y}>Январь – Декабрь {y}</option>)}
      </select>
    </label>
  )
  return { year, select }
}

export function Status({ children }: { children?: ReactNode }) {
  const { loading, error } = useData()
  if (loading) return <p>Загрузка…</p>
  if (error) return <p className="err">Не удалось загрузить данные: {error}</p>
  return <>{children}</>
}
