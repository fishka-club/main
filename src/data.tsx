import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { collection, doc, getDoc, getDocs } from 'firebase/firestore'
import { db } from './firebase'
import { demoAllYear, demoBadges, demoMembers, demoRaces, demoResults, demoVirus } from './demo'
import type { AllYear, BadgeAward, Member, RaceResult, Result, VirusPublic } from './types'

type State = {
  members: Member[]; results: Result[]; badges: BadgeAward[]; races: RaceResult[]; allYear: AllYear[]; virus: VirusPublic | null
  loading: boolean; error: string | null; demo: boolean
}
const empty: State = { members: [], results: [], badges: [], races: [], allYear: [], virus: null, loading: true, error: null, demo: false }
const Ctx = createContext<State>(empty)
export const useData = () => useContext(Ctx)

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({ ...empty, demo: !db })

  useEffect(() => {
    if (!db) {
      setState({
        members: demoMembers, results: demoResults, badges: demoBadges, races: demoRaces,
        allYear: demoAllYear, virus: demoVirus, loading: false, error: null, demo: true,
      })
      return
    }
    const get = (name: string) => getDocs(collection(db!, name))
    Promise.all([get('members'), get('monthlyResults'), get('badgeAwards'), get('raceResults'), get('allYear'), getDoc(doc(db!, 'virusPublic', 'table'))])
      .then(([m, r, b, rc, ay, v]) =>
        setState({
          members: m.docs.map((d) => ({ active: true, ...(d.data() as Partial<Member>), id: d.id }) as Member),
          results: r.docs.map((d) => d.data() as Result),
          badges: b.docs.map((d) => d.data() as BadgeAward),
          races: rc.docs.map((d) => d.data() as RaceResult),
          allYear: ay.docs.map((d) => d.data() as AllYear),
          virus: v.exists() ? (v.data() as VirusPublic) : null,
          loading: false, error: null, demo: false,
        }),
      )
      .catch((e) => setState((s) => ({ ...s, loading: false, error: String(e.message ?? e) })))
  }, [])

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>
}
