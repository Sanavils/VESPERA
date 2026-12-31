import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { ids, chronicles, media } from '../src/ascension/chronicles.ts'
import * as p from '../src/ascension/progression.ts'
import { createRun, restore, decide, encounter, route } from '../src/expedition/run.ts'
import { initial } from '../src/engine/state.ts'
import { resolve, start } from '../src/engine/combat.ts'
import { heroIds, type Slots } from '../src/data/units.ts'
import { initialGear, temper, equip } from '../src/forge/forge.ts'
const team: Slots = ['kael', 'garenne', null, 'esther', 'abel', null]
const victory: p.Encounter = {
  slots: team,
  rewardId: 'r' + 'a'.repeat(24),
  step: 0,
  kind: 'combat',
  phase: 1,
  victory: true,
}
function phase(j: p.Journal, n: number) {
  for (const [step, kind] of route.entries())
    j = p.award(j, { ...victory, step, kind, rewardId: 'r' + n.toString(16).padStart(24, '0') })
  return j
}
const s0 = p.fresh(),
  s1 = phase(s0, 1),
  s2 = phase(s1, 2),
  s4 = phase(phase(s2, 3), 4)
test('12 héros connus, 36 textes différents, 22 médias', () => {
  assert.deepEqual([...ids].sort(), [...heroIds].sort())
  assert.equal(new Set(ids.flatMap((h) => [...chronicles[h].story])).size, 36)
  assert.equal(new Set(media).size, 22)
  for (const path of media) assert.ok(readFileSync('public/' + path).length > 300)
})
test('Les 15 niveaux et leurs trois paliers sont cohérents', () => {
  p.steps.forEach((v, i) => assert.equal(p.progress(v).level, i + 1))
  assert.deepEqual(
    [59, 60, 179, 180, 399, 400].map((v) => p.progress(v).rank),
    [0, 1, 1, 2, 2, 3],
  )
  assert.equal(p.progress(400).percent, 100)
  assert.throws(() => p.progress(401))
})
test('Quatre héros, aucun réserviste, +100 XP chacun en phase I', () => {
  assert.deepEqual(s1.xp, { kael: 100, garenne: 100, esther: 100, abel: 100 })
  assert.equal(s1.paid.length, 7)
  assert.equal(s2.xp.kael, 200)
  assert.deepEqual(s0, p.fresh())
  assert.equal(phase(s4, 5).xp.esther, 400)
})
test('Échec, trésor, mauvaise route, faux identifiant ou mauvais groupe', () => {
  for (const patch of [
    { victory: false },
    { step: 2, kind: 'tresor' },
    { step: 0, kind: 'boss' },
    { rewardId: '123' },
    { phase: 2 },
  ])
    assert.equal(p.award(s0, { ...victory, ...patch }), s0)
  assert.throws(() => p.award(s0, { ...victory, slots: ['kael', 'kael', 'abel', 'esther'] }))
})
test('Relance après interruption, deuxième tentative indépendante', () => {
  const j = p.parse(JSON.stringify(p.award(s0, victory)), heroIds)
  assert.equal(p.award(j, victory), j)
  assert.equal(p.award(j, { ...victory, rewardId: 'r' + 'b'.repeat(24) }).xp.kael, 20)
  let a = j
  for (let n = 1; n < 45; n++) a = phase(a, n)
  assert.equal(a.paid.length, 256)
  assert.deepEqual(p.parse(JSON.stringify(a), heroIds), a)
})
test('Les voies sont exclusives, gratuites et réversibles dès le niveau 10', () => {
  assert.equal(p.pick(s1, 'kael', 'aube', heroIds), s1)
  assert.equal(p.pick(s2, 'kael', 'aube', []), s2)
  const a = p.pick(s2, 'kael', 'aube', heroIds),
    f = p.snapshot(a, team)
  const b = p.pick(a, 'kael', 'nuit', heroIds)
  assert.deepEqual(p.opening(f.kael), { shield: 87, speed: 3, ult: 0 })
  assert.deepEqual(p.opening(p.snapshot(b, team).kael), { shield: 27, speed: 3, ult: 10 })
  assert.equal(f.kael?.path, 'aube')
  assert.deepEqual(b.xp, a.xp)
})
test('Refus des profils incohérents, lecture sans perte', () => {
  for (const patch of [
    { xp: { kael: -1 } },
    { xp: { kael: 401 } },
    { xp: { inconnu: 9 } },
    { version: 2 },
    { paid: ['bad'] },
    { paths: { kael: 'aube' } },
  ])
    assert.throws(() => p.parse(JSON.stringify({ ...s1, ...patch }), heroIds))
  assert.deepEqual(p.parse(JSON.stringify(s2), heroIds), s2)
  assert.throws(() => p.parse(JSON.stringify(s2), ['kael']))
})
test('Toutes les formations de quatre héros ont une empreinte valide', () => {
  let count = 0
  for (let a = 0; a < 9; a++)
    for (let b = a + 1; b < 10; b++)
      for (let c = b + 1; c < 11; c++)
        for (let d = c + 1; d < 12; d++) {
          const q = [ids[a], ids[b], ids[c], ids[d]]
          assert.ok(p.validSnapshot(p.snapshot(s2, q), q))
          count++
        }
  assert.equal(count, 495)
  assert.equal(p.validSnapshot({ ...p.snapshot(s1, team), kael: { level: 1, path: 'nuit' } }, team), false)
})
test('Les 12 signatures ne s’activent qu’au niveau 15 pour le porteur', () => {
  for (const h of ids) {
    const base = Object.entries(p.passives())
    assert.deepEqual(p.passives({ [h]: { level: 14, path: null } }), p.passives())
    const changed = Object.entries(p.passives({ [h]: { level: 15, path: null } })).filter(
      ([, v], i) => base[i][1] !== v,
    )
    assert.equal(changed.length, h === 'garenne' ? 2 : 1)
    assert.ok(changed.every(([key]) => key.startsWith(h)))
  }
})
test('Expédition, sauvegarde ancienne, reprise et rejet d’un niveau hors limites', () => {
  const old = createRun(89, team)
  assert.equal(restore(JSON.stringify(old))?.ascension, undefined)
  const r = createRun(89, team, undefined, s4)
  const battle = decide(r, { type: 'enter' })
  const saved = restore(JSON.stringify(battle))
  assert.ok(saved)
  assert.deepEqual(saved.b?.mission?.ascension, r.ascension)
  assert.equal(
    restore(JSON.stringify({ ...r, ascension: { ...r.ascension, kael: { level: 16, path: null } } })),
    undefined,
  )
})
test('Cumul avec le talisman, sans altération de la Forge ni du duel', () => {
  const gear = equip(temper(initialGear(), 'lys-talisman'), heroIds, 'kael', 'lys-talisman')
  const run = createRun(10, team, gear, p.pick(s4, 'kael', 'nuit', heroIds))
  const mission = { ...encounter(run), gear: run.gear }
  const a = initial(10, mission),
    b = initial(10, { ...mission, ascension: run.ascension })
  assert.equal(b.actors.kael.speed - a.actors.kael.speed, 3)
  assert.equal(b.actors.kael.shield - a.actors.kael.shield, 42)
  assert.equal(b.actors.kael.ult - a.actors.kael.ult, 10)
  assert.deepEqual(initial(10, mission), a)
  assert.equal(initial(10).mission, undefined)
})
test('Signature de Kael dans le moteur, seulement après soin effectif', () => {
  for (const j of [s1, s4]) {
    const b = start(10, { ...encounter(createRun(10, team)), ascension: p.snapshot(j, team) }, team)
    b.active = 'kael'
    b.energy = 5
    b.hand = ['kaelC1', 'kaelA1', 'estherC1']
    const armed = resolve(b, { cardId: 'kaelC1', target: 'kael' }).state
    const before = armed.actors.kael.shield
    const healed = resolve(armed, { cardId: 'estherC1', target: 'kael' }).state
    assert.equal(healed.actors.kael.shield - before, j === s4 ? 270 : 210)
    assert.equal(healed.kaelArmed, false)
  }
})
