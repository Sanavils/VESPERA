import { useCallback, useEffect, useRef, useState } from 'react'
import { audioDefaults } from '../ui/Audio.tsx'
import { change, fresh, oathKey, parseOath, type Action, type Oath } from './oath.ts'
function load() {
  const p = fresh({ ...audioDefaults(), reduce: matchMedia('(prefers-reduced-motion: reduce)').matches })
  try {
    const raw = localStorage.getItem(oathKey)
    if (raw === null) return { p, raw, warning: '' }
    try {
      return { p: parseOath(raw), raw, warning: '' }
    } catch {
      return { p, raw, warning: 'Sauvegarde illisible, conservée intacte.' }
    }
  } catch {
    return { p, raw: null, warning: 'Stockage indisponible.' }
  }
}
export function useOath() {
  const [snapshot, set] = useState(load)
  const current = useRef(snapshot)
  useEffect(() => {
    const changed = (e: StorageEvent) => {
      if ((e.key === oathKey || e.key === null) && e.newValue !== current.current.raw) {
        current.current = {
          ...current.current,
          warning: 'Sauvegarde modifiée ailleurs. Recharge pour la retrouver.',
        }
        set(current.current)
      }
    }
    window.addEventListener('storage', changed)
    return () => window.removeEventListener('storage', changed)
  }, [])
  const save = useCallback((p: Oath, confirm = false) => {
    let { raw, warning } = current.current
    if (!warning || confirm) {
      try {
        if (!confirm && localStorage.getItem(oathKey) !== raw)
          warning = 'Sauvegarde modifiée ailleurs. Recharge pour la retrouver.'
        else {
          const json = JSON.stringify(p)
          localStorage.setItem(oathKey, json)
          raw = json
          warning = ''
        }
      } catch {
        warning = 'Écriture impossible.'
      }
    }
    current.current = { p, raw, warning }
    set(current.current)
  }, [])
  const act = useCallback(
    (a: Action) => {
      const p = current.current.p
      const next = change(p, a)
      if (p !== next) save(next)
    },
    [save],
  )
  return { p: snapshot.p, warning: snapshot.warning, act, replace: (p: Oath) => save(p, true) }
}
export type Save = ReturnType<typeof useOath>
