import { instances } from '../src/data/enemies.ts'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { simulate } from './play.ts'
import {
  createRun,
  decide,
  encounter,
  tale,
  unavailable,
  restore,
  level,
  milestone,
  route,
  score,
} from '../src/expedition/run.ts'
import { cards, raised, modelsToRaise, modelId } from '../src/data/cards.ts'
import { heroes } from '../src/data/units.ts'
import { events } from '../src/data/events.ts'
import { relics, type Relic } from '../src/data/relics.ts'
import type { Mission } from '../src/data/challenges.ts'
import { cardFor, targets, intent, initial, foes } from '../src/engine/state.ts'
import { start, resolve, tick, preview } from '../src/engine/combat.ts'

function at(step: number) {
  return { ...createRun(34), step, history: Array(step).fill(true), xp: step * 2 }
}
const enter = { type: 'enter' } as const,
  finish = { type: 'finish' } as const
function mission(overrides: Partial<Mission> = {}): Mission {
  return {
    waves: [['vigie', 'veilleuse', 'medecin']],
    rules: ['clear'],
    scene: 'sylve',
    ranks: {},
    relics: [],
    ...overrides,
  }
}
const fresh = (...relics: Relic[]) => start(2, mission({ relics }))
test('La graine fixe la composition, le récit et les offres sans modifier le parcours', () => {
  assert.deepEqual(encounter(createRun(5)), encounter(createRun(5)))
  const seen = new Set(),
    stories = new Set()
  for (let n = 0; n < 100; n++) {
    const r = { ...at(4), seed: n, gold: 40, hp: 70 }
    stories.add(tale(r).title)
    route.forEach((_, i) => {
      const m = encounter(r, i)
      if (i !== 6) assert.equal(m.scene, i < 3 ? 'sylve' : i < 6 ? 'marais' : 'bastion')
      if (i === 6) assert.equal(m.rules.length, 2)
      for (const g of m.waves)
        assert.ok(g.length >= 1 && g.length <= 3 && new Set(instances(g)).size === g.length)
      m.rules.forEach((x) => seen.add(x))
    })
  }
  assert.equal(seen.size, 9)
  assert.equal(stories.size, 10)
})
test('Les 32 modèles montent au rang V et partagent leurs effets entre les copies', () => {
  assert.equal(modelsToRaise.length, 32)
  const m = mission({ ranks: { lilithA: 3, elowenB: 5 } })
  const b = start(6, m)
  for (const copy of ['lilithA1', 'lilithA2']) assert.equal(cardFor(b, copy).hit, 1.3)
  assert.equal(cardFor(b, 'elowenB2').text, 'Rend 384 PV.')
  assert.equal(cards.elowenB2.heal, 240)
  for (const c of modelsToRaise) assert.notDeepEqual(raised(c, { [modelId(c)]: 5 }), c)
  assert.equal(level(22), 6)
  assert.equal(milestone(24), 'awakening')
  assert.equal(level(56), 15)
  assert.equal(milestone(56), 'awakening')
  assert.equal(level(70), 15)
})
test('Zone, propagation, intentions et provocation respectent les différentes cibles', () => {
  const b = fresh()
  const p = preview(b, cards.lilithG1, 'vigie').state
  for (const id of foes(b)) assert.ok(p.actors[id].hp < b.actors[id].hp)
  b.actors.veilleuse.burn = [2]
  const q = preview(b, cards.sorenF1, 'veilleuse').state
  assert.equal(q.actors.vigie.burn.length, 1)
  assert.equal(q.actors.medecin.burn.length, 1)
  assert.equal(q.actors.veilleuse.armor, 55)
  assert.equal(q.actors.vigie.armor, 60)
  assert.notEqual(intent(b, 'veilleuse').name, intent(b, 'vigie').name)
  b.progress.guard = 'veilleuse'
  assert.deepEqual(targets(b, cards.lilithA1), ['veilleuse'])
  assert.equal(targets(b, cards.lilithG1).length, 3)
  assert.deepEqual(foes(b), ['vigie', 'veilleuse', 'medecin'])
})
test('Invocation bornée, vitesse et effets du Sonneur et du Cerf', () => {
  const b = start(1, mission({ waves: [['invocateur', 'cerf']] }))
  b.actors.invocateur.gauge = 10000
  const q = resolve(b, null).state
  assert.equal(foes(q).length, 3)
  assert.ok(q.progress.summoned)
  assert.equal(intent(b, 'cerf').scope, 'mark')
  assert.equal(intent(q, 'cerf').scope, 'arrow')
  const s = start(1, mission({ waves: [['sonneur']] }))
  s.actors.sonneur.gauge = 10000
  const t = resolve(s, null).state
  assert.equal(intent(t, 'sonneur').scope, 'single')
  t.actors.sonneur.move++
  assert.equal(intent(t, 'sonneur').scope, 'back')
})
test('Relances et choix ne peuvent pas être encaissés deux fois après reprise', () => {
  const r = decide({ ...at(2), gold: 50 }, enter)
  const buy = decide(r, { type: 'roll' })
  assert.equal(buy.gold, 0)
  assert.equal(new Set([...r.offers, ...buy.offers]).size, 6)
  assert.deepEqual(decide(buy, { type: 'roll' }), buy)
  const d = { type: 'take' as const, id: buy.offers[1] }
  const next = decide(buy, d)
  assert.equal(next.relics.length, 1)
  assert.equal(next.step, 3)
  assert.deepEqual(decide(restore(JSON.stringify(next))!, d), next)
  assert.equal(restore('{'), undefined)
})
test('Une défaite ordinaire avance sans or, le Roi interdit le passage, à 0 la tentative s’arrête', () => {
  for (const [i, loss] of [
    [0, 5],
    [1, 8],
    [6, 15],
    [9, 25],
  ]) {
    const r = decide(at(i), enter)
    r.b!.result = 'Défaite'
    const next = decide(r, finish)
    assert.equal(next.gold, 0)
    assert.equal(next.hp, 100 - loss)
    assert.equal(next.step, i === 9 ? 9 : i + 1)
    assert.equal(next.xp, r.xp + (i === 9 ? 0 : 2))
    const end = decide({ ...r, hp: loss }, finish)
    assert.equal(end.screen, 'end')
    assert.equal(end.hp, 0)
    if (i === 9) assert.equal(decide(next, enter).b!.actors.varek.hp, heroes.varek.max)
  }
})
test('Cœur, Couronne et Sablier bornent les soins, les explosions et les tours bonus', () => {
  let b = fresh('coeur', 'couronne', 'sablier')
  assert.equal(preview(b, cards.elowenB1, 'varek').state.actors.varek.shield, 240)
  for (const id of foes(b)) {
    b.actors[id].burn = [1]
    b.actors[id].hp = 50
  }
  b = preview(b, cards.lilithA1, 'veilleuse').state
  assert.equal(b.progress.kills, 3)
  assert.equal(b.stats.damage, 150)
  b = fresh('sablier')
  b.progress.natural = 5
  const a = resolve(b, null).state
  assert.equal(a.active, b.active)
  assert.ok(a.progress.bonus)
  const q = resolve(a, null).state
  assert.equal(q.progress.bonus, false)
  assert.equal(q.progress.natural, 6)
})
test('Reliques de préparation, de combat et de victoire', () => {
  assert.equal(Object.keys(relics).length >= 20, true)
  const b = fresh(
    'cuirasse',
    'bottes',
    'livre',
    'aube',
    'spectre',
    'lune',
    'ronce',
    'flamme',
    'casque',
    'ancienLys',
    'sceau',
  )
  assert.equal(b.actors.varek.shield, 110)
  assert.equal(b.actors.lilith.speed, 133)
  assert.equal(b.energy, 5)
  assert.equal(b.actors.lilith.ult, 60)
  assert.equal(b.actors.lilith.hp, 1080)
  const q = preview(b, cards.lilithA1, 'vigie').state
  assert.equal(q.actors.lilith.ult, 90)
  assert.equal(q.actors.vigie.armor, 35)
  assert.equal(preview(b, cards.elowenD1, 'varek').state.actors.varek.shield, 335)
  b.actors.vigie.burn = [1]
  assert.equal(tick(b, 'vigie'), 50)
  assert.ok(intent(b, 'vigie').direct.varek! < intent(fresh(), 'vigie').direct.varek!)
  b.actors.varek.hp = 400
  assert.equal(preview(b, cards.elowenB1, 'varek').state.actors.varek.hp, 790)
  b.turn = 2
  b.energy = 0
  assert.equal(resolve(b, null).state.energy, 4)
  const hit = fresh('vieilleLame', 'pierre', 'pacte')
  hit.actors.vigie.hp = 400
  const dmg = preview(hit, cards.lilithA1, 'vigie', true).hit
  assert.equal(dmg, Math.round((300 * 1.08 * 1.3 * 2) / 1.072))
  const r = decide(at(1), enter)
  r.hp = 90
  r.relics = ['bourse', 'reliquaire']
  r.b!.result = 'Victoire'
  const next = decide(r, finish)
  assert.equal(next.gold, 45)
  assert.equal(next.hp, 96)
})
test('Un échec de protection, de rupture ou de vitesse déclenche une défaite réelle', () => {
  for (const rule of ['altar', 'break', 'rush'] as const) {
    const b = start(42, mission({ waves: [['cerf']], rules: [rule] }))
    b.turn = 7
    b.actors.cerf.move = 1
    b.actors.cerf.gauge = 10000
    assert.equal(resolve(b, null).state.result, 'Défaite')
  }
  const b = initial(99, mission({ waves: [['cerf']], rules: ['altar'] }))
  b.actors.cerf.move = 1
  b.taunt = true
  assert.deepEqual(intent(b, 'cerf').victims, ['varek'])
})
test('Le marchand refuse les dépenses impossibles et peut offrir une amélioration', () => {
  const r = decide({ ...at(4), gold: 35, hp: 79 }, enter)
  while (tale(r) !== events[0]) r.seed++
  assert.ok(unavailable({ ...r, gold: 0 }, events[0].options[1]))
  const u = decide(r, { type: 'choose', index: 1 })
  assert.equal(u.gold, 0)
  assert.equal(u.screen, 'upgrade')
  assert.ok(unavailable({ ...r, hp: 3 }, { label: 'Risque', hp: -3 }))
})
test('Expédition complète et déterministe avec restauration après chaque décision', () => {
  const { r } = simulate(2)
  assert.equal(r.screen, 'end')
  assert.equal(r.step, 10)
  assert.equal(r.xp, 22)
  assert.equal(r.stats.won + r.stats.failed, 5)
  assert.equal(r.relics.length, 2)
  assert.equal(
    Object.values(r.ranks).reduce((a, v) => a + v - 1, 0),
    5,
  )
  assert.ok(score(r) > 5000 && r.stats.kills > 10)
  assert.deepEqual(simulate(2).r, r)
})

test('Deux Vigies ont des états indépendants et ne reçoivent la zone qu’une fois', () => {
  const b = start(123, mission({ waves: [['vigie', 'vigie']] }))
  const [one, two] = foes(b)
  assert.deepEqual([one, two], ['vigie', 'vigie-2'])
  const left = b.actors[one],
    right = b.actors[two]
  assert.equal(left.species, right.species)
  right.def = 300
  right.speed = 110
  right.armor = 20
  right.burn = [2]
  const snapshot = structuredClone(b)
  const p = preview(b, cards.lilithG1, two).state
  assert.deepEqual(b, snapshot)
  assert.equal(p.actors[one].hp, 950 - Math.round(420000 / 1072))
  assert.equal(p.actors[two].hp, 950 - Math.round(420000 / 1300))
  assert.ok(intent(p, two).skipped)
  assert.ok(!intent(p, one).skipped)
  assert.equal(p.actors[one].burn.length, 0)
  p.actors[one].hp = 0
  p.actors[one].gauge = 10000
  assert.deepEqual(targets(p, cards.lilithA1), [two])
  assert.equal(
    resolve(p, null).frames.some((f) => f.source === one),
    false,
  )
  p.actors[two].hp = 1
  assert.equal(preview(p, cards.lilithA1, two).state.result, 'Victoire')
})
test('Les sauvegardes duel v1 et expédition sont isolées et restent jouables', async () => {
  const { duelSave } = await import('../src/expedition/run.ts')
  const b = start(825)
  const v1 = JSON.parse(JSON.stringify({ version: 1, speed: 1, reduced: false, b }))
  delete v1.b.progress
  for (const a of Object.values(v1.b.actors) as any[]) {
    delete a.species
    delete a.def
    delete a.armor
  }
  const old = duelSave(JSON.stringify(v1))!
  assert.deepEqual(old, v1)
  assert.equal(resolve(old.b, { cardId: 'lilithA1', target: 'roi' }).state.hand.length, 5)
  const r = decide(createRun(3), enter)
  assert.ok(!r.b!.actors.roi)
  const copy = restore(JSON.stringify(r))!
  assert.ok(copy.b)
  assert.equal(JSON.stringify(resolve(copy.b, null)), JSON.stringify(resolve(r.b!, null)))
  assert.equal(duelSave(JSON.stringify(r)), undefined)
  assert.equal(restore(JSON.stringify(v1)), undefined)
  assert.equal(decide(copy, { type: 'abandon' }).screen, 'end')
})
test('La flèche du Cerf exige une barrière après la marque', () => {
  const b = start(5, mission({ waves: [['cerf']] }))
  b.actors.cerf.gauge = 10000
  const q = resolve(b, null).state
  assert.equal(q.actors.cerf.mark, 'lilith')
  const guarded = preview(q, cards.varekC1, 'lilith').state
  guarded.actors.cerf.gauge = 10000
  const p = resolve(guarded, null).state
  assert.equal(p.actors.cerf.hp, 3650 - 780)
  assert.equal(p.actors.cerf.armor, 30)
  assert.equal(p.actors.lilith.hp, 1200)
})
test('Corvin ne riposte qu’une fois et le Sonneur désigne sa ligne', () => {
  const b = start(5, mission({ waves: [['corvin']] }))
  assert.equal(b.actors.lilith.hp, 1200 - 2 * Math.round(280000 / 1135))
  b.actors.corvin.gauge = 10000
  const q = resolve(b, null).state
  assert.ok(q.actors.corvin.parry)
  const p = preview(q, cards.lilithA1, 'corvin').state
  assert.ok(p.actors.lilith.hp < q.actors.lilith.hp)
  assert.equal(preview(p, cards.lilithA2, 'corvin').state.actors.lilith.hp, p.actors.lilith.hp)
  const s = start(3, mission({ waves: [['sonneur']] }))
  s.actors.sonneur.move = 5
  assert.equal(intent(s, 'sonneur').scope, 'front')
})
test('Reliques du pack · ouverture, soins, critique, brûlure et première élimination', () => {
  const b = fresh(
    'masque',
    'prisme',
    'lierre',
    'graine',
    'evangile',
    'lame',
    'cierge',
    'gant',
    'crane',
    'ailes',
  )
  assert.equal(b.actors.varek.shield, 280)
  assert.equal(b.actors.varek.ult, 15)
  assert.ok(b.actors.varek.gauge > fresh().actors.varek.gauge)
  b.actors.varek.hp = 700
  const c = preview(b, cards.elowenB1, 'varek').state
  assert.equal(c.actors.varek.hp, 1092)
  assert.equal(c.actors.vigie.hp, 860)
  const d = preview(c, cards.elowenB2, 'varek').state
  assert.equal(d.actors.varek.hp, 1332)
  assert.equal(d.actors.vigie.hp, 860)
  const e = preview(d, cards.lilithC1, 'vigie', true).state
  assert.equal(e.actors.vigie.burn.length, 2)
  assert.equal(e.actors.vigie.bleed.length, 1)
  assert.equal(e.actors.vigie.hp, 860 - Math.round((210 * 1.2 * 1.5) / 1.072))
  e.actors.vigie.hp = 1
  const f = preview(e, cards.lilithA1, 'vigie', true).state
  assert.equal(f.actors.varek.hp, 1432)
  assert.equal(f.actors.vigie.bleed.length, 1)
})
test('Reliques du pack · rupture, barrière épuisée et seuil de survie', () => {
  const b = fresh('miroir', 'cloches', 'lys')
  b.actors.vigie.armor = 20
  const a = preview(b, cards.lilithA1, 'vigie').state
  a.energy = 0
  assert.equal(resolve(a, null).state.energy, 4)
  b.actors.varek.shield = 10
  b.actors.varek.hp = 670
  b.actors.vigie.gauge = 10000
  const d = resolve(b, null).state
  assert.equal(d.actors.vigie.hp, 790)
  assert.equal(d.actors.varek.shield, 250)
})
test('Reliques du pack · or, relance, lettre et réduction de perte unique', () => {
  const r = decide(at(3), enter)
  r.relics = ['obole', 'ancre', 'boussole', 'lettre']
  r.b!.result = 'Victoire'
  assert.equal(decide(r, finish).gold, 40)
  r.b!.result = 'Défaite'
  const failed = decide(r, finish)
  assert.equal(failed.hp, 97)
  assert.ok(failed.anchorUsed)
  const next = decide({ ...at(7), hp: 85, relics: r.relics }, enter)
  const rolled = decide(next, { type: 'roll' })
  assert.ok(rolled.freeUsed)
  assert.equal(rolled.gold, 0)
  assert.equal(decide(rolled, { type: 'take', id: rolled.offers[0] }).hp, 88)
})
