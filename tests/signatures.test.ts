import test from 'node:test'
import assert from 'node:assert/strict'
import { initial, intent, setWave, type Battle } from '../src/engine/state.ts'
import { preview, resolve } from '../src/engine/combat.ts'
import { heroes, type Hero, type Slots } from '../src/data/units.ts'
import { cards } from '../src/data/cards.ts'
import { createRun, decide, encounter, restore } from '../src/expedition/run.ts'
import { fresh, snapshot, progress, receipt, award } from '../src/ascension/progression.ts'
import { initialGear, equip, temper } from '../src/forge/forge.ts'

function fight(h: Hero, rest: Hero[], xp = 400) {
  const slots = [h, rest[0], null, rest[1], rest[2], null] as Slots
  const run = createRun(33, slots)
  const mission = encounter(run, 9)
  mission.ascension = snapshot({ ...fresh(), xp: { [h]: xp } }, slots)
  const b = initial(33, mission)
  b.active = h
  b.energy = 5
  b.hand = [h + 'A1', h + 'A2']
  return b
}
function activate(b: Battle, h: Hero) {
  b.actors[h].gauge = 9999
  const next = resolve(b, null).state
  assert.equal(next.active, h)
  return next
}
test('Incandescence et Serment brisé utilisent la signature du porteur dans la prévision', () => {
  const b = fight('lilith', ['varek', 'soren', 'elowen'])
  b.hand.push('lilithC1')
  const p = preview(b, cards.lilithC1, 'roi').state
  assert.equal(p.actors.lilith.ult - b.actors.lilith.ult, 33)
  assert.equal(resolve(b, { cardId: 'lilithC1', target: 'roi' }).state.actors.lilith.ult, p.actors.lilith.ult)
  for (const xp of [399, 400]) {
    const v = fight('varek', ['lilith', 'soren', 'elowen'], xp)
    v.actors.varek.revenge = 4
    const p = preview(v, cards.varekD1, 'roi')
    assert.equal(
      p.counter,
      Math.round((heroes.varek.atk * (xp === 400 ? 2.05 : 1.8) * 1000) / (1000 + v.actors.roi.def)),
    )
    assert.equal(p.state.actors.varek.revenge, 0)
  }
})
test('Sève et Dîme vermeille respectent leurs seuils et consomment une seule charge', () => {
  const b = fight('elowen', ['varek', 'soren', 'lilith'])
  b.actors.varek.hp = 200
  const first = preview(b, cards.elowenB1, 'varek').state
  assert.equal(first.actors.varek.hp, 548)
  assert.equal(preview(first, cards.elowenB1, 'varek').state.actors.varek.hp, 788)
  const c = fight('carmilla', ['kael', 'soren', 'abel'])
  c.actors.kael.hp = 500
  c.actors.roi.bleed = [3, 3]
  const result = preview(c, cards.carmillaB1, 'kael').state
  assert.equal(result.actors.kael.hp, 835)
  assert.equal(result.actors.roi.bleed.length, 1)
  assert.equal(preview(result, cards.carmillaB1, 'kael').state.actors.kael.hp, 1025)
})
test('Clairvoyance et Dernière trace donnent la charge une seule fois', () => {
  const b = fight('soren', ['kael', 'esther', 'abel'])
  b.active = 'kael'
  const first = preview(b, cards.estherC1, 'kael').state
  assert.equal(first.actors.soren.ult - b.actors.soren.ult, 12)
  assert.equal(preview(first, cards.estherC1, 'kael').state.actors.soren.ult, first.actors.soren.ult)
  const n = fight('nyx', ['kael', 'esther', 'abel'])
  n.nyxMark = 'roi'
  const hit = resolve(n, { cardId: 'nyxA1', target: 'roi' }).state
  assert.equal(hit.actors.nyx.ult - n.actors.nyx.ult, 31)
  assert.equal(preview(hit, cards.nyxA2, 'roi').state.actors.nyx.ult - hit.actors.nyx.ult, 25)
})
test('Seconde ligne, Or intact et Veillée au bon moment sur la bonne cible', () => {
  const b = fight('garenne', ['kael', 'esther', 'abel'])
  assert.equal(activate(b, 'garenne').actors.esther.shield - b.actors.esther.shield, 165)
  b.actors.esther.hp = 0
  assert.equal(activate(b, 'garenne').actors.garenne.shield - b.actors.garenne.shield, 125)
  const s = fight('solenne', ['nyx', 'esther', 'abel'])
  s.actors.nyx.hp = 100
  assert.equal(activate(s, 'solenne').actors.nyx.hp, 250)
  s.actors.solenne.shield = 0
  assert.equal(activate(s, 'solenne').actors.nyx.hp, 100)
  const e = fight('esther', ['kael', 'garenne', 'abel'])
  e.actors.roi.gauge = 9999
  const target = intent(e).victims[0]
  e.actors[target].hp -= 400
  e.actors[target].blessed = true
  const enemy = resolve(e, null).frames.find((f) => f.source === 'roi')!.state
  assert.equal(enemy.stats.heals, 165)
  assert.equal(enemy.actors[target].blessed, false)
})
test('Sentinelle et Sentence modifient les dégâts sans changer la rupture ni le hasard', () => {
  const b = fight('abel', ['kael', 'esther', 'nyx'])
  b.active = 'kael'
  const hit = preview(b, cards.estherC1, 'kael')
  assert.equal(hit.drone, Math.round((heroes.abel.atk * 0.55 * 1000) / (1000 + b.actors.roi.def)))
  assert.equal(hit.state.armor, b.armor)
  assert.equal(hit.state.rng, b.rng)
  const m = fight('morrigan', ['kael', 'esther', 'abel'])
  const h = intent(m).victims[0]
  const plain = intent(m).direct[h]!
  m.omen = { enemy: 'roi', active: true }
  assert.equal(intent(m).direct[h], Math.round(plain * 0.8))
})
test('Aube et Nuit se cumulent avec la Forge une seule fois, même après une vague ou une reprise', () => {
  const slots: Slots = ['kael', 'garenne', null, 'esther', 'abel', null]
  const gear = equip(temper(initialGear(), 'brasier-armure'), ['kael'], 'kael', 'brasier-armure')
  const reference = decide(createRun(2, slots), { type: 'enter' }).b!.actors.kael
  for (const path of ['aube', 'nuit'] as const) {
    const run = createRun(2, slots, gear, { ...fresh(), xp: { kael: 180 }, paths: { kael: path } })
    const saved = restore(JSON.stringify(decide(run, { type: 'enter' })))!
    const b = saved.b!
    assert.equal(b.progress.attacks, 0)
    assert.equal(b.actors.kael.shield - reference.shield, 40 + 27 + (path === 'aube' ? 60 : 0))
    assert.equal(b.actors.kael.ult - reference.ult, path === 'nuit' ? 10 : 0)
    assert.equal(b.actors.kael.speed - reference.speed, 3)
    const before = structuredClone(b.actors.kael)
    b.mission!.waves.push(['ronce'])
    setWave(b, b.mission!.waves.length - 1)
    assert.deepEqual(b.actors.kael, before)
  }
})
test('Reçus plafonnés aux seuils, même graine et limite de 256 paiements', () => {
  const team: Hero[] = ['soren', 'varek', 'lilith', 'elowen']
  let j = { ...fresh(), xp: { soren: 50, varek: 170, lilith: 395, elowen: 400 } }
  const rows = receipt(j, team, 'combat', false)
  assert.deepEqual(
    team.map((h) => progress(rows[h]!.after).level),
    [5, 10, 15, 15],
  )
  assert.deepEqual(
    team.map((h) => rows[h]!.after - rows[h]!.before),
    [10, 10, 5, 0],
  )
  let state: ReturnType<typeof fresh> = j
  for (let i = 0; i < 257; i++)
    state = award(state, {
      phase: 1,
      step: 0,
      kind: 'combat',
      slots: team,
      victory: true,
      rewardId: 'r' + i.toString(16).padStart(24, '0'),
    })
  assert.equal(state.paid.length, 256)
  assert.equal(state.paid[0], 'r' + '1'.padStart(24, '0') + '-0')
})
