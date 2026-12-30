import { useCallback, useEffect, useRef, useState } from 'react'
import {
  collectionKey,
  confirmStarter,
  exchangeShardsForSeal,
  grantSeals,
  hasLegacyProgress,
  initialCollection,
  parseCollection,
  pullStandard,
  profileGifts,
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

  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if ((event.key === collectionKey || event.key === null) && event.newValue !== ref.current.raw) {
        ref.current = {
          ...ref.current,
          warning: 'Collection modifiée dans un autre onglet. Recharge la page.',
        }
        setSnap(ref.current)
      }
    }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [])

  const commit = useCallback((transform: (s: CollectionState) => CollectionState) => {
    if (pendingAction.current) return ref.current.state
    pendingAction.current = true
    try {
      const { state, raw, warning } = ref.current
      if (warning) return state
      const next = transform(state)
      if (next === state) return state
      try {
        if (localStorage.getItem(collectionKey) !== raw) {
          ref.current = { state, raw, warning: 'Collection modifiée dans un autre onglet. Recharge la page.' }
        } else {
          const json = JSON.stringify(next)
          localStorage.setItem(collectionKey, json)
          ref.current = { state: next, raw: json, warning: '' }
        }
      } catch {
        ref.current = { state, raw, warning: 'Écriture impossible.' }
      }
      setSnap(ref.current)
      return ref.current.state
    } finally {
      pendingAction.current = false
    }
  }, [])

  return {
    c: snap.state,
    unchanged() {
      try {
        if (!ref.current.warning && ref.current.raw === localStorage.getItem(collectionKey)) return true
      } catch { /* Stockage inaccessible */ }
      ref.current = { ...ref.current, warning: 'Collection indisponible ou modifiée. Recharge la page.' }
      setSnap(ref.current)
      return false
    },
    warning: snap.warning,
    collectGifts: (hasMemory: boolean) => commit((s) => profileGifts(s, hasMemory)),
    reload: () => {
      const fresh = loadCollection()
      ref.current = fresh
      setSnap(fresh)
    },
    starter: () => commit((s) => rollStarter(s, profileRand)),
    confirm: () => commit((s) => profileGifts(confirmStarter(s), false)),
    pull: (n: 1 | 10) => commit((s) => pullStandard(s, n, profileRand)),
    exchange: () => commit((s) => exchangeShardsForSeal(s)),
    setSlots: (slots: Slots) => commit((s) => setFormation(s, slots)),
    savePreset: (index: 0 | 1 | 2, slots: Slots, name?: string) =>
      commit((s) => savePreset(s, index, slots, name)),
    claimSeals: (rewardKey: string, amount: number) =>
      commit((s) => grantSeals(s, rewardKey, amount)).claimed.includes(rewardKey),
  }
}

export type CollectionStore = ReturnType<typeof useCollection>
