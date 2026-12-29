import test from 'node:test'
import assert from 'node:assert/strict'
import {
  change,
  fresh,
  parseOath,
  step,
  marks,
  guides,
  destination,
  stones,
  type Stone,
} from '../src/sanctuary/oath.ts'
import type { Hero } from '../src/data/units.ts'

for (const hero of Object.keys(guides) as Hero[])
  for (const stone of Object.keys(stones) as Stone[]) {
    test('Serment de ' + hero + ' · ' + stone, () => {
      let p = change(fresh(), { type: 'start' })
      assert.equal(step(p), 0)
      assert.equal(change(p, { type: 'stone', id: stone }), p)
      p = change(p, { type: 'read' })
      p = change(p, { type: 'hero', id: hero })
      p = change(p, { type: 'stone', id: stone })
      assert.equal(step(p), 3)
      assert.equal(change(p, { type: 'rune', id: 'Lune' }), p)
      p = change(p, { type: 'forge' })
      assert.equal(change(p, { type: 'stone', id: 'cristal' }), p)
      p = change(p, { type: 'rune', id: 'Lune' })
      assert.deepEqual(change(p, { type: 'rune', id: 'Soleil' }).runes, [])
      p = parseOath(JSON.stringify(p))
      assert.deepEqual(p.runes, ['Lune'])
      assert.equal(change(p, { type: 'end' }), p)
      for (const id of marks.slice(1)) p = change(p, { type: 'rune', id })
      assert.equal(destination(p), 'portail')
      p = change(p, { type: 'end' })
      assert.equal(step(p), 6)
      assert.equal(p.hero, hero)
      assert.deepEqual(p.memories, [stone])
      assert.deepEqual(parseOath(JSON.stringify({ ...p, memories: undefined })), p)
      const reset = change(p, { type: 'reset' })
      assert.equal(step(reset), 0)
      assert.deepEqual(reset.memories, [stone])
    })
  }
test('Les actions hors séquence et les visites multiples sont sans effet', () => {
  const p = change(fresh(), { type: 'start' })
  const visit = change(p, { type: 'visit', id: 'portail' })
  assert.equal(change(visit, { type: 'visit', id: 'portail' }), visit)
  assert.equal(change(visit, { type: 'forge' }), visit)
  assert.equal(step(visit), 0)
})
test('Import strict, progression et formats malformés', () => {
  const base = { ...fresh(), started: true }
  for (const patch of [
    { hero: 'constructor' },
    { hero: '__proto__' },
    { hero: '<img>' },
    { seen: ['atelier'] },
    { seen: ['forge', 'forge'] },
    { version: 2 },
    { music: 101 },
    { fx: -1 },
    { reduce: 0 },
    { mute: 'false' },
    { champ: 1 },
    { stone: 'cendres' },
    { sealed: true },
    { runes: ['Lune'] },
    { sealed: true, stone: 'cristal', hero: 'soren', read: true, runes: ['Soleil'] },
    { complete: true },
    { memories: ['or'] },
    { memories: ['cristal', 'cristal'] },
    { started: false, hero: 'varek' },
  ])
    assert.throws(() => parseOath(JSON.stringify({ ...base, ...patch })))
  for (const bad of ['null', '[]', '{', ' '.repeat(64000) + JSON.stringify(base)])
    assert.throws(() => parseOath(bad))
})
