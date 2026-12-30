import test from 'node:test'
import assert from 'node:assert/strict'
import { ultimate } from '../src/data/cards.ts'
import type { Slots } from '../src/data/units.ts'
import { start, resolve } from '../src/engine/combat.ts'
import { createRun, restore } from '../src/expedition/run.ts'
import * as p from '../src/profile/rules.ts'
import { fresh, change, marks, parseOath } from '../src/sanctuary/oath.ts'
import { heroIds, heroes } from '../src/data/units.ts'
import { targets } from '../src/engine/state.ts'

const slots: Slots = ['kael', 'morrigan', 'nyx', 'esther', null, null]
function cast(h: 'kael' | 'nyx' | 'morrigan') {
  const b = start(
    123,
    h === 'kael'
      ? undefined
      : {
          waves: [['colosse', 'vigie']],
          rules: [],
          relics: [],
          ranks: {},
          slots,
          scene: 'sylve',
        },
    slots,
  )
  b.active = h
  b.actors[h].ult = 100
  const ids = h === 'kael' ? (['roi'] as const) : (['colosse', 'vigie'] as const)
  for (const id of ids) b.actors[id].gauge = 5000
  return resolve(b, { cardId: ultimate(h).id, target: ids[0] }).frames[0].state
}
test('Kael retire 35 points de rupture au Roi', () => assert.equal(cast('kael').armor, 65))
test('Morrigan retarde les deux adversaires de 2100', () => {
  const b = cast('morrigan')
  assert.deepEqual([b.actors.colosse.gauge, b.actors.vigie.gauge], [2900, 2900])
})
test('Nyx ne retarde que la cible sélectionnée', () => {
  const b = cast('nyx')
  assert.deepEqual([b.actors.colosse.gauge, b.actors.vigie.gauge], [2200, 5000])
})
const pending = p.rollStarter(p.initialCollection(), () => 0)
const confirmed = p.confirmStarter(pending)
test('Doublons de la série gratuite, avant et après confirmation', () => {
  const preview = p.previewStarter(pending)
  assert.equal(preview.length, 10)
  assert.equal(preview.filter((x) => !x.isNew).length, 5)
  assert.equal(
    preview.reduce((total, x) => total + x.gain, 0),
    confirmed.shards,
  )
  assert.equal(p.profileGifts(pending, false).seals, 0)
})
test('Un profil existant peut invoquer après sa série gratuite, sans double crédit', () => {
  const s = p.profileGifts(p.parseCollection(JSON.stringify(confirmed)), false)
  assert.equal(s.total, 10)
  assert.equal(s.seals, 5)
  assert.equal(p.pullStandard(s, 10), s)
  const next = p.pullStandard(s, 1, () => 0)
  assert.equal(next.total, 11)
  assert.equal(p.profileGifts(next, false).seals, 4)
  assert.equal(p.profileGifts(p.profileGifts(next, true), true).seals, 6)
})
test('Le souvenir avant les invocations ne bloque pas la série gratuite', () => {
  const s = p.profileGifts(p.initialCollection(), true)
  assert.equal(s.seals, 2)
  assert.equal(p.profileGifts(p.confirmStarter(p.rollStarter(s, () => 0)), true).seals, 7)
})
test('Même graine rejouée, nouveaux gains, aucune répétition au rechargement', () => {
  let s = confirmed
  for (const [id, elite, boss] of [
    ['a', 3, 8],
    ['b', 2, 3],
  ] as const) {
    for (const [step, amount] of [
      [6, elite],
      [9, boss],
    ]) {
      const r = { seed: 12, rewardId: 'r' + id.repeat(24), step }
      const payout = p.winPayout(s, r)
      assert.equal(payout?.amount, amount)
      s = p.grantSeals(s, payout!.key, amount)
      assert.equal(p.winPayout(p.parseCollection(JSON.stringify(s)), r), undefined)
    }
  }
  assert.equal(s.seals, 16)
  assert.equal(p.winPayout(s, { seed: 12, step: 5 }), undefined)
})
test('Les primes uniques survivent à la rotation de l’historique', () => {
  let s = p.profileGifts(confirmed, true)
  for (let i = 0; i < 250; i++) s = p.grantSeals(s, 'exp:' + i + ':elite', 2)
  assert.equal(p.profileGifts(s, true), s)
  assert.equal(s.claimed.length, 200)
  assert.equal(p.winPayout(s, { seed: 750, step: 6 })?.amount, 2)
})
test('Anciennes et nouvelles expéditions, restauration et gains déjà versés', () => {
  const old = createRun(123)
  assert.equal(restore(JSON.stringify(old))?.seed, 123)
  const s = { ...confirmed, claimed: ['exp:123:boss'] }
  assert.equal(p.winPayout(s, { seed: 123, step: 9 }), undefined)
  assert.equal(p.winPayout(s, { seed: 124, step: 9 })?.amount, 3)
  const current = { ...old, rewardId: 'r' + 'a'.repeat(24), sealsWon: 3 }
  assert.equal(restore(JSON.stringify(current))?.rewardId, current.rewardId)
  assert.equal(restore(JSON.stringify({ ...current, sealsWon: -2 })), undefined)
})

test('Les trois souvenirs se conservent après relecture du prologue, sans doubler la prime', () => {
  let profile = confirmed
  let oath = fresh()
  for (const id of ['anneau', 'cendres', 'cristal', 'anneau'] as const) {
    oath = change(oath, { type: 'reset' })
    oath = change(oath, { type: 'read' })
    oath = change(oath, { type: 'hero', id: 'lilith' })
    oath = change(oath, { type: 'stone', id })
    oath = change(oath, { type: 'forge' })
    for (const mark of marks) oath = change(oath, { type: 'rune', id: mark })
    oath = parseOath(JSON.stringify(change(oath, { type: 'end' })))
    profile = p.profileGifts(profile, oath.memories.length > 0)
  }
  assert.deepEqual(oath.memories, ['anneau', 'cendres', 'cristal'])
  assert.equal(profile.seals, 7)
})

test('Une victoire historique reste acquise même si la prime de bienvenue fait tourner le journal', () => {
  const claimed = ['exp:1:boss', ...Array.from({ length: 199 }, (_, i) => 'exp:' + i + ':elite')]
  const s = p.profileGifts({ ...confirmed, claimed }, true)
  assert.equal(p.winPayout(s, { seed: 999, step: 9 })?.amount, 3)
  assert.equal(p.winPayout(s, { seed: 999, step: 6 })?.amount, 2)
})

for (const hero of heroIds) {
  test('Ultime · ' + heroes[hero].name + ' · effets et consommation de la jauge', () => {
    const team = [hero, ...heroIds.filter((id) => id !== hero).slice(0, 3), null, null] as Slots
    const b = start(123, undefined, team)
    const skill = ultimate(hero)
    b.active = hero
    b.actors[hero].ult = 100
    b.actors.roi.gauge = 5000
    for (const id of b.team) {
      const a = b.actors[id]
      a.hp -= 500
      a.gauge = 500
      a.shield = 0
      a.poison = [2]
    }
    const frame = resolve(b, { cardId: skill.id, target: targets(b, skill)[0] }).frames[0]
    const after = frame.state
    assert.equal(frame.kind, 'ultimate')
    assert.equal(after.actors[hero].ult, 0)
    assert.equal(after.armor, hero === 'kael' ? 65 : 100)
    assert.equal(after.actors.roi.hp < b.actors.roi.hp, ['lilith', 'kael', 'nyx', 'morrigan'].includes(hero))
    if (hero === 'lilith') assert.equal(after.actors.roi.burn.length, 3)
    if (hero === 'varek') assert.equal(after.oath, 3)
    if (hero === 'soren') assert.equal(after.actors.roi.gauge, 2500)
    for (const id of b.team) {
      const a = after.actors[id]
      const heal =
        hero === 'elowen'
          ? Math.min(500, Math.round(heroes[id].max * 0.35))
          : hero === 'esther'
            ? 375
            : hero === 'carmilla'
              ? 320
              : hero === 'solenne'
                ? 160
                : 0
      assert.equal(a.hp - b.actors[id].hp, heal)
      assert.equal(a.shield, hero === 'garenne' ? 480 : hero === 'solenne' ? 360 : 0)
      assert.equal(a.gauge, hero === 'abel' ? 2000 : hero === 'soren' && id !== hero ? 3000 : 500)
      assert.equal(a.poison.length, ['esther', 'elowen'].includes(hero) ? 0 : 1)
      assert.equal(a.boosts[skill.name] ?? 0, hero === 'abel' ? 0.38 : hero === 'carmilla' ? 0.3 : 0)
    }
  })
}
