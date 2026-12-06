import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db } from './firebase'
import { demoBadges, demoMembers, demoResults, demoTransfers, demoVaccines } from './demo'
import type { BadgeAward, Member, Result, Transfer, Vaccine } from './types'

type State = {
  members: Member[]; results: Result[]; transfers: Transfer[]; vaccines: Vaccine[]; badges: BadgeAward[]
  loading: boolean; error: string | null; demo: boolean
}
const empty: State = { members: [], results: [], transfers: [], vaccines: [], badges: [], loading: true, error: null, demo: false }
const Ctx = createContext<State>(empty)
export const useData = () => useContext(Ctx)

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ ...empty, demo: !db })

  useEffect(() => {
    if (!db) {
      setState({
        members: demoMembers, results: demoResults, transfers: demoTransfers,
        vaccines: demoVaccines, badges: demoBadges, loading: false, error: null, demo: true,
      })
      return
    }
    const get = (name: string) => getDocs(collection(db!, name))
    Promise.all([get('members'), get('monthlyResults'), get('virusTransfers'), get('virusVaccines'), get('badgeAwards')])
      .then(([m, r, t, v, b]) =>
        setState({
          members: m.docs.map((d) => ({ active: true, ...(d.data() as Partial<Member>), id: d.id }) as Member),
          results: r.docs.map((d) => d.data() as Result),
          transfers: t.docs.map((d) => d.data() as Transfer),
          vaccines: v.docs.map((d) => d.data() as Vaccine),
          badges: b.docs.map((d) => d.data() as BadgeAward),
          loading: false, error: null, demo: false,
        }),
      )
      .catch((e) => setState((s) => ({ ...s, loading: false, error: String(e.message ?? e) })))
  }, [])

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>
}
