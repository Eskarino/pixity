import { beforeAll, describe, expect, it } from 'vitest'
import { Ambiance } from '@/moteur/ambiance'
import { genererVille, reglerFoule, type Galeries } from '@/moteur/generateur'
import type { Monde } from '@/moteur/monde'
import { chargerBibliotheque, METEOS, MOMENTS } from '@/moteur/registre'
import { SOL, VOIE, type ApparenceDessinee, type DefTruc } from '@/moteur/types'

let trucs: DefTruc[]
beforeAll(async () => { trucs = (await chargerBibliotheque()).trucs })
const ville = (graine: number, galeries: Galeries = 'quelques', foule = 2) => genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), galeries, foule)
const passer = (m: Monde, s: number, chaquePas?: () => void) => { for (let i = 0; i < s * 60; i++) { m.pas(); chaquePas?.() } }
const des = (m: Monde, id: string) => m.entites.filter((e) => e.truc.id === id)

describe('bars', () => {
  it('un ascenseur monte à chaque rooftop, et les tabourets y servent', () => {
    let pris = 0, total = 0
    for (const graine of [1, 2, 3, 42]) {
      const m = ville(graine), bars = des(m, 'bar-rooftop')
      for (const b of bars) {
        const immeuble = m.entites.find((e) => e.moi.ascenseur && e.x < b.x + b.taille.l && e.x + e.taille.l > b.x)!
        expect(immeuble).toBeDefined()
        expect(immeuble.moi.escalier).toBe(false)
      }
      const places = m.offres.filter((o) => bars.includes(o.proprio) && o.def.service === 'verre')
      for (let s = 0; s < 240; s++) { passer(m, 1); for (const o of places) { total++; if ([...o.occupants].some((e) => e.utilise)) pris++ } }
    }
    expect(pris / total).toBeGreaterThan(0.1)
  }, 60000)
  it('des voisins trinquent, tournés l’un vers l’autre', () => {
    const m = ville(42), paires = new Set<string>()
    let n = 0, avant = new Set<unknown>()
    passer(m, 240, () => {
      const ici = new Set<unknown>()
      for (const e of m.entites) if (e.geste) {
        const b = e.geste.avec
        ici.add(e)
        if (!avant.has(e)) n++
        if (b.geste?.avec !== e && e.geste.reste > 0.05) throw new Error('trinque tout seul')
        if (Math.sign(m.reseau.ecart(e.x, b.x)) !== e.dir) throw new Error('dos à dos')
        paires.add([e.id, b.id].sort().join())
      }
      avant = ici
    })
    expect(paires.size).toBeGreaterThan(3)
  }, 60000)
})

it('certains fument en regardant la vue, jamais les autres', () => {
  let fument = 0, regardent = 0
  for (const graine of [1, 42]) {
    const m = ville(graine), vus = new Map<number, string>()
    passer(m, 240, () => {
      for (const e of m.entites) if (e.utilise && e.cible!.def.service === 'point-de-vue') {
        if (e.pose === 'fumer' && !e.moi.fumeur) throw new Error('ne fume pas')
        if (e.y > SOL - 60) throw new Error('pas sur un toit')
        vus.set(e.id, vus.get(e.id) === 'fumer' ? 'fumer' : e.pose)
      }
    })
    regardent += vus.size
    fument += [...vus.values()].filter((p) => p === 'fumer').length
  }
  expect(fument).toBeGreaterThan(0)
  expect(fument / regardent).toBeLessThan(0.4)
}, 60000)

it('le musicien joue toujours, et des passants s’arrêtent pour l’écouter', () => {
  let avec = 0
  for (let graine = 1; graine <= 8; graine++) for (const g of ['aucune', 'beaucoup'] as const) avec += Number(des(ville(graine, g), 'musicien').length > 0)
  expect(avec).toBeGreaterThan(12)
  const m = ville(42)
  let max = 0
  passer(m, 120, () => {
    max = Math.max(max, m.entites.filter((e) => e.utilise && e.cible!.def.service === 'spectacle').length)
    for (const e of des(m, 'musicien')) if (e.pose !== 'gratter') throw new Error('il ne joue plus')
  })
  expect(max).toBeGreaterThan(1)
}, 60000)

it('le métro roule droit, sur sa voie, et fait le tour de la ville', () => {
  const m = ville(7), [metro] = des(m, 'metro')
  let chemin = 0, x = metro!.x
  passer(m, 50, () => { chemin += Math.abs(m.reseau.ecart(x, metro!.x)); x = metro!.x; if (metro!.y !== VOIE) throw new Error('déraille') })
  expect(chemin).toBeGreaterThan(m.largeur)
})

it('chaque chien suit son maître partout, et repart s’il le perd', () => {
  const m = ville(42), chiens = () => des(m, 'chien')
  expect(chiens().length).toBeGreaterThan(2)
  let loin = 0, total = 0, sert = 0
  passer(m, 240, () => {
    for (const e of chiens()) {
      if (e.partant) continue
      const c = e.meneur
      if (!c) throw new Error('chien perdu')
      total++
      if (c.utilise) sert++
      if (Math.hypot(m.reseau.ecart(e.x, c.x), e.y - c.y) > 50) loin++
    }
  })
  expect(loin / total).toBeLessThan(0.05)
  expect(sert).toBeGreaterThan(0)
  for (const foule of [0.5, 5, 1]) {
    reglerFoule(m, trucs, foule)
    passer(m, 10)
    expect(chiens().length).toBeGreaterThan(2)
    for (const e of chiens()) { expect(e.meneur).not.toBeNull(); expect(m.entites).toContain(e.meneur) }
  }
}, 60000)

it('le feu d’artifice attend une nuit claire, et la foule lève la tête sans quitter sa table', () => {
  const feu = trucs.find((t) => t.id === 'feu-artifice')!, vite = trucs.map((t) => (t === feu ? { ...t, apparition: { ...t.apparition, toutesLes: [20, 20] as [number, number] } } : t))
  const essai = (moment: string, meteo: string) => {
    const m = genererVille(42, vite, new Ambiance(MOMENTS, METEOS, moment, meteo), 'quelques', 2)
    let vu = 0, admirent = 0
    passer(m, 60, () => {
      vu = Math.max(vu, des(m, 'feu-artifice').length)
      admirent = Math.max(admirent, m.entites.filter((e) => e.pose === 'admirer').length)
      for (const e of m.entites) if (e.pose === 'admirer' && e.lieu && (e.meneur ? ['ascenseur'] : ['ascenseur', 'escalier']).includes(m.reseau.aretes[e.lieu.arete]!.type)) throw new Error('arrêté dans l’escalier')
    })
    return { vu, admirent }
  }
  for (const [moment, meteo] of [['jour', 'beau'], ['nuit', 'pluie']] as const) expect(essai(moment, meteo)).toEqual({ vu: 0, admirent: 0 })
  const r = essai('nuit', 'beau')
  expect(r.vu).toBe(1)
  expect(r.admirent).toBeGreaterThan(20)
}, 60000)

describe('atelier', () => {
  it('il y en a un seul par ville, toujours en étage, avec sa couturière et un ou deux chats', () => {
    const chats = new Set<number>()
    for (let graine = 1; graine <= 30; graine++) for (const g of ['aucune', 'quelques', 'beaucoup'] as const) {
      const m = ville(graine, g), ateliers = des(m, 'atelier')
      expect(ateliers.length).toBe(1)
      expect(des(m, 'couturiere')[0]!.y).toBeLessThanOrEqual(SOL - 50)
      expect(des(m, 'couturiere').length).toBe(1)
      chats.add(des(m, 'chat-de-boutique').length)
    }
    expect([...chats].sort()).toEqual([1, 2])
  }, 120000)
  it('ils n’en sortent jamais, et elle passe d’un ouvrage à l’autre', () => {
    const m = ville(42), [atelier] = des(m, 'atelier'), poses = new Set<string>(), siestes = new Set<string>()
    const { x, l } = atelier!.moi.boutique
    passer(m, 240, () => {
      for (const e of [...des(m, 'couturiere'), ...des(m, 'chat-de-boutique')]) {
        const dx = m.reseau.ecart(atelier!.x, e.x)
        if (dx < x || dx > x + l || e.y > atelier!.y - 50 || e.y < atelier!.y - 65) throw new Error(`${e.truc.id} est sorti en ${dx},${e.y}`)
        ;(e.truc.id === 'couturiere' ? poses : siestes).add(e.utilise ? e.pose : '')
      }
    })
    for (const p of ['coudre', 'epingler', 'couper']) expect([...poses]).toContain(p)
    expect([...siestes]).toContain('dormir')
  }, 60000)
  it('ses boucles d’oreilles ne se voient que du côté gauche, dans les trois styles', () => {
    const e = des(ville(42), 'couturiere')[0]!, a = e.truc.apparence as ApparenceDessinee<any>
    expect(a.styles!.length).toBe(3)
    for (const { id } of a.styles!) for (const [pose, { images = 1 }] of Object.entries(a.poses!)) for (let image = 0; image < images; image++) {
      const compter = (sens: 1 | -1, moi: any) => {
        let n = 0
        const p = new Proxy({}, { get: () => () => { n++ } })
        a.dessiner(p as any, moi, { pose, image, marques: new Set(), style: id, sens })
        return n
      }
      expect(compter(-1, e.moi) - compter(1, e.moi)).toBe(e.moi.boucles.length)
    }
  })
})

it('toucher quelqu’un le fait parler un instant, sans changer l’histoire de la ville', () => {
  const [a, b] = [ville(42), ville(42)], elle = des(a, 'couturiere')[0]!, muet = des(a, 'distributeur')[0]!
  a.toucher(elle); a.toucher(muet)
  expect(elle.parole?.texte).toBe('lolz')
  expect(muet.parole).toBeNull()
  passer(a, 1); passer(b, 1)
  expect(elle.parole).not.toBeNull()
  passer(a, 30); passer(b, 30)
  expect(elle.parole).toBeNull()
  const vies = (m: Monde) => JSON.stringify(m.entites.map((e) => [e.truc.id, e.x, e.y, e.etat]))
  expect(vies(a)).toBe(vies(b))
}, 60000)

describe('grotte', () => {
  const HABITANTS = { atelier: ['couturiere', 'chat-de-boutique'], grotte: ['bidouilleur'] }
  it('une par ville, au dernier étage, et chacun vit chez soi', () => {
    for (let graine = 1; graine <= 30; graine++) for (const g of ['aucune', 'quelques', 'beaucoup'] as const) {
      const m = ville(graine, g)
      for (const [id, siens] of Object.entries(HABITANTS)) {
        const chez = des(m, id)
        expect(chez.length).toBe(1)
        for (const h of siens) {
          expect(des(m, h).length).toBeGreaterThan(0)
          for (const e of des(m, h)) { const dx = m.reseau.ecart(chez[0]!.x, e.x); expect(dx > 0 && dx < chez[0]!.taille.l).toBe(true) }
        }
      }
      const [grotte] = des(m, 'grotte'), { moi } = grotte!
      expect(moi.etages.at(-1).baies).toEqual([])
      expect(des(m, 'robot-en-chantier').length).toBe(1)
    }
  }, 120000)
  it('la nuit il code sans vraie sieste, le jour il dort', () => {
    const dormir = (moment: string) => {
      const m = genererVille(42, trucs, new Ambiance(MOMENTS, METEOS, moment, 'beau'), 'quelques', 2), [lui] = des(m, 'bidouilleur')
      const poses: Record<string, number> = {}
      passer(m, 600, () => { if (lui!.utilise) poses[lui!.pose] = (poses[lui!.pose] ?? 0) + 1 })
      for (const p of ['taper', 'souder', 'cafe']) expect(Object.keys(poses)).toContain(p)
      return (poses.affale ?? 0) / (600 * 60)
    }
    const jour = dormir('jour'), nuit = dormir('nuit')
    expect(jour).toBeGreaterThan(0.15)
    expect(nuit).toBeLessThan(jour / 2)
  }, 120000)
  it('toucher le robot le fait grésiller, puis il se calme', () => {
    const m = ville(42), robot = des(m, 'robot-en-chantier')[0]!, dits: string[] = []
    for (let i = 0; i < 3; i++) { m.toucher(robot); passer(m, 0.5); dits.push(robot.parole!.texte); expect(robot.pose).toBe('gresiller') }
    expect(dits).toEqual(['beep?', 'bzzt', 'beep?'])
    passer(m, 3)
    expect(robot.pose).toBe('veiller')
  })
})
