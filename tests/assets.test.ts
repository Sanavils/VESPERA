import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { cards } from '../src/data/cards.ts'
import { gameFiles, combatFiles, type Manifest } from '../src/data/pack.ts'

const root = new URL('../public/vespera-base/', import.meta.url)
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
  const plus = JSON.parse(readFileSync(new URL('../vespera-plus/manifest.json', root), 'utf8'))
  for (const path of gameFiles(pack, plus)) assert.ok(statSync(new URL('../' + path, root)).size, path)
  for (const group of [pack.actors, plus.actors as typeof pack.actors])
    for (const actor of Object.values(group)) {
      for (const pose of Object.values(actor)) {
        const buffer = readFileSync(
          new URL((group === pack.actors ? '' : '../vespera-plus/') + pose.file, root),
        )
        assert.equal(buffer.toString('ascii', 8, 12), 'WEBP')
        assert.ok(pose.originX >= 0 && pose.originX <= 1 && pose.originY > 0 && pose.originY <= 1)
        if (buffer.toString('ascii', 12, 16) === 'VP8X') {
          assert.equal(buffer.readUIntLE(24, 3) + 1, pose.width)
          assert.equal(buffer.readUIntLE(27, 3) + 1, pose.height)
        }
      }
    }
})
