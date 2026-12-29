import { useCallback, useRef, useState } from 'react'
import {
  collectionKey,
  confirmStarter,
  exchangeShardsForSeal,
  grantSeals,
  hasLegacyProgress,
  initialCollection,
  parseCollection,
  pullStandard,
  rollStarter,
  savePreset,
  setFormation,
  type CollectionState,
} from './rules.ts'
import type { Slots } from '../data/units.ts'

function loadCollection() {
  try {
    const raw = localStorage.getItem(collectionKey)
    if (raw === null) {
      const fresh = initialCollection(hasLegacyProgress(localStorage))
      return { state: fresh, raw: null as string | null, warning: '' }
    }
    try {
      return { state: parseCollection(raw), raw, warning: '' }
    } catch {
      const fallback = initialCollection(hasLegacyProgress(localStorage))
      return {
        state: fallback,
        raw,
        warning: 'Collection illisible, conservée intacte.',
      }
    }
  } catch {
    return {
      state: initialCollection(false),
      raw: null as string | null,
      warning: 'Stockage indisponible.',
    }
  }
}

export function readCollectionState(): CollectionState {
  return loadCollection().state
}

export function claimExpeditionSeals(rewardKey: string, amount: number): boolean {
  try {
    const raw = localStorage.getItem(collectionKey)
    const current = raw ? parseCollection(raw) : initialCollection(hasLegacyProgress(localStorage))
    const next = grantSeals(current, rewardKey, amount)
    if (next === current) return false
    localStorage.setItem(collectionKey, JSON.stringify(next))
    return true
  } catch {
    return false
  }
}

const profileRand = () => crypto.getRandomValues(new Uint32Array(1))[0] / 4294967296

export function useCollection() {
  const [snap, setSnap] = useState(loadCollection)
  const ref = useRef(snap)
  const pendingAction = useRef(false)

  const commit = useCallback((transform: (s: CollectionState) => CollectionState) => {
    if (pendingAction.current) return ref.current.state
    pendingAction.current = true
    try {
      const { state, raw, warning } = ref.current
      const next = transform(state)
      if (next === state) return state
      let nextRaw = raw
      let nextWarning = warning
      if (!warning) {
        try {
          const currentDisk = localStorage.getItem(collectionKey)
          if (currentDisk !== raw) {
            nextWarning = 'Collection modifiée dans un autre onglet. Recharge la page.'
          } else {
            const json = JSON.stringify(next)
            localStorage.setItem(collectionKey, json)
            nextRaw = json
            nextWarning = ''
          }
        } catch {
          nextWarning = 'Écriture impossible.'
        }
      }
      ref.current = { state: next, raw: nextRaw, warning: nextWarning }
      setSnap(ref.current)
      return next
    } finally {
      pendingAction.current = false
    }
  }, [])

  return {
    c: snap.state,
    warning: snap.warning,
    reload: () => {
      const fresh = loadCollection()
      ref.current = fresh
      setSnap(fresh)
    },
    starter: () => commit((s) => rollStarter(s, profileRand)),
    confirm: () => commit((s) => confirmStarter(s)),
    pull: (n: 1 | 10) => commit((s) => pullStandard(s, n, profileRand)),
    exchange: () => commit((s) => exchangeShardsForSeal(s)),
    setSlots: (slots: Slots) => commit((s) => setFormation(s, slots)),
    savePreset: (index: 0 | 1 | 2, slots: Slots, name?: string) =>
      commit((s) => savePreset(s, index, slots, name)),
    claimSeals: (rewardKey: string, amount: number) =>
      commit((s) => grantSeals(s, rewardKey, amount)),
  }
}

export type CollectionStore = ReturnType<typeof useCollection>
