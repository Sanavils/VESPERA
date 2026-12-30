import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as f from '../src/forge/forge.ts'
const team = ['kael', 'esther', 'solenne', 'morrigan']
const id = 'brasier-arme'
const start = f.initialGear(),
  one = f.temper(start, id),
  worn = f.equip(one, team, 'kael', id)
const run = 'r' + 'a'.repeat(24)
const parse = (g: unknown) => f.parseGear(JSON.stringify(g), team)
test('Douze objets uniques et seize images WebP', () => {
  assert.equal(new Set(f.items.map((i) => i.id)).size, 12)
  assert.equal(new Set(f.media).size, 16)
  for (const name of f.media) assert.equal(readFileSync('public/' + name).toString('ascii', 8, 12), 'WEBP')
})
test('Les 120 braises de départ financent exactement un objet au rang V', () => {
  let g = start
  for (let n = 1; n <= 5; n++) {
    g = f.temper(g, id)
    assert.equal(g.levels[id], n)
  }
  assert.equal(g.embers, 0)
  assert.equal(f.temper(g, 'lys-arme'), g)
  const rich = { ...g, embers: 999 }
  assert.equal(f.temper(rich, id), rich)
  assert.equal(start.embers, 120)
})
test('Un héros verrouillé et une pièce non forgée restent inaccessibles', () => {
  assert.equal(f.equip(one, team, 'nyx', id), one)
  assert.equal(f.equip(one, team, 'kael', 'lys-arme'), one)
})
test('Transfert sur confirmation, retrait gratuit, aucune duplication', () => {
  assert.equal(f.equip(worn, team, 'esther', id), worn)
  const b = f.equip(worn, team, 'esther', id, true)
  assert.equal(f.owner(b, id), 'esther')
  assert.deepEqual(f.bonuses(b, 'kael'), f.empty())
  assert.equal(f.owner(worn, id), 'kael')
  const c = f.remove(b, 'esther', 'arme')
  assert.equal(f.owner(c, id), undefined)
  assert.equal(c.levels[id], 1)
  assert.equal(c.embers, 90)
})
test('Remplacer une arme libère la précédente sans perdre son rang', () => {
  const b = f.equip(f.temper(worn, 'lys-arme'), team, 'kael', 'lys-arme')
  assert.equal(f.owner(b, id), undefined)
  assert.equal(b.levels[id], 1)
  assert.equal(f.bonuses(b, 'kael').atk, 2)
})
test('Les quatre ensembles, leurs deux paliers et la perte des bonus', () => {
  const expected = [
    [6, 40, 0, 0, 0, 6, 40, 2, 10, 0],
    [2, 100, 0, 0, 0, 2, 180, 2, 0, 0],
    [2, 40, 0, 0, 5, 2, 40, 2, 0, 12],
    [2, 40, 3, 0, 0, 2, 40, 5, 15, 0],
  ]
  f.sets.forEach((s, i) => {
    let g = start
    const values: number[] = []
    for (const slot of f.slots) {
      const key = (s.id + '-' + slot) as f.ItemId
      g = f.equip(f.temper(g, key), team, team[i], key)
      if (slot !== 'arme') values.push(...Object.values(f.bonuses(g, team[i])))
    }
    assert.deepEqual(values, expected[i])
    assert.deepEqual(parse(g), g)
    assert.deepEqual(Object.values(f.bonuses(f.remove(g, team[i], 'talisman'), team[i])), values.slice(0, 5))
  })
})
test('Un bonus de départ reste figé après changement de tenue', () => {
  const frozen = f.snapshot(worn, team)
  const next = f.temper(worn, id)
  assert.equal(frozen.kael.atk, 2)
  assert.equal(f.snapshot(next, team).kael.atk, 3)
  assert.deepEqual(frozen.esther, f.empty())
})
test('110 braises pour une phase I, aucun second paiement au rechargement', () => {
  let g = start
  for (const [step, kind] of (
    ['combat', 'defi', null, 'defi', null, 'defi', 'elite', null, 'defi', 'boss'] as const
  ).entries()) {
    if (!kind) continue
    g = parse(f.reward(g, run, step, kind))
    assert.equal(f.reward(g, run, step, kind), g)
  }
  assert.equal(g.embers, 230)
  assert.equal(f.reward(g, 'r' + 'b'.repeat(24), 0, 'combat').embers, 240)
  assert.equal(f.reward(g, '', 0, 'combat'), g)
})
test('Données incohérentes refusées sans effacer l’original', () => {
  for (const patch of [
    { embers: -1 },
    { version: 2 },
    { levels: { [id]: 6 } },
    { levels: { faux: 1 } },
    { worn: { kael: { armure: id } } },
    { worn: { nyx: { arme: id } } },
    { worn: { kael: { arme: id }, esther: { arme: id } } },
    { paid: ['faux'] },
  ])
    assert.throws(() => parse({ ...worn, ...patch }))
  assert.deepEqual(parse(worn), worn)
})
