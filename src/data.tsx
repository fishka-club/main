import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { collection, getDocs } from 'firebase/firestore'
import { db } from './firebase'
import { demoMembers, demoResults } from './demo'
import type { Member, Result } from './types'

type State = { members: Member[]; results: Result[]; loading: boolean; error: string | null; demo: boolean }
const Ctx = createContext<State>({ members: [], results: [], loading: true, error: null, demo: false })
export const useData = () => useContext(Ctx)

export function DataProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>({
    members: [], results: [], loading: true, error: null, demo: !db,
  })

  useEffect(() => {
    if (!db) {
      setState({ members: demoMembers, results: demoResults, loading: false, error: null, demo: true })
      return
    }
    Promise.all([getDocs(collection(db, 'members')), getDocs(collection(db, 'monthlyResults'))])
      .then(([m, r]) =>
        setState({
          members: m.docs.map((d) => ({ active: true, ...(d.data() as Partial<Member>), id: d.id }) as Member),
          results: r.docs.map((d) => d.data() as Result),
          loading: false, error: null, demo: false,
        }),
      )
      .catch((e) => setState((s) => ({ ...s, loading: false, error: String(e.message ?? e) })))
  }, [])

  return <Ctx.Provider value={state}>{children}</Ctx.Provider>
}
