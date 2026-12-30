import { useEffect, useRef, useState } from 'react'

// Une partie ouverte dans deux onglets ne doit jamais remplacer une copie plus récente.
export function useSaveGuard(key: string, validate: (raw: string) => unknown, enabled = true) {
  const [initial] = useState(() => {
    try {
      const raw = enabled ? localStorage.getItem(key) : null
      return {
        raw,
        warning: raw !== null && !validate(raw) ? 'Sauvegarde illisible, conservée intacte.' : '',
      }
    } catch {
      return { raw: null, warning: 'Stockage indisponible.' }
    }
  })
  const raw = useRef(initial.raw)
  const [warning, warn] = useState(initial.warning)
  function unchanged() {
    if (!enabled || initial.warning) return false
    try {
      if (localStorage.getItem(key) === raw.current) return true
      warn('Partie modifiée dans un autre onglet. Recharge la page.')
    } catch {
      warn('Stockage indisponible.')
    }
    return false
  }
  useEffect(() => {
    if (!enabled) return
    const onStorage = (e: StorageEvent) => {
      if (e.key === key || e.key === null) unchanged()
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key, enabled])
  function write(value: unknown) {
    if (!unchanged()) return
    try {
      const next = JSON.stringify(value)
      localStorage.setItem(key, next)
      raw.current = next
    } catch {
      warn('Sauvegarde impossible.')
    }
  }
  return { write, unchanged, warning }
}
