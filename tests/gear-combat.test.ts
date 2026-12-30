import test from 'node:test'
import assert from 'node:assert/strict'
import { heroIds, heroes, defaultSlots, type Hero, type Slots } from '../src/data/units.ts'
import { cards, deckFor } from '../src/data/cards.ts'
import { initialGear, equip, temper, items, remove, type SetId } from '../src/forge/forge.ts'
import { initial, foes, setWave } from '../src/engine/state.ts'
import { start, resolve, preview } from '../src/engine/combat.ts'
import { createRun, decide, restore, encounter, embersFor, type Run } from '../src/expedition/run.ts'

function outfit(id: Hero, set: SetId) {
  let g = initialGear()
  for (const piece of items.filter((i) => i.set === set))
    g = equip(temper(g, piece.id), heroIds, id, piece.id)
  return g
}
const load = (r: Run) => restore(JSON.stringify(r))
const enter = (r: Run) => decide(r, { type: 'enter' })

test('Les douze porteurs gardent leurs cartes et cumulent équipement, synergies et reliques', () => {
  const original = structuredClone(heroes)
  for (const h of heroIds) {
    const slots = [h, ...heroIds.filter((id) => id !== h).slice(0, 3), null, null] as Slots
    const run = createRun(34, slots, outfit(h, 'brasier'))
    run.relics = ['prisme', 'bottes', 'lierre']
    const ref = initial(34, encounter(run))
    const mission = { ...encounter(run), gear: run.gear }
    const b = initial(34, mission)
    const a = b.actors[h],
      plain = ref.actors[h]
    assert.equal(a.atkRate, plain.atkRate + 0.06)
    assert.equal(a.speed, plain.speed + 2)
    assert.equal(a.shield, plain.shield + 40)
    assert.equal(a.ult, plain.ult + 10)
    assert.equal(b.stats.shields, ref.stats.shields + 40)
    const state = load(enter(run))!.b!
    const deck = [...state.hand, ...state.pile, ...state.discard]
    assert.equal(deck.length, 40)
    assert.deepEqual(
      deck.sort(),
      deckFor(run.team)
        .map((c) => c.id)
        .sort(),
    )
    assert.equal(state.actors[h].atkRate, a.atkRate)
  }
  assert.deepEqual(heroes, original)
})

test('Tenue figée au départ, à la recharge et aux vagues suivantes, aucun effet sur le duel', () => {
  const duel = start(4)
  const g = outfit('varek', 'rempart')
  const r = createRun(9, defaultSlots, g)
  const updated = remove(g, 'varek', 'armure')
  assert.equal(createRun(9, defaultSlots, updated).gear!.varek.shield, 60)
  const run = enter(load(r)!)
  const base = enter(createRun(9)).b!
  const b = load(run)!.b!
  assert.equal(b.actors.varek.shield, base.actors.varek.shield + 180)
  b.mission!.waves.push(['ronce'])
  b.actors.varek.shield = 7
  setWave(b, b.mission!.waves.length - 1)
  assert.equal(b.actors.varek.shield, 7)
  assert.deepEqual(start(4), duel)
  const old = load(enter(createRun(9)))!
  assert.equal(old.gear, undefined)
  assert.deepEqual(old.b, JSON.parse(JSON.stringify(base)))
})

test('Instantanés incohérents et compteurs hors limites refusés', () => {
  const r = createRun(7, defaultSlots, outfit('soren', 'eclipse'))
  assert.deepEqual(load(r)!.gear!.soren, { atk: 2, shield: 40, speed: 5, ult: 15, heal: 0 })
  for (const delta of [{ speed: 10 }, { atk: -1 }, { heal: 5 }, { shield: 999 }, { ult: 0.5 }]) {
    const bad = structuredClone(r)
    Object.assign(bad.gear!.soren, delta)
    assert.equal(load(bad), undefined)
  }
  delete r.gear!.soren
  assert.equal(load(r), undefined)
  assert.equal(load({ ...createRun(2), embersWon: 111 }), undefined)
})

test('Lys du lanceur avant arrondi, relique de soin direct exclue, aperçu identique au résultat', () => {
  const r = createRun(1, defaultSlots, outfit('elowen', 'lys'))
  r.relics = ['graine', 'ancienLys']
  const b = enter(r).b!
  b.active = 'elowen'
  b.actors.soren.hp = 100
  b.hand = ['elowenB1', 'elowenA1']
  const c = cards.elowenB1
  const hp = 100 + Math.round(240 * 1.3 * 1.25 * 1.12) + 80
  assert.equal(preview(b, c, 'soren').state.actors.soren.hp, hp)
  assert.equal(resolve(b, { cardId: c.id, target: 'soren' }).state.actors.soren.hp, hp)
  b.actors.soren.hp = heroes.soren.max - 2
  assert.equal(preview(b, c, 'soren').state.actors.soren.hp, heroes.soren.max)
})

test('Brasier augmente les dégâts réels, le premier tour tient compte de la vitesse', () => {
  const run = createRun(26, defaultSlots, outfit('lilith', 'brasier'))
  const b = enter(run).b!,
    base = enter(createRun(26)).b!
  const id = foes(b)[0],
    c = cards.lilithA1
  for (const state of [b, base]) {
    state.active = 'lilith'
    state.hand = [c.id, 'lilithB1']
    state.rng = 0
  }
  const damage = preview(b, c, id).state.stats.damage
  assert.ok(damage > preview(base, c, id).state.stats.damage)
  assert.equal(resolve(b, { cardId: c.id, target: id }).state.stats.damage, damage)
  const slots: Slots = ['soren', 'kael', 'varek', 'elowen', null, null]
  const faster = createRun(26, slots, outfit('kael', 'eclipse'))
  const withGear = enter(faster).b!
  assert.equal(withGear.actors.kael.speed, heroes.kael.speed + 5)
  assert.equal(enter(createRun(26, slots)).b!.active, 'soren')
  assert.equal(withGear.active, 'kael')
})

test('Seules les sept rencontres victorieuses de la phase I ont un montant', () => {
  const r = createRun(0)
  assert.deepEqual(
    Array.from({ length: 10 }, (_, step) => embersFor({ ...r, step })),
    [10, 10, 0, 10, 0, 10, 20, 0, 10, 40],
  )
})

test('Le Rempart ne crédite que la barrière obtenue sous le plafond de la cible', () => {
  const slots: Slots = ['elowen', 'soren', 'lilith', 'kael', null, null]
  const r = createRun(12, slots, outfit('elowen', 'rempart'))
  r.relics = ['lierre', 'masque']
  const ref = initial(12, encounter(r))
  const b = initial(12, { ...encounter(r), gear: r.gear })
  assert.equal(ref.actors.elowen.shield, 340)
  assert.equal(b.actors.elowen.shield, 490)
  assert.equal(b.stats.shields - ref.stats.shields, 150)
})
