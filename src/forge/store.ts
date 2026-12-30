import { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useSaveGuard } from '../profile/guard.ts'
import type { CollectionStore } from '../profile/store.ts'
import type { Hero } from '../data/units.ts'
import { initialGear, parseGear, reward, storageKey, type Gear, type income } from './forge.ts'

export function useForgeStore(profile: CollectionStore, valid: boolean) {
  const enabled = valid && !profile.warning
  const guard = useSaveGuard(
    storageKey,
    (raw) => {
      try {
        return parseGear(raw, profile.c.owned)
      } catch {
        return false
      }
    },
    enabled,
  )
  const [gear, setGear] = useState(() => {
    if (!enabled || guard.warning) return
    return guard.initialRaw === null ? initialGear() : parseGear(guard.initialRaw, profile.c.owned)
  })
  const [focus, select] = useState<Hero>()
  const latest = useRef(gear)
  const warning =
    !enabled || !gear || guard.warning
      ? 'Forge indisponible. ' +
        (guard.warning || 'Vérifie le profil local.') +
        ' Recharge après vérification.'
      : ''
  useEffect(() => {
    if (gear && guard.initialRaw === null && enabled && guard.unchanged()) guard.write(gear)
  }, [])
  function commit(next: Gear) {
    if (warning || !gear || gear !== latest.current || !profile.unchanged() || !guard.unchanged())
      return false
    if (next === gear || !guard.write(next)) return false
    latest.current = next
    setGear(next)
    return true
  }
  function pay(id: string, step: number, kind: keyof typeof income) {
    if (!gear || warning || !guard.unchanged() || !profile.unchanged()) return false
    // Reprise entre le crédit des braises et l'enregistrement de l'étape suivante.
    if (gear.paid.includes(id + '-' + step)) return true
    return commit(reward(gear, id, step, kind))
  }
  return { gear, warning, commit, pay, focus, select }
}
export const ForgeContext = createContext<ReturnType<typeof useForgeStore> | null>(null)
export function useForge() {
  const value = useContext(ForgeContext)
  if (!value) throw Error('Forge non initialisée')
  return value
}
