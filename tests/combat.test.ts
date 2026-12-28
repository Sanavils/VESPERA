import test from 'node:test'
import assert from 'node:assert/strict'
import { deck, cards, ultimate } from '../src/data/cards.ts'
import { team, heroes, type Hero, type Id } from '../src/data/units.ts'
import { initial, blocked, intent, timeline, next, draw, targets, type Battle } from '../src/engine/state.ts'
import { preview, resolve, start, tick } from '../src/engine/combat.ts'
const card = (name: string) => deck.find((c) => c.name === name)!
const act = (b: Battle, name: string, id: Id = 'roi') =>
  resolve(b, { cardId: card(name).id, target: id }).state
function setup(active: Hero, ...names: string[]) {
  const b = initial(9)
  b.energy = 5
  b.active = active
  b.hand = names.map((n) => card(n).id)
  b.pile = b.pile.filter((i) => !b.hand.includes(i))
  return b
}
test('40 exemplaires individuels · 32 modèles · 4 ultimes', () => {
  assert.equal(deck.length, 40)
  assert.equal(new Set(deck.map((c) => c.id)).size, 40)
  assert.equal(new Set(deck.map((c) => c.name)).size, 32)
  for (const h of team) {
    assert.equal(deck.filter((c) => c.owner === h).length, 10)
    assert.equal(ultimate(h).cost, 0)
  }
})
test('100 mains par survivant après 3 K.O. · garanties, recyclage, unicité', () => {
  for (const h of team) {
    const b = initial(11)
    b.active = h
    for (const id of team) if (id !== h) b.actors[id].hp = 0
    for (let i = 0; i < 100; i++) {
      draw(b)
      assert.equal(b.hand.length, 6)
      assert.equal(new Set([...b.pile, ...b.discard, ...b.hand]).size, 40)
      assert.ok(b.hand.every((id) => cards[id].owner === h))
      assert.equal(cards[b.hand[0]].slot, 'A')
      assert.ok(cards[b.hand[1]].slot !== 'A' && cards[b.hand[1]].cost <= 2)
      b.discard.push(...b.hand.splice(0))
    }
  }
})
test('vitesse, égalité stable, conservation des jauges et retrait des K.O.', () => {
  const b = start(825)
  assert.equal(b.active, 'lilith')
  assert.deepEqual(timeline(b), ['soren', 'roi', 'elowen', 'varek', 'lilith'])
  b.actors.soren.hp = 0
  b.actors.varek.speed = 400
  assert.equal(next(b.actors), 'varek')
  assert.ok(b.actors.roi.gauge > 8400)
  const t = initial(0)
  for (const a of Object.values(t.actors)) a.gauge = 10000
  assert.deepEqual(timeline(t), [...team, 'roi'])
})
test('aucun tirage en survol · Riposte 340/510 et critique 765', () => {
  let b = setup('varek', 'Rempart', 'Riposte', 'Entaille')
  const before = structuredClone(b)
  assert.equal(preview(b, card('Riposte'), 'roi').hit, 340)
  assert.deepEqual(b, before)
  b = act(b, 'Rempart', 'varek')
  assert.equal(preview(b, card('Riposte'), 'roi').hit, 510)
  assert.equal(preview(b, card('Riposte'), 'roi', true).hit, 765)
  assert.equal(act(b, 'Riposte').energy, 2)
})
test('réaction hors tour unique, remboursement unique et report maximal', () => {
  let b = start(825)
  const g = b.actors.soren.gauge
  b = act(b, 'Lame d’air')
  assert.equal(b.energy, 3)
  assert.equal(b.actors.soren.ult, 25)
  assert.equal(b.actors.soren.gauge, g)
  assert.equal(blocked(b, card('Écorce')), 'Réaction utilisée')
  assert.deepEqual(act(b, 'Écorce', 'lilith'), b)
  b = resolve(b, null).state
  assert.equal(b.energy, 5)
  assert.equal(b.active, 'soren')
  const r = setup('soren', 'Rafale', 'Écorce')
  r.foresight = true
  assert.equal(act(r, 'Écorce', 'soren').energy, 4)
  assert.deepEqual(act(r, 'Écorce', 'varek'), r)
})
test('barrière plafonnée, absorption, soin Sève et maximum', () => {
  const b = setup('elowen', 'Écorce', 'Rosée', 'Secours', 'Épine')
  b.actors.soren.hp = 100
  b.actors.soren.shield = 500
  const p = act(b, 'Écorce', 'soren')
  assert.equal(p.actors.soren.shield, 525)
  const q = act(p, 'Rosée', 'soren')
  assert.equal(q.actors.soren.hp, 412)
  assert.equal(act(q, 'Secours', 'soren').actors.soren.hp, 592)
  assert.equal(act(q, 'Secours', 'lilith').actors.lilith.hp, 1200)
  q.actors.soren.bleed = [1, 1]
  tick(q, 'soren')
  assert.equal(q.actors.soren.shield, 465)
})
test('graine + feu, Vent, limite et expiration des charges', () => {
  const b = setup('lilith', 'Fournaise', 'Étincelle', 'Braise', 'Lame d’air')
  b.actors.roi.seed = 2
  const p = act(b, 'Fournaise')
  assert.equal(p.actors.roi.seed, 0)
  assert.equal(p.actors.lilith.ult, 30)
  const q = act(p, 'Étincelle')
  assert.equal(preview(q, card('Lame d’air'), 'roi').echo, 175)
  q.actors.roi.bleed = [3, 3]
  for (let i = 0; i < 3; i++) assert.equal(tick(q, 'roi'), 235)
  assert.equal(tick(q, 'roi'), 0)
  q.actors.roi.seed = 2
  tick(q, 'roi')
  tick(q, 'roi')
  assert.equal(q.actors.roi.seed, 0)
})
test('rupture · vulnérabilité, dégâts périodiques et une seule annulation', () => {
  const b = setup('soren', 'Rafale', 'Lame d’air')
  b.armor = 20
  b.actors.roi.gauge = 10000
  b.actors.roi.burn = [2]
  const p = act(b, 'Rafale')
  assert.equal(p.armor, 0)
  assert.equal(preview(p, card('Lame d’air'), 'roi').hit, 157)
  const q = resolve(p, null).state
  assert.equal(q.move, 1)
  assert.equal(q.armor, 100)
  assert.equal(q.actors.varek.hp, 1850)
  assert.equal(q.actors.roi.hp, p.actors.roi.hp - 35)
  q.actors.roi.gauge = 10000
  assert.ok(resolve(q, null).state.actors.soren.hp < 1050)
})
test('couronne, intentions figées, cycles, vengeance et absorption', () => {
  const b = setup('lilith', 'Braise', 'Fournaise')
  b.actors.roi.hp = 3750
  b.actors.roi.gauge = 10000
  b.actors.varek.shield = 600
  b.actors.varek.revenge = 4
  const p = act(b, 'Braise')
  assert.ok(p.cracked)
  assert.equal(intent(p).direct.varek, 485)
  const q = resolve(p, null).state
  assert.equal(q.actors.varek.hp, 1850)
  assert.equal(q.actors.varek.ult, 10)
  assert.equal(q.actors.varek.revenge, 0)
  assert.ok(q.actors.roi.hp < p.actors.roi.hp)
  assert.equal(q.power, 624)
  q.move = 5
  q.actors.roi.gauge = 10000
  assert.equal(resolve(q, null).state.power, 877.5)
})
test('ultime volontaire et gratuit, auto-fin et redirection', () => {
  const b = setup('varek', 'Rempart')
  b.energy = 1
  b.actors.varek.ult = 75
  const p = act(b, 'Rempart', 'varek')
  assert.equal(p.energy, 0)
  assert.equal(p.active, 'varek')
  const q = resolve(p, { cardId: ultimate('varek').id, target: 'varek' }).state
  assert.equal(q.oath, 2)
  assert.equal(q.actors.varek.ult, 0)
  q.move = 2
  q.power = 900
  q.actors.varek.hp = 30
  q.actors.roi.gauge = 10000
  assert.equal(intent(q).direct.soren, 400)
  const t = resolve(q, null).state
  assert.equal(t.actors.varek.hp, 1)
  assert.equal(t.actors.varek.ult, 10)
})
test('priorité des lignes, provocation, boosts distincts et jauges plafonnées', () => {
  const b = setup('soren', 'Impulsion', 'Présage', 'Rafale')
  b.actors.varek.hp = 0
  assert.deepEqual(intent(b).victims, ['lilith'])
  b.actors.lilith.hp = 0
  assert.deepEqual(intent(b).victims, ['elowen'])
  b.actors.elowen.gauge = 9000
  assert.equal(act(b, 'Impulsion', 'elowen').actors.elowen.gauge, 10000)
  b.actors.soren.boosts = { Ferveur: 0.3, Conjonction: 0.35 }
  const p = preview(b, card('Rafale'), 'roi')
  assert.equal(p.hit, 275)
  assert.deepEqual(p.state.actors.soren.boosts, {})
})
function play(seed: number, pass = false) {
  let b = start(seed)
  for (let i = 0; i < 500 && !b.result; i++) {
    const c = [ultimate(b.active), ...b.hand.map((id) => cards[id])]
      .filter((c) => !blocked(b, c))
      .sort((a, d) => Number(d.slot === 'U') - Number(a.slot === 'U') || (d.hit || 0) - (a.hit || 0))[0]
    const target = c && targets(b, c).sort((a, d) => b.actors[a].hp - b.actors[d].hp)[0]
    b = resolve(b, pass || !c ? null : { cardId: c.id, target }).state
    assert.equal(new Set([...b.hand, ...b.pile, ...b.discard]).size, 40)
    for (const h of team) assert.ok(b.actors[h].hp >= 0 && b.actors[h].hp <= heroes[h].max)
  }
  return b
}
test('combats complets · rejouer, victoire, défaite', () => {
  const b = play(825)
  assert.equal(b.result, 'Victoire')
  assert.deepEqual(play(825), b)
  assert.equal(play(825, true).result, 'Défaite')
  assert.notDeepEqual(start(825).hand, start(826).hand)
})
test('chaque exemplaire est jouable par son propriétaire et débité une seule fois', () => {
  for (const c of deck) {
    const b = initial(825)
    b.hand = [c.id]
    b.active = c.owner
    b.energy = 5
    b.pile = b.pile.filter((id) => id !== c.id)
    const target = targets(b, c)[0]
    const frame = resolve(b, { cardId: c.id, target }).frames[0]
    assert.equal(frame.state.energy, 5 - c.cost)
    assert.equal(frame.state.discard[0], c.id)
    assert.equal(frame.state.hand.length, 0)
    assert.ok(frame.state.actors[c.owner].ult >= 25)
  }
})
test('les quatre ultimes se déclenchent gratuitement, sans recharge ni double emploi', () => {
  for (const h of team) {
    const b = setup(h, deck.find((c) => c.owner === h)!.name)
    b.actors[h].ult = 100
    b.actors.roi.gauge = 4500
    b.actors.lilith.bleed = [1, 2]
    b.actors.lilith.hp = 600
    const u = ultimate(h)
    const p = resolve(b, { cardId: u.id, target: targets(b, u)[0] }).state
    assert.equal(p.energy, 5)
    assert.equal(p.actors[h].ult, 0)
    assert.equal(blocked(p, u), 'Ultime utilisé')
    if (h === 'elowen') {
      assert.equal(p.actors.lilith.hp, 1020)
      assert.deepEqual(p.actors.lilith.bleed, [])
    }
    if (h === 'soren') {
      assert.equal(p.actors.varek.gauge, 2500)
      assert.equal(p.actors.roi.gauge, 2000)
    }
    if (h === 'lilith') assert.deepEqual(p.actors.roi.burn, [3, 3, 3])
    if (h === 'varek') assert.equal(p.oath, 3)
  }
})
test('le sacrifice ne tue pas et le bouclier collectif exclut les K.O.', () => {
  const b = setup('varek', 'Pacte funeste', 'Entaille')
  b.actors.varek.hp = 1
  b.actors.soren.hp = 0
  const p = act(b, 'Pacte funeste', 'varek')
  assert.equal(p.actors.varek.hp, 1)
  assert.equal(p.actors.varek.shield, 240)
  assert.equal(p.actors.soren.shield, 0)
})
test('Bûcher consomme trois charges et ne redéclenche pas Incandescence', () => {
  const b = setup('lilith', 'Bûcher', 'Braise')
  b.actors.roi.burn = [1, 1, 2, 2, 3]
  const p = preview(b, card('Bûcher'), 'roi')
  assert.equal(p.hit, Math.round((300 * 2.7 * 1.75) / 1.138))
  assert.deepEqual(p.state.actors.roi.burn, [2, 3])
  assert.equal(p.state.actors.lilith.ult, 25)
})
test('les dégâts périodiques peuvent conclure un combat sur une action annulée', () => {
  const b = start(825)
  b.actors.roi.gauge = 10000
  b.actors.roi.hp = 30
  b.actors.roi.bleed = [1]
  b.armor = 0
  const p = resolve(b, null).state
  assert.equal(p.result, 'Victoire')
  assert.equal(p.move, 0)
})
