import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { fmt } from './stats'

// Мелкие помощники для анимаций. Всё лёгкое: без библиотек, только transform/opacity и requestAnimationFrame на ~1 секунду.
export const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

/** Задержка появления строки/колонки в каскаде (первые 12, дальше без задержки). Использование: <tr style={cascade(i)}> */
export const cascade = (i: number): CSSProperties => ({ ['--i' as string]: Math.min(i, 12) }) as CSSProperties

/** Число «набегает» от прежнего значения к новому. При включённом «уменьшить анимацию» просто показывает число. */
export function CountUp({ value }: { value: number }) {
  const [shown, setShown] = useState(reducedMotion() ? value : 0)
  const from = useRef(shown)
  useEffect(() => {
    if (reducedMotion()) { setShown(value); from.current = value; return }
    const start = from.current, t0 = performance.now(), dur = 900
    let raf = 0
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / dur)
      const v = start + (value - start) * (1 - Math.pow(1 - k, 3)) // easeOutCubic
      from.current = v
      setShown(k < 1 ? v : value)
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [value])
  return <>{fmt(Math.round(shown))}</>
}

/** Кольцо прогресса, дорисовывается при появлении. */
export function Ring({ value, total, size = 44 }: { value: number; total: number; size?: number }) {
  const r = (size - 6) / 2
  const c = 2 * Math.PI * r
  const k = Math.max(0, Math.min(1, total ? value / total : 0))
  return (
    <svg className="ring" width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${value} из ${total}`}>
      <circle className="ring-bg" cx={size / 2} cy={size / 2} r={r} />
      <circle className="ring-fg" cx={size / 2} cy={size / 2} r={r} strokeDasharray={c} style={{ ['--c' as string]: c, ['--off' as string]: c * (1 - k) } as CSSProperties} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
    </svg>
  )
}

/** Тонкая полоса «доля от лидера», вырастает при появлении. */
export function Meter({ part }: { part: number }) {
  return <span className="meter" aria-hidden="true"><i style={{ width: `${Math.max(2, Math.min(100, part * 100))}%` }} /></span>
}

const plural = (n: number, one: string, few: string, many: string) => {
  const a = n % 100, b = n % 10
  if (a >= 11 && a <= 14) return many
  if (b === 1) return one
  if (b >= 2 && b <= 4) return few
  return many
}

const isoLocal = (d: Date) => d.toLocaleDateString('sv-SE')
const dayNum = (iso: string) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86_400_000

/** «сегодня», «завтра», «через 5 дней»; для многодневного события в процессе «идёт сейчас». */
export function untilText(date: string, dateEnd?: string): string {
  const today = dayNum(isoLocal(new Date()))
  const d = dayNum(date) - today
  if (dateEnd && d < 0 && dayNum(dateEnd) >= today) return 'идёт сейчас'
  if (d < 0) return ''
  if (d === 0) return 'сегодня'
  if (d === 1) return 'завтра'
  return `через ${d} ${plural(d, 'день', 'дня', 'дней')}`
}
