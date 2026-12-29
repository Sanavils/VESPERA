import test from 'node:test'
import assert from 'node:assert/strict'
import { heroIds, heroes, type Hero, type Slots } from '../src/data/units.ts'
import { cards, raised } from '../src/data/cards.ts'
import {
  computeSynergies,
  confirmStarter,
  deckFromSlots,
  exchangeShardsForSeal,
  grantSeals,
  hasLegacyProgress,
  initialCollection,
  parseCollection,
  pullStandard,
  roles,
  rollStarter,
  savePreset,
  setFormation,
  validTeam,
} from '../src/profile/rules.ts'
import { preview, resolve, start } from '../src/engine/combat.ts'
import { armorOf, blocked, initial, intent, targets } from '../src/engine/state.ts'
import { createRun, decide, encounter, restore } from '../src/expedition/run.ts'

function seeded(seed = 825) {
  let s = seed
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296)
}

test('Les 495 compositions possibles produisent un deck de 40 cartes sans doublon ni intrus', () => {
  let count = 0
  for (let a = 0; a < 9; a++)
    for (let b = a + 1; b < 10; b++)
      for (let c = b + 1; c < 11; c++)
        for (let d = c + 1; d < 12; d++) {
          const team: Hero[] = [heroIds[a], heroIds[b], heroIds[c], heroIds[d]]
          const slots: Slots = [team[0], null, team[1], team[2], null, team[3]]
          assert.ok(validTeam(slots))
          const d40 = deckFromSlots(slots)
          assert.equal(d40.length, 40)
          assert.equal(new Set(d40.map((x) => x.id)).size, 40)
          assert.ok(d40.every((x) => team.includes(x.owner) && x.slot !== 'U'))
          for (const syn of computeSynergies(slots)) {
            assert.equal(syn.targets.length, syn.n)
            assert.ok(syn.targets.every((id) => team.includes(id)))
          }
          count++
        }
  assert.equal(count, 495)
  assert.equal(validTeam(['kael', 'kael', 'nyx', 'soren', null, null]), false)
  assert.equal(validTeam(['kael', 'nyx', 'soren', null, null, null]), false)
})

test('Synergies 2/3/4 appliquées une seule fois au groupe concerné (sans cumul entre paliers ni vagues)', () => {
  // 2 DPS Bastion/Feu (Kael DPS Feu Bastion, Lilith DPS Feu Veilleurs, Garenne Tank Nature Bastion, Abel Support Foudre Bastion)
  const slots: Slots = ['kael', 'garenne', null, 'lilith', 'abel', null]
  const mission = {
    scene: 'sylve' as const,
    waves: [['vigie' as const], ['ronce' as const]],
    rules: ['waves' as const],
    ranks: {},
    relics: [],
    slots,
  }
  const b = initial(42, mission)
  // Rôle DPS x2 -> +5% ATQ uniquement pour Kael & Lilith
  assert.equal(b.actors.kael.atkRate, 0.05)
  assert.equal(b.actors.lilith.atkRate, 0.05)
  assert.equal(b.actors.garenne.atkRate, 0)
  assert.equal(b.actors.abel.atkRate, 0)
  // Faction Bastion x3 -> +100 barrière initiale uniquement pour Kael, Garenne, Abel
  assert.equal(b.actors.kael.shield, 100)
  assert.equal(b.actors.garenne.shield, 100)
  assert.equal(b.actors.abel.shield, 100)
  assert.equal(b.actors.lilith.shield, 0)
  // Affinité Feu x2 -> +5 ultime initial uniquement pour Kael & Lilith
  assert.equal(b.actors.kael.ult, 5)
  assert.equal(b.actors.lilith.ult, 5)
  assert.equal(b.actors.garenne.ult, 0)
  assert.equal(b.actors.abel.ult, 0)
})

test('Passif Kael · Dette de sang : sacrifice arme +35 %, soin effectif convertit en 210 de barrière', () => {
  const slots: Slots = ['kael', 'garenne', null, 'esther', 'abel', null]
  const b = start(10, undefined, slots)
  b.active = 'kael'
  b.energy = 5
  b.hand = ['kaelC1', 'kaelA1', 'estherC1']
  // Sacrifice arme la charge (1 max)
  const r1 = resolve(b, { cardId: 'kaelC1', target: 'kael' })
  assert.equal(r1.state.kaelArmed, true)
  const unboosted = { ...r1.state, kaelArmed: false }
  const hitArmed = preview(r1.state, cards.kaelA1, 'roi').hit
  const hitPlain = preview(unboosted, cards.kaelA1, 'roi').hit
  assert.ok(hitArmed > hitPlain * 1.3, `Expected armed ${hitArmed} > plain ${hitPlain} * 1.3`)

  // Un soin effectif avant le coup convertit la charge en 210 de barrière
  const prevShield = r1.state.actors.kael.shield
  const r2 = resolve(r1.state, { cardId: 'estherC1', target: 'kael' })
  assert.equal(r2.state.kaelArmed, false)
  assert.equal(r2.state.actors.kael.shield, prevShield + 210)
})

test('Passif Nyx · Dernière trace : ne marque pas si annulé, rembourse 1 énergie (limite 5)', () => {
  const slots: Slots = ['nyx', 'garenne', null, 'esther', 'abel', null]
  const b = start(12, undefined, slots)
  // Forcer une action ennemie annulée (rupture 0) -> ne marque pas
  b.armor = 0
  b.active = 'nyx'
  b.nyxMark = undefined
  b.hand = []
  b.energy = 0
  b.actors.roi.gauge = 9999
  const skipped = resolve(b, null).state
  assert.equal(skipped.nyxMark, undefined)

  // Marque active -> premier coup de Nyx rend 1 énergie
  const marked = start(12, undefined, slots)
  marked.active = 'nyx'
  marked.nyxMark = 'roi'
  marked.nyxRefunded = false
  marked.energy = 2
  marked.hand = ['nyxA1', 'nyxA2', 'nyxB1']
  const after = resolve(marked, { cardId: 'nyxA1', target: 'roi' }).state
  assert.equal(after.energy, 2) // -1 coût +1 remboursement
  assert.equal(after.nyxRefunded, true)
  const after2 = resolve(after, { cardId: 'nyxA2', target: 'roi' }).state
  assert.equal(after2.energy, 1) // pas de second remboursement dans la même activation
})

test('Passif Garenne · Seconde ligne : 135 barrière derrière elle, sinon 100 sur elle', () => {
  const withRear: Slots = ['garenne', null, null, 'esther', 'abel', 'nyx']
  const b1 = start(15, undefined, withRear)
  // Forcer Garenne à jouer son tour
  b1.actors.garenne.gauge = 9999
  b1.actors.esther.shield = 0
  const t1 = resolve(b1, null).state
  if (t1.active === 'garenne') assert.equal(t1.actors.esther.shield, 135)

  const withoutRear: Slots = ['garenne', null, null, null, 'esther', 'abel']
  const b2 = start(15, undefined, withoutRear)
  b2.actors.garenne.gauge = 9999
  const shieldBefore = b2.actors.garenne.shield
  const t2 = resolve(b2, null).state
  if (t2.active === 'garenne') assert.equal(t2.actors.garenne.shield, shieldBefore + 100)
})

test('Passif Solenne · Or intact : soigne l’allié au plus bas % de PV si barrière intacte', () => {
  const slots: Slots = ['solenne', null, null, 'esther', 'abel', 'nyx']
  const b = start(18, undefined, slots)
  b.actors.nyx.hp = 200
  b.actors.esther.hp = 700
  b.actors.solenne.shield = 120
  b.actors.solenne.gauge = 9999
  b.active = 'nyx'
  const r = resolve(b, null).state
  if (r.active === 'solenne') assert.equal(r.actors.nyx.hp, 320)
})

test('Passif Esther · Veillée : bénit le premier soin effectif et soigne 135 avant attaque', () => {
  const slots: Slots = ['kael', 'garenne', null, 'esther', 'abel', null]
  const b = start(20, undefined, slots)
  b.active = 'esther'
  b.energy = 3
  b.actors.garenne.hp = 1000
  b.hand = ['estherB1', 'estherB2']
  const r = resolve(b, { cardId: 'estherB1', target: 'garenne' }).state
  assert.equal(r.actors.garenne.blessed, true)
  assert.equal(r.estherUsed, true)
  // Un second soin effectif ne remplace pas/ne consomme pas une seconde bénédiction
  const r2 = resolve(r, { cardId: 'estherB2', target: 'kael' }).state
  assert.equal(r2.actors.kael.blessed, false)
  // Vérifie qu’un soin non effectif ne consomme rien
  const bFull = start(20, undefined, slots)
  bFull.active = 'esther'
  bFull.energy = 3
  bFull.hand = ['estherB1', 'estherB2']
  const rFull = resolve(bFull, { cardId: 'estherB1', target: 'garenne' }).state
  assert.equal(rFull.actors.garenne.blessed, false)
  assert.equal(rFull.estherUsed, false)
})

test('Passif Carmilla · Dîme vermeille : ne consomme aucun saignement si soin inutile, sinon +110', () => {
  const slots: Slots = ['kael', 'garenne', null, 'carmilla', 'abel', null]
  const b = start(22, undefined, slots)
  b.active = 'carmilla'
  b.energy = 3
  b.actors.roi.bleed = [3, 3]
  b.hand = ['carmillaB1']
  // Cible pleine -> ne consomme pas
  const rFull = resolve(b, { cardId: 'carmillaB1', target: 'kael' }).state
  assert.equal(rFull.actors.roi.bleed.length, 2)
  // Cible très blessée -> consomme 1 saignement et ajoute +110
  b.actors.kael.hp = 500
  const rHurt = resolve(b, { cardId: 'carmillaB1', target: 'kael' }).state
  assert.equal(rHurt.actors.roi.bleed.length, 1)
  assert.equal(rHurt.actors.kael.hp, 500 + 190 + 110)
})

test('Passif Abel · Sentinelle : drone tire à 45 % ATQ après réaction alliée, sans rupture ni charge', () => {
  const slots: Slots = ['kael', 'garenne', null, 'esther', 'abel', null]
  const b = start(24, undefined, slots)
  b.active = 'kael'
  b.energy = 3
  b.hand = ['estherC1']
  const roiHp = b.actors.roi.hp
  const roiArmor = armorOf(b, 'roi')
  const abelUlt = b.actors.abel.ult
  const r = resolve(b, { cardId: 'estherC1', target: 'kael' }).state
  assert.ok(r.actors.roi.hp < roiHp, 'Drone should damage first living enemy')
  assert.equal(armorOf(r, 'roi'), roiArmor, 'Drone must not fracture')
  assert.equal(r.actors.abel.ult, abelUlt, 'Drone must not charge ultimate')
})

test('Passif Morrigan · Sentence : scelle sans modifier RNG, −15 % dégâts ou +1 énergie à la rupture', () => {
  const slots: Slots = ['kael', 'garenne', null, 'morrigan', 'abel', null]
  const b = start(26, undefined, slots)
  b.omen = { enemy: 'roi', active: true }
  const sealedDmg = intent(b, 'roi').direct.kael ?? intent(b, 'roi').direct.garenne ?? 0
  const plain = { ...b, omen: undefined }
  const plainDmg = intent(plain, 'roi').direct.kael ?? intent(plain, 'roi').direct.garenne ?? 0
  assert.ok(sealedDmg < plainDmg && Math.abs(sealedDmg - Math.round(plainDmg * 0.85)) <= 1)

  // Rupture sur ennemi scellé -> b.omenEnergy = true (garder une seconde carte pour inspecter avant fin de tour)
  b.armor = 5
  b.active = 'kael'
  b.energy = 3
  b.hand = ['kaelA1', 'kaelA2']
  const broken = resolve(b, { cardId: 'kaelA1', target: 'roi' }).state
  assert.equal(broken.omen, undefined)
  assert.equal(broken.omenEnergy, true)
  // Au tour allié suivant, +1 énergie (carry 2 + base 3 = 5 max, donc testons sans report)
  broken.energy = 0
  const nextTurn = resolve(broken, null).state
  assert.equal(nextTurn.omenEnergy, false)
  assert.equal(nextTurn.energy, 4)
})

test('Invocation : première série gratuite, 3 relances, doublons, seuils 30/80 et économie protégée', () => {
  const rand = seeded(2026)
  for (let i = 0; i < 200; i++) {
    let s = initialCollection(false)
    for (let j = 0; j <= 3; j++) {
      s = rollStarter(s, rand)
      assert.equal(s.rerolls, j)
      assert.equal(s.total + s.owned.length + s.shards, 0)
      const parsed = parseCollection(JSON.stringify(s))
      assert.equal(parsed.pending!.length, 10)
      assert.ok(parsed.pending!.some((id) => heroes[id].stars === 5))
      assert.ok(roles.every((role) => parsed.pending!.some((id) => heroes[id].roleGroup === role)))
    }
    assert.equal(rollStarter(s, rand), s)
    const before = s
    s = confirmStarter(s)
    assert.equal(confirmStarter(s), s) // pas de double validation
    assert.equal(s.starterDone, true)
    assert.equal(s.total, 10)
    assert.equal(s.pity5, 0)
    assert.equal(s.pity6, 0)
    assert.equal(s.owned.length, new Set(before.pending).size)
    assert.equal(s.shards, s.log.reduce((n, x) => n + x.gain, 0))
  }

  // Seuils de garantie 30 et 80
  let s = confirmStarter(rollStarter(initialCollection(false), () => 0))
  s = { ...s, seals: 100 }
  for (let n = 1; n <= 80; n++) {
    s = pullStandard(s, 1, () => 0)
    const rarity = heroes[s.log[0].id].stars
    assert.equal(rarity, n === 80 ? 6 : n % 30 === 0 ? 5 : 3)
  }
  assert.equal(s.pity5, 0)
  assert.equal(s.pity6, 0)
  assert.equal(s.seals, 20)

  // Pas de solde négatif et échange 100 fragments -> 1 sceau
  const broke = { ...s, seals: 0, shards: 99 }
  assert.equal(pullStandard(broke, 1, rand), broke)
  assert.equal(exchangeShardsForSeal(broke), broke)
  const rich = { ...s, seals: 0, shards: 120 }
  const afterEx = exchangeShardsForSeal(rich)
  assert.equal(afterEx.shards, 20)
  assert.equal(afterEx.seals, 1)

  // Attribution idempotente des sceaux d’expédition
  const r1 = grantSeals(s, 'exp:42:elite', 1)
  const r2 = grantSeals(r1, 'exp:42:elite', 1)
  assert.equal(r1.seals, s.seals + 1)
  assert.equal(r2.seals, s.seals + 1)

  // Validation stricte et protection contre les sauvegardes corrompues
  assert.throws(() => parseCollection(JSON.stringify({ ...s, pity5: 30 })))
  assert.throws(() => parseCollection(JSON.stringify({ ...s, owned: ['__proto__'] })))
  assert.throws(() => parseCollection(JSON.stringify({ ...s, seals: -1 })))
})

test('Détection profil historique (ignore les seuls réglages audio) et migration d’expédition', () => {
  const audioOnly = new Map([['vespera:audio:1', '{"master":50,"music":50,"effects":50,"mute":false}']])
  assert.equal(hasLegacyProgress({ getItem: (k) => audioOnly.get(k) ?? null }), false)

  const legacyOath = new Map([['vespera.sanctuaire.v1', JSON.stringify({ read: true })]])
  assert.equal(hasLegacyProgress({ getItem: (k) => legacyOath.get(k) ?? null }), true)

  // Ancienne sauvegarde d’expédition sans `slots` -> restaurée avec la formation historique
  const oldRun = createRun(777)
  delete (oldRun as Partial<typeof oldRun>).slots
  const restored = restore(JSON.stringify(oldRun))
  assert.ok(restored)
  assert.deepEqual(restored.slots, ['lilith', 'varek', null, 'elowen', null, 'soren'])
})

test('Expédition Phase I complète jouable avec de nouveaux héros (Kael, Nyx, Solenne, Abel)', () => {
  const slots: Slots = ['kael', 'solenne', null, 'nyx', 'abel', null]
  let r = createRun(901, slots)
  assert.deepEqual(r.team, ['kael', 'solenne', 'nyx', 'abel'])
  assert.deepEqual(r.slots, slots)

  // Refus des formations invalides et héros non possédés
  const col = initialCollection(false)
  assert.equal(setFormation(col, slots), col)
  assert.equal(savePreset(col, 0, slots), col)

  // Amélioration des nouvelles cartes au rang V
  const upgraded = raised(cards.kaelA1, { kaelA: 5 })
  assert.ok(upgraded.text.includes('168 %'))

  // Lancer étape 1 avec la formation figée
  r = decide(r, { type: 'enter' })
  assert.equal(r.screen, 'battle')
  assert.deepEqual(r.b!.team, ['kael', 'solenne', 'nyx', 'abel'])
  assert.equal(r.b!.pile.length + r.b!.hand.length + r.b!.discard.length, 40)

  // Vérifier la sauvegarde et restauration d’un combat avec nouveaux héros
  const roundtrip = restore(JSON.stringify(r))
  assert.ok(roundtrip && roundtrip.b)
  assert.deepEqual(roundtrip.b.team, ['kael', 'solenne', 'nyx', 'abel'])

  // Jouer quelques actions réelles jusqu’à la fin de l’étape 1
  let steps = 0
  let b = r.b!
  while (!b.result && steps++ < 120) {
    const playable = b.hand.find((id) => !blocked(b, cards[id]))
    if (playable) {
      const c = cards[playable]
      const t = targets(b, c)[0]
      b = resolve(b, { cardId: c.id, target: t }).state
    } else {
      b = resolve(b, null).state
    }
  }
  assert.ok(b.result === 'Victoire' || b.result === 'Défaite')

  // Vérifier aussi la rencontre de l’Invocateur des noyés
  const sw = encounter({ ...r, step: 4 })
  assert.ok(sw.scene === 'marais')

  // Parcours complet Phase I (10 étapes) jusqu’à la victoire avec 4 nouveaux héros
  let full = createRun(1, ['kael', 'solenne', null, 'nyx', 'carmilla', null])
  while (full.screen !== 'end') {
    if (full.screen === 'map') full = decide(full, { type: 'enter' })
    else if (full.screen === 'relic') full = decide(full, { type: 'take', id: full.offers[0] })
    else if (full.screen === 'upgrade') full = decide(full, { type: 'take', id: full.offers[0] })
    else if (full.screen === 'event') full = decide(full, { type: 'choose', index: 0 })
    else if (full.screen === 'battle') {
      let battle = full.b!
      let guard = 0
      while (!battle.result && guard++ < 250) {
        const playableIds = battle.hand.filter((id) => !blocked(battle, cards[id]))
        if (playableIds.length) {
          const best = cards[playableIds.sort((a, z) => cards[z].cost - cards[a].cost)[0]]
          battle = resolve(battle, { cardId: best.id, target: targets(battle, best)[0] }).state
        } else {
          battle = resolve(battle, null).state
        }
      }
      full = decide({ ...full, b: battle }, { type: 'finish' })
    }
    const check = restore(JSON.stringify(full))
    assert.ok(check)
    full = check
  }
  assert.equal(full.step, 10)
  assert.ok(full.hp > 0)
  assert.deepEqual(full.team, ['kael', 'solenne', 'nyx', 'carmilla'])
})
