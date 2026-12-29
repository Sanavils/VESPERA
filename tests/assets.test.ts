import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { cards } from '../src/data/cards.ts'
import { combatFiles, type Manifest } from '../src/data/pack.ts'

const root = new URL('../public/vespera/', import.meta.url)
const pack: Manifest = JSON.parse(readFileSync(new URL('manifest.json', root), 'utf8'))

test('Les 40 cartes physiques utilisent les 32 illustrations de leur propriétaire et emplacement', () => {
  const physical = Object.values(cards).filter((card) => card.slot !== 'U')
  assert.equal(physical.length, 40)
  const copies = new Map<string, number>()
  for (const card of physical) {
    const key = card.owner + '-' + card.slot
    copies.set(key, (copies.get(key) ?? 0) + 1)
  }
  assert.equal(copies.size, 32)
  for (const [key, count] of copies) {
    const illustration = pack.cards[key as keyof Manifest['cards']]
    assert.equal(illustration.copies, count, key)
  }
})

test('Les médias autonomes existent et les dimensions des poses correspondent aux ancrages', () => {
  const files = combatFiles(pack)
  for (const file of files) assert.ok(statSync(new URL(file, root)).size, file)
  for (const actor of Object.values(pack.actors)) {
    for (const pose of Object.values(actor)) {
      const png = readFileSync(new URL(pose.file, root))
      assert.equal(png.readUInt32BE(16), pose.width, pose.file)
      assert.equal(png.readUInt32BE(20), pose.height, pose.file)
    }
  }
})
