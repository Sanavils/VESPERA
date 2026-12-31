import type { Hero } from '../data/units.ts'
import { useEffect, useState, useLayoutEffect } from 'react'
import { art, bc, bcAsset, plus, supplemental, asset, hub } from '../data/art.ts'

type Channels = { master: number; music: number; effects: number; mute: boolean }
type Track = 'aurore' | 'place' | 'archives' | 'sylve' | 'marais' | 'bastion' | 'cour' | 'invocation'
export type BcSound =
  | 'selection'
  | 'placer'
  | 'ouverture'
  | 'rare'
  | 'epique'
  | 'legendaire'
  | 'mythique'
  | 'doublon'
export type Sound =
  | `eveil-${'eveil' | 'rang' | 'page'}`
  | `ult-${Hero}`
  | 'etoile'
  | 'enclume'
  | 'seuil'
  | 'card'
  | 'hit'
  | 'shield'
  | BcSound
  | Exclude<keyof typeof plus.sounds, Track>
let track: Track = 'archives'
type LocalMix = { music: number; fx: number; mute: boolean }
let local: LocalMix | undefined
const mix = () =>
  local ? { master: levels.master, music: local.music, effects: local.fx, mute: local.mute } : levels
const bcSoundKeys = new Set<string>([
  'selection',
  'placer',
  'ouverture',
  'rare',
  'epique',
  'legendaire',
  'mythique',
  'doublon',
])
const trackSrc = () =>
  track === 'bastion'
    ? art.audio.music
    : track === 'cour' || track === 'invocation'
      ? bcAsset(bc.audio[track].file)
      : track === 'aurore' || track === 'place'
        ? asset(hub.audio[track].file)
        : supplemental(plus.sounds[track])
export function useMusic(name: Track | undefined, settings?: LocalMix) {
  useLayoutEffect(() => {
    if (!name) return
    local = settings
    if (track !== name) {
      track = name
      if (music) {
        music.pause()
        music.src = trackSrc()
      }
    }
    update()
    if (mix().mute) music?.pause()
    else resume()
  }, [name, settings?.music, settings?.fx, settings?.mute])
}
export function audioDefaults() {
  return { music: levels.music, fx: levels.effects, mute: levels.mute }
}
const key = 'vespera:audio:1'
const defaults: Channels = { master: 65, music: 42, effects: 80, mute: false }
function readLevels(): Channels {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    if (
      saved &&
      typeof saved.mute === 'boolean' &&
      [saved.master, saved.music, saved.effects].every((n) => Number.isFinite(n) && n >= 0 && n <= 100)
    )
      return saved
  } catch {
    /* Stockage facultatif */
  }
  return defaults
}
let levels = readLevels()
let music: HTMLAudioElement | undefined
let context: AudioContext | undefined
let effects: GainNode | undefined
const samples = new Map<Sound, Promise<AudioBuffer | undefined>>()
function update() {
  const levels = mix()
  const volume = levels.mute ? 0 : levels.master / 100
  if (music) music.volume = (volume * levels.music) / 100
  if (effects && context)
    effects.gain.setTargetAtTime((volume * levels.effects) / 100, context.currentTime, 0.012)
}
function resume() {
  if (document.hidden || mix().mute) return
  if (music?.paused) void music.play().catch(() => {})
  if (context?.state === 'suspended') void context.resume().catch(() => {})
}
// Only unlock Web Audio after the first actual input. Music streams separately.
function unlock() {
  if (!music && art.audio.music) {
    music = new Audio(trackSrc())
    music.loop = true
  }
  if (!context && window.AudioContext) {
    try {
      const ctx = new AudioContext()
      context = ctx
      effects = ctx.createGain()
      effects.connect(ctx.destination)
      for (const type of ['card', 'hit', 'shield'] as const) {
        const src = art.audio[type]
        samples.set(
          type,
          fetch(src)
            .then((r) => r.arrayBuffer())
            .then((raw) => ctx.decodeAudioData(raw))
            .catch(() => {
              console.warn('Son indisponible', type)
              return undefined
            }),
        )
      }
    } catch {
      /* Le jeu reste utilisable sans périphérique sonore. */
    }
  }
  update()
  resume()
}
export function useGameSound() {
  useEffect(() => {
    function visibility() {
      if (document.hidden) {
        music?.pause()
        void context?.suspend().catch(() => {})
      } else resume()
    }
    window.addEventListener('pointerdown', unlock, true)
    window.addEventListener('keydown', unlock, true)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('pointerdown', unlock, true)
      window.removeEventListener('keydown', unlock, true)
      document.removeEventListener('visibilitychange', visibility)
      music?.pause()
    }
  }, [])
}
let lastCard = -Infinity
export function prepareSound(type: Sound) {
  if (context && !samples.has(type) && type !== 'card' && type !== 'hit' && type !== 'shield') {
    const ctx = context
    samples.set(
      type,
      fetch(
        type.startsWith('eveil-')
          ? asset('vespera-eveil/' + type.slice(6) + '.mp3')
          : type.startsWith('ult-')
            ? asset('vespera-fix/audio/' + type.slice(4) + '.mp3')
            : type === 'etoile' || type === 'enclume' || type === 'seuil'
              ? asset(hub.audio[type].file)
              : bcSoundKeys.has(type)
                ? bcAsset(bc.audio[type as BcSound].file)
                : supplemental(plus.sounds[type as Exclude<keyof typeof plus.sounds, Track>]),
      )
        .then((r) => r.arrayBuffer())
        .then((raw) => ctx.decodeAudioData(raw))
        .catch(() => undefined),
    )
  }
}
export async function playSound(type: Sound, volume = 1, pitch = 1) {
  if (mix().mute || document.hidden) return
  prepareSound(type)
  const scope = track
  const buffer = await samples.get(type)
  // Le son de victoire accompagne le retour sur la carte.
  if (scope !== track && type !== 'eveil-rang' && type !== 'eveil-eveil') return
  if (mix().mute || !context || !effects || document.hidden) return
  if (!buffer) return
  if (type === 'card') {
    const now = performance.now()
    if (now - lastCard < 132) return
    lastCard = now
  }
  const source = context.createBufferSource(),
    gain = context.createGain()
  source.buffer = buffer
  source.playbackRate.value = pitch
  gain.gain.value = volume
  source.connect(gain).connect(effects)
  source.start()
}
export function Mixer() {
  const [values, set] = useState(levels)
  function change(patch: Partial<Channels>) {
    levels = { ...levels, ...patch }
    set(levels)
    try {
      localStorage.setItem(key, JSON.stringify(levels))
    } catch {
      /* facultatif */
    }
    update()
    if (levels.mute) music?.pause()
    else resume()
  }
  return (
    <fieldset className="mixer">
      <legend>Son</legend>
      {(
        [
          ['master', 'Volume général'],
          ['music', 'Musique'],
          ['effects', 'Effets sonores'],
        ] as const
      ).map(([field, label]) => (
        <label key={field}>
          {label}
          <input
            type="range"
            min="0"
            max="100"
            aria-label={label}
            value={values[field]}
            onChange={(e) => change({ [field]: Number(e.target.value) })}
            onPointerUp={() => {
              if (field !== 'music') playSound('card')
            }}
          />
          <output>{values[field]} %</output>
        </label>
      ))}
      <label className="mute">
        <input type="checkbox" checked={values.mute} onChange={() => change({ mute: !values.mute })} />
        Muet
      </label>
    </fieldset>
  )
}
