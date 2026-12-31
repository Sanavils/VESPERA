import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useSaveGuard } from '../profile/guard.ts'
import type { CollectionStore } from '../profile/store.ts'
import type { Hero } from '../data/units.ts'
import { route, type Run } from '../expedition/run.ts'
import { fresh, parse, pick, award, storageKey, type Journal, type Road } from './progression.ts'

export function useEveilStore(profile: CollectionStore, valid: boolean) {
  const enabled = valid && !profile.warning
  const guard = useSaveGuard(
    storageKey,
    (raw) => {
      try {
        return parse(raw, profile.c.owned)
      } catch {
        return false
      }
    },
    enabled,
  )
  const [journal, set] = useState(() => {
    if (!enabled || guard.warning) return
    return guard.initialRaw === null ? fresh() : parse(guard.initialRaw, profile.c.owned)
  })
  const current = useRef(journal)
  const [focus, select] = useState<Hero>()
  const [origin, back] = useState<'taverne' | 'sanctuaire'>('sanctuaire')
  const warning =
    !enabled || !journal || guard.warning
      ? 'Éveil indisponible. ' +
        (guard.warning || 'Vérifie le profil local.') +
        ' Recharge après vérification.'
      : ''
  useEffect(() => {
    if (journal && guard.initialRaw === null && enabled && guard.unchanged()) guard.write(journal)
  }, [])
  function commit(next: Journal) {
    if (warning || !journal || current.current !== journal || !guard.unchanged() || !profile.unchanged())
      return false
    if (next === journal || !guard.write(next)) return false
    current.current = next
    set(next)
    return true
  }
  function pay(last: Run) {
    if (
      !journal ||
      warning ||
      !last.rewardId ||
      last.b?.result !== 'Victoire' ||
      !profile.unchanged() ||
      !guard.unchanged()
    )
      return false
    if (journal.paid.includes(last.rewardId + '-' + last.step)) return true
    if (!last.team.every((h) => profile.c.owned.includes(h))) return false
    return commit(
      award(journal, {
        rewardId: last.rewardId,
        phase: last.phase,
        step: last.step,
        kind: route[last.step],
        victory: true,
        slots: last.team,
      }),
    )
  }
  function choose(h: Hero, road: Road) {
    return !!journal && commit(pick(journal, h, road, profile.c.owned))
  }
  function open(h?: Hero) {
    if (h) select(h)
    back(h ? 'taverne' : 'sanctuaire')
    location.hash = 'chapelle'
  }
  return { journal, focus, select, origin, open, warning, choose, pay, returned: () => back('sanctuaire') }
}
export const EveilContext = createContext<ReturnType<typeof useEveilStore> | null>(null)
export function useEveil() {
  const state = useContext(EveilContext)
  if (!state) throw Error('Éveil non initialisé')
  return state
}
