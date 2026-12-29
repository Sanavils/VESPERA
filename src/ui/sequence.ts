import type { Card } from '../data/cards.ts'
import type { Frame } from '../engine/combat.ts'
import type { Battle } from '../engine/state.ts'
import { playSound } from './Audio.tsx'

export type Phase = 'windup' | 'action' | 'impact' | 'return'
export type Shot = {
  frame: Frame
  before: Battle
  card?: Card
  phase: Phase
  duration: number
  style:
    | 'blade'
    | 'fire'
    | 'wind'
    | 'thorn'
    | 'royal'
    | 'ward'
    | 'heal'
    | 'aura'
    | 'status'
    | 'break'
    | 'pass'
  finishing: boolean
  started: number
}
function choreography(f: Frame, c?: Card): Shot['style'] {
  if (f.kind === 'status' || f.kind === 'pass' || f.kind === 'break') return f.kind
  if (f.source === 'roi') return 'royal'
  if (c?.oath || c?.shield) return 'ward'
  if (c?.heal || c?.healRate) return 'heal'
  if (!c?.hit) return 'aura'
  return ({ varek: 'blade', lilith: 'fire', soren: 'wind', elowen: 'thorn' } as const)[f.source]
}
// The engine has already resolved the action. These cues only reveal its snapshots.
export async function present(
  f: Frame,
  before: Battle,
  card: Card | undefined,
  speed: number,
  reduced: boolean,
  show: (shot: Shot) => void,
) {
  const style = choreography(f, card),
    ult = f.kind === 'ultimate',
    finishing = !!f.state.result
  const ms = ult
    ? 2950
    : style === 'pass'
      ? 325
      : style === 'royal'
        ? 1220
        : style === 'status'
          ? 590
          : style === 'break'
            ? 780
            : style === 'blade'
              ? 995
              : 930
  const duration = (reduced ? Math.min(ult ? 720 : 320, ms) : ms + (finishing ? 400 : 0)) / speed
  const started = performance.now()
  const shot = { frame: f, before, card, duration, style, finishing, started }
  if (card || style === 'pass') playSound('card', style === 'pass' ? 0.65 : 1, ult ? 0.8 : 1)
  const wait = (fraction: number) =>
    new Promise<void>((r) => setTimeout(r, Math.max(0, started + duration * fraction - performance.now())))
  show({ ...shot, phase: 'windup' })
  if (!reduced) {
    await wait(ult ? 0.37 : 0.25)
    show({ ...shot, phase: 'action' })
    await wait(0.52)
  }
  show({ ...shot, phase: 'impact' })
  if (style === 'ward' || style === 'heal' || style === 'aura')
    playSound('shield', style === 'ward' ? 1 : 0.58, style === 'heal' ? 1.25 : 1)
  else if (style !== 'pass')
    playSound('hit', style === 'status' ? 0.45 : 1, ult || style === 'royal' ? 0.8 : 1)
  if (f.affected.some((id) => before.actors[id].shield > f.state.actors[id].shield)) playSound('shield', 0.72)
  await wait(0.72)
  show({ ...shot, phase: 'return' })
  await wait(1)
}
