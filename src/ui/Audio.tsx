import { useEffect, useState } from 'react'
import { art } from '../data/art.ts'

type Channels = { master: number; music: number; effects: number; mute: boolean }
export type Sound = 'card' | 'hit' | 'shield'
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
const samples = new Map<Sound, AudioBuffer>()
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
    music = new Audio(art.audio.music)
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
        if (src)
          void fetch(src)
            .then((r) => r.arrayBuffer())
            .then((raw) => ctx.decodeAudioData(raw))
            .then((data) => samples.set(type, data))
            .catch(() => console.warn('Son indisponible', type))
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
// Bruitages de secours pour le prototype sans le pack. Aucune piste musicale synthétique.
function transient(ctx: AudioContext, out: GainNode, type: Sound, volume: number, pitch: number) {
  const seconds = { card: 0.12, hit: 0.31, shield: 0.64 }[type]
  const sample = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate)
  const data = sample.getChannelData(0)
  let low = 0,
    previous = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / ctx.sampleRate,
      noise = Math.random() * 2 - 1
    low += 0.12 * (noise - low)
    const wave =
      type === 'shield'
        ? (0.12 * Math.sin(5281 * t) + 0.06 * Math.sin(8610 * t) + 0.16 * low) * Math.exp(-8 * t)
        : type === 'hit'
          ? (0.81 * low + 0.59 * Math.sin(500 * t + 10 * (1 - Math.exp(-77 * t)))) * Math.exp(-16 * t) +
            0.46 * noise * Math.exp(-62 * t)
          : (low - previous) * Math.sin((Math.PI * t) / seconds) ** 2 + 0.13 * noise * Math.exp(-90 * t)
    previous = low
    data[i] = wave * Math.min(1, t * 1200, (seconds - t) * 200) * volume
  }
  const node = ctx.createBufferSource()
  node.buffer = sample
  node.playbackRate.value = pitch
  node.connect(out)
  node.start()
}
export function playSound(type: Sound, volume = 1, pitch = 1) {
  const buffer = samples.get(type)
  if (levels.mute || !context || !effects || document.hidden) return
  if (!buffer) return transient(context, effects, type, volume, pitch)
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
