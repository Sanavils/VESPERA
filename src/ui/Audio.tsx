import { useEffect, useState } from 'react'
import { art, plus, supplemental } from '../data/art.ts'

type Channels = { master: number; music: number; effects: number; mute: boolean }
type Track = 'archives' | 'sylve' | 'marais' | 'bastion'
export type Sound = 'card' | 'hit' | 'shield' | Exclude<keyof typeof plus.sounds, Track>
let track: Track = 'archives'
const trackSrc = () => (track === 'bastion' ? art.audio.music : supplemental(plus.sounds[track]))
export function useMusic(name: Track) {
  useEffect(() => {
    if (track === name) return
    track = name
    if (music) {
      music.pause()
      music.src = trackSrc()
      update()
      resume()
    }
  }, [name])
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
  const volume = levels.mute ? 0 : levels.master / 100
  if (music) music.volume = (volume * levels.music) / 100
  if (effects && context)
    effects.gain.setTargetAtTime((volume * levels.effects) / 100, context.currentTime, 0.012)
}
function resume() {
  if (document.hidden || levels.mute) return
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
export async function playSound(type: Sound, volume = 1, pitch = 1) {
  if (context && !samples.has(type) && type !== 'card' && type !== 'hit' && type !== 'shield') {
    const ctx = context
    samples.set(
      type,
      fetch(supplemental(plus.sounds[type]))
        .then((r) => r.arrayBuffer())
        .then((raw) => ctx.decodeAudioData(raw))
        .catch(() => undefined),
    )
  }
  const buffer = await samples.get(type)
  if (levels.mute || !context || !effects || document.hidden) return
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
