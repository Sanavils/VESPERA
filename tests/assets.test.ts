import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { cards, deck } from '../src/data/cards.ts'
import { heroes, heroIds, isVeteran } from '../src/data/units.ts'
import { allFiles, bcFiles, gameFiles, combatFiles, newHeroes, poses, type BcManifest, type Manifest } from '../src/data/pack.ts'

const root = new URL('../public/vespera-base/', import.meta.url)
const pack: Manifest = JSON.parse(readFileSync(new URL('manifest.json', root), 'utf8'))
const bcRoot = new URL('../public/vespera-bc/', import.meta.url)
const bc: BcManifest = JSON.parse(readFileSync(new URL('manifest.json', bcRoot), 'utf8'))

test('Le deck historique a 40 cartes et le registre complet a 120 cartes physiques et 12 ultimes', () => {
  assert.equal(deck.length, 40)
  const physical = Object.values(cards).filter((card) => card.slot !== 'U')
  const ults = Object.values(cards).filter((card) => card.slot === 'U')
  assert.equal(heroIds.length, 12)
  assert.equal(physical.length, 120)
  assert.equal(ults.length, 12)

  const vetCopies = new Map<string, number>()
  for (const card of deck) {
    const key = card.owner + '-' + card.slot
    vetCopies.set(key, (vetCopies.get(key) ?? 0) + 1)
  }
  assert.equal(vetCopies.size, 32)
  for (const [key, count] of vetCopies) {
    const illustration = pack.cards[key as keyof Manifest['cards']]
    assert.equal(illustration.copies, count, key)
  }

  for (const id of newHeroes) {
    assert.equal(isVeteran(id), false)
    assert.equal(heroes[id].name, bc.heroes[id].name)
    assert.equal(heroes[id].roleGroup, bc.heroes[id].role)
    assert.equal(heroes[id].job, bc.heroes[id].job)
    assert.equal(heroes[id].stars, bc.heroes[id].stars)
    assert.equal(heroes[id].faction, bc.heroes[id].faction)
    assert.equal(heroes[id].element, bc.heroes[id].element)
    assert.equal(heroes[id].max, bc.heroes[id].max)
    assert.equal(heroes[id].atk, bc.heroes[id].atk)
    assert.equal(heroes[id].def, bc.heroes[id].def)
    assert.equal(heroes[id].speed, bc.heroes[id].speed)
    assert.equal(heroes[id].rule, bc.heroes[id].rule)
    for (const slot of 'ABCDEFGH') {
      const m = bc.cards[(id + '-' + slot) as keyof BcManifest['cards']]
      assert.equal(cards[id + slot + '1'].name, m.name)
      assert.equal(cards[id + slot + '1'].cost, m.cost)
      assert.equal(cards[id + slot + '1'].reaction, m.reaction)
    }
    assert.equal(cards[id + 'U1'].name, bc.ultimates[id].name)
  }
})

test('Les médias autonomes existent (base, plus, bc) et les poses correspondent aux ancrages', () => {
  const files = combatFiles(pack)
  for (const file of files) assert.ok(statSync(new URL(file, root)).size, file)
  const plus = JSON.parse(readFileSync(new URL('../vespera-plus/manifest.json', root), 'utf8'))
  for (const path of gameFiles(pack, plus)) assert.ok(statSync(new URL('../' + path, root)).size, path)
  const hub = JSON.parse(readFileSync(new URL('../vespera-hub/manifest.json', root), 'utf8'))
  const media=allFiles(pack,plus,hub,bc)
  // 408 fichiers du lot 03D, 19 WebP et 3 sons de la Chapelle.
  assert.equal(media.length,430)
  assert.equal(media.filter(path=>path.startsWith('vespera-eveil/')).length,22)
  for(const path of media) assert.ok(statSync(new URL('../'+path,root)).size,path)
  const bFiles = bcFiles(bc)
  assert.equal(bFiles.length, 155)
  for (const path of bFiles) assert.ok(statSync(new URL('../' + path, root)).size, path)

  const checkSprite = (buf: Buffer, pose: { width: number; height: number; originX: number; originY: number }, label: string) => {
    assert.equal(buf.toString('ascii', 8, 12), 'WEBP', label)
    assert.ok(pose.originX >= 0 && pose.originX <= 1 && pose.originY > 0 && pose.originY <= 1, label)
    if (buf.toString('ascii', 12, 16) === 'VP8X') {
      assert.equal(buf.readUIntLE(24, 3) + 1, pose.width, label)
      assert.equal(buf.readUIntLE(27, 3) + 1, pose.height, label)
    }
  }

  for (const group of [pack.actors, plus.actors as typeof pack.actors])
    for (const actor of Object.values(group))
      for (const pose of Object.values(actor))
        checkSprite(readFileSync(new URL((group === pack.actors ? '' : '../vespera-plus/') + pose.file, root)), pose, pose.file)

  for (const id of [...newHeroes, 'invocateur'] as const)
    for (const pose of poses) {
      const a = bc.actors[id][pose]
      checkSprite(readFileSync(new URL(a.file, bcRoot)), a, a.file)
    }
})

test('Douze signatures sonores et trois scènes de mémoire incluses dans le jeu autonome', async () => {
  const {fixFiles} = await import('../src/data/pack.ts')
  const {stones} = await import('../src/sanctuary/oath.ts')
  const expected = [...heroIds.map(h=>'vespera-fix/audio/'+h+'.mp3'),...Object.keys(stones).map(id=>'vespera-fix/souvenirs/'+id+'.webp')]
  assert.deepEqual([...fixFiles].sort(),expected.sort())
  for(const path of fixFiles)assert.ok(statSync(new URL('../'+path,root)).size>0)
})
