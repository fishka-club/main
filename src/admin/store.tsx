import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { db } from '../firebase'
import {
  badgeCandidates, pendingBadges, sortTransfers,
  subscribeAllRides, subscribeBadges, subscribeDismissed, subscribeMembers, subscribeSettings, subscribeTransfers, subscribeVaccines,
  RULES, type AwardedBadge, type BadgeCandidate, type DismissedBadge, type Member, type Ride, type RideDoc, type Settings, type Transfer, type Vaccine,
} from '../contest'

/** Выполненные, но ещё не подтверждённые и не отклонённые значки по всем годам, в которых есть поездки. */
export function pendingFor(members: Member[], rides: Ride[], badges: AwardedBadge[], dismissed: DismissedBadge[]): BadgeCandidate[] {
  const years = [...new Set(rides.map((r) => +r.date.slice(0, 4)))].filter((y) => y >= RULES.startYear)
  return pendingBadges(years.flatMap((y) => badgeCandidates(members, rides, y)), badges, dismissed)
}

type Store = {
  members: Member[]; rides: RideDoc[]; badges: AwardedBadge[]; dismissed: DismissedBadge[]
  transfers: Transfer[]; vaccines: Vaccine[]; settings: Settings; ready: boolean
  pending: BadgeCandidate[]; notice: BadgeCandidate[]; setNotice: (c: BadgeCandidate[]) => void
}
const Ctx = createContext<Store | null>(null)
export function useStore(): Store {
  const s = useContext(Ctx)
  if (!s) throw new Error('StoreProvider не найден')
  return s
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [members, setMembers] = useState<Member[]>([])
  const [rides, setRides] = useState<RideDoc[]>([])
  const [badges, setBadges] = useState<AwardedBadge[]>([])
  const [dismissed, setDismissed] = useState<DismissedBadge[]>([])
  const [transfers, setTransfers] = useState<Transfer[]>([])
  const [vaccines, setVaccines] = useState<Vaccine[]>([])
  const [settings, setSettings] = useState<Settings>({ excluded: [], frozen: [] })
  const [loaded, setLoaded] = useState<Record<string, boolean>>({})
  const [notice, setNotice] = useState<BadgeCandidate[]>([])

  useEffect(() => {
    const d = db!
    const mark = (k: string) => setLoaded((l) => (l[k] ? l : { ...l, [k]: true }))
    const off = [
      subscribeMembers(d, (x) => { setMembers(x); mark('m') }),
      subscribeAllRides(d, (x) => { setRides(x); mark('r') }),
      subscribeBadges(d, (x) => { setBadges(x); mark('b') }),
      subscribeDismissed(d, (x) => { setDismissed(x); mark('d') }),
      subscribeTransfers(d, (x) => { setTransfers(sortTransfers(x)); mark('t') }),
      subscribeVaccines(d, (x) => { setVaccines(x); mark('v') }),
      subscribeSettings(d, (x) => { setSettings(x); mark('s') }),
    ]
    return () => off.forEach((f) => f())
  }, [])

  const pending = useMemo(() => pendingFor(members, rides, badges, dismissed), [members, rides, badges, dismissed])
  const ready = Object.keys(loaded).length >= 7
  return (
    <Ctx.Provider value={{ members, rides, badges, dismissed, transfers, vaccines, settings, ready, pending, notice, setNotice }}>
      {children}
    </Ctx.Provider>
  )
}
