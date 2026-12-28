import { beforeAll, describe, expect, it } from 'vitest'
import { Ambiance, courseSoleil } from '@/moteur/ambiance'
import { genererVille, reglerFoule, relief } from '@/moteur/generateur'
import type { Monde } from '@/moteur/monde'
import { chargerBibliotheque, METEOS, MOMENTS, verifierTruc } from '@/moteur/registre'
import { definirTruc, GALERIE, LARGEUR_MAX, SOL, type ApparenceDessinee, type DefTruc } from '@/moteur/types'

let trucs: DefTruc[]
beforeAll(async () => {
  const b = await chargerBibliotheque()
  expect(b.erreurs).toEqual([])
  trucs = b.trucs
})

const ville = (graine: number, liste = trucs, meteo = 'beau') => genererVille(graine, liste, new Ambiance(MOMENTS, METEOS, 'nuit', meteo))
const portrait = (m: Monde) => JSON.stringify(m.entites.map((e) => [e.truc.id, e.x, e.y, e.etat, e.moi]))
const passer = (m: Monde, s: number, chaquePas?: () => void) => { for (let i = 0; i < s * 60; i++) { m.pas(); chaquePas?.() } }

const minimal = (d: Partial<DefTruc>): DefTruc =>
  definirTruc({ id: 'essai', nom: 'Essai', categorie: 'decor', apparition: { ou: ['trottoir'], frequence: 3 }, taille: { l: 10, h: 10 }, apparence: { dessiner() {} }, ...d })

describe('graine', () => {
  it('redonne la même ville, et le même déroulement', () => {
    const [a, b] = [ville(42), ville(42)]
    expect(portrait(a)).toBe(portrait(b))
    passer(a, 30); passer(b, 30)
    expect(portrait(a)).toBe(portrait(b))
  })
  it('change la ville quand elle change', () => expect(portrait(ville(1))).not.toBe(portrait(ville(2))))
  it('ajouter un bâtiment ne modifie que les parcelles remportées, et parfois leurs voisines', () => {
    const modele = trucs.find((t) => t.id === 'ramen')!
    const bats = (m: Monde) => m.entites.filter((e) => e.truc.categorie === 'batiment').map((e) => JSON.stringify([e.x, e.truc.id, e.moi]))
    const nouveau = { ...modele, id: 'nouveau', apparition: { ...modele.apparition, frequence: 0.3 } }
    let gagnees = 0
    for (let graine = 5; graine <= 10; graine++) {
      const avant = bats(ville(graine)), apres = bats(ville(graine, [...trucs, nouveau])), n = apres.length
      expect(n).toBe(avant.length)
      // Deux identiques ne se touchent pas : un voisin peut céder ou reprendre sa place, et décaler le suivant. Jamais plus loin, et rien ailleurs.
      const gagne = (i: number) => apres[(i + n) % n]!.includes('"nouveau"'), change = (i: number) => apres[(i + n) % n] !== avant[(i + n) % n]
      const relie = (i: number, pas: number) => { for (let k = 1; k <= 3 && change(i + k * pas); k++) if (gagne(i + k * pas)) return true; return false }
      for (let i = 0; i < n; i++) { if (gagne(i)) gagnees++; else if (change(i)) expect(relie(i, 1) || relie(i, -1), `ville ${graine}, parcelle ${i}`).toBe(true) }
    }
    expect(gagnees).toBeGreaterThan(2)
  })
})

describe('vie de la ville', () => {
  it('chacun trouve ses services, sans dépasser les places ni se perdre', () => {
    const vus = new Set<string>()
    for (const graine of [3, 1798]) {
      const m = ville(graine)
      passer(m, 240, () => {
        for (const o of m.offres) if (o.occupants.size > (o.def.places ?? 1)) throw new Error('place prise deux fois')
        for (const e of m.entites) {
          if (!Number.isFinite(e.x + e.y) || e.y < -30 || e.y > 300) throw new Error(`${e.truc.id} perdu en ${e.x},${e.y}`)
          if (e.utilise) vus.add(`${e.truc.id}:${e.cible!.def.service}`)
        }
      })
    }
    for (const attendu of ['passant:repas', 'passant:jeu', 'passant:achats', 'passant:verre', 'passant:logement', 'passant:point-de-vue', 'chat:perchoir', 'chat:gamelle', 'chat:compagnie', 'voiture-volante:stationnement'])
      expect([...vus]).toContain(attendu)
  })
  it('la ville fait environ 26 immeubles avant de boucler', () => {
    for (const graine of [1, 42, 1798]) {
      const n = ville(graine).entites.filter((e) => e.truc.categorie === 'batiment').length
      expect(n).toBeGreaterThan(22)
      expect(n).toBeLessThan(30)
    }
  })
  it('chaque ville a un à trois bars en rooftop, où l’on monte boire un verre', () => {
    let combien = 0
    for (let graine = 1; graine <= 8; graine++) {
      const galeries = graine % 2 ? 'aucune' : 'beaucoup'
      const m = genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), galeries), bars = m.entites.filter((e) => e.truc.id === 'bar-rooftop')
      expect(bars.length).toBeGreaterThanOrEqual(1)
      expect(bars.length).toBeLessThanOrEqual(3)
      combien += bars.length
      const trajets = m.reseau.explorer(m.reseau.plusProche(0, SOL, ['trottoir'])!, ['trottoir', 'escalier', 'toit', 'ascenseur'])
      for (const o of m.offres) if (bars.includes(o.proprio)) {
        const p = m.positionOffre(o), acces = m.reseau.plusProche(p.x, p.y, ['trottoir', 'escalier', 'toit', 'ascenseur'])!
        expect(Math.abs(m.reseau.position(acces).y - p.y)).toBeLessThan(2)
        expect(trajets.coutVers(acces)).toBeLessThan(Infinity)
      }
    }
    expect(combien / 8).toBeLessThan(2)
    const m = ville(42), clients = new Set()
    passer(m, 90, () => { for (const e of m.entites) if (e.utilise && e.cible!.proprio.truc.id === 'bar-rooftop') clients.add(e) })
    expect(clients.size).toBeGreaterThan(0)
  })
  it('personne ne se téléporte', () => {
    const m = ville(5)
    const avant = new Map(m.entites.map((e) => [e, [e.x, e.y]]))
    passer(m, 60, () => {
      for (const e of m.entites) {
        const p = avant.get(e)
        if (p && Math.hypot(m.reseau.ecart(p[0]!, e.x), e.y - p[1]!) > 3) throw new Error(`${e.truc.id} saute de ${p} à ${e.x},${e.y} (${e.etat})`)
        avant.set(e, [e.x, e.y])
      }
    })
  })
  it('la pluie fait sortir des parapluies ou presser le pas, puis tout redevient normal', () => {
    const m = ville(11)
    const passants = m.entites.filter((e) => e.truc.id === 'passant')
    m.ambiance.choisirMeteo('pluie')
    passer(m, 12)
    const abrites = passants.filter((e) => e.marques.has('parapluie'))
    expect(abrites.length).toBeGreaterThan(passants.length * 0.3)
    expect(abrites.length).toBeLessThan(passants.length)
    for (const e of passants) expect(e.allure > 1).toBe(!e.marques.has('parapluie'))
    m.ambiance.choisirMeteo('beau')
    passer(m, 12)
    for (const e of passants) { expect(e.marques.size).toBe(0); expect(e.allure).toBe(1) }
  })
})

describe('heure, sauts et profondeur', () => {
  it('la foule se règle en direct, et chacun libère sa place en partant', () => {
    const m = ville(42), passants = () => m.entites.filter((e) => e.truc.id === 'passant').length, chats = () => m.entites.filter((e) => e.truc.id === 'chat').length
    const base = passants(), betes = chats()
    for (const foule of [5, 0.5, 3, 1]) {
      reglerFoule(m, trucs, foule)
      passer(m, 20)
      expect(passants()).toBe(Math.round(base * foule))
      expect(chats()).toBe(betes)
      for (const o of m.offres) for (const e of o.occupants) expect(m.entites).toContain(e)
    }
    expect(genererVille(42, trucs, new Ambiance(MOMENTS, METEOS), 'aucune', 5).entites.filter((e) => e.truc.id === 'passant').length).toBe(base * 5)
  })

  it('ceux qui sont à deux restent ensemble et profitent des mêmes endroits', () => {
    const m = ville(42), duos = m.entites.filter((e) => e.meneur)
    expect(duos.length).toBeGreaterThan(2)
    let loin = 0, total = 0, ensemble = 0
    passer(m, 240, () => {
      for (const e of duos) {
        const c = e.meneur!
        total++
        if (Math.hypot(m.reseau.ecart(e.x, c.x), e.y - c.y) > 50) loin++
        if (e.utilise && c.utilise) { ensemble++; if (e.cible!.proprio !== c.cible!.proprio) throw new Error('chacun de son côté') }
      }
    })
    expect(loin / total).toBeLessThan(0.05)
    expect(ensemble).toBeGreaterThan(0)
  })
  it('des connaissances qui se croisent discutent face à face, puis repartent', () => {
    const m = ville(42), paires = new Set<string>()
    passer(m, 240, () => {
      for (const e of m.entites) if (e.bavarde) {
        const b = e.bavarde.avec
        if (b.bavarde?.avec !== e || Math.abs(m.reseau.ecart(e.x, b.x)) > 40) throw new Error('parle tout seul')
        paires.add([e.id, b.id].sort().join())
      }
    })
    expect(paires.size).toBeGreaterThan(1)
    expect(m.entites.filter((e) => e.bavarde).length).toBeLessThan(20)
  })

  it('un truc à espacement régulier fait tout le tour de la ville', () => {
    for (const graine of [1, 7, 42, 1798]) {
      const m = ville(graine, [...trucs, minimal({ id: 'borne', apparition: { ou: ['trottoir'], frequence: 0, espacement: 125 } })]), xs = m.entites.filter((e) => e.truc.id === 'borne').map((e) => e.x).sort((p, q) => p - q)
      expect(xs.length).toBeGreaterThan(8)
      xs.forEach((x, i) => { const d = (xs[(i + 1) % xs.length]! - x + m.largeur) % m.largeur; expect(d).toBeGreaterThan(90); expect(d).toBeLessThan(165) })
    }
  })

  it('les distributeurs ne se chevauchent pas, ne bouchent aucun service, et servent', () => {
    let servis = 0
    for (const graine of [3, 42, 1798]) {
      const m = ville(graine), machines = m.entites.filter((e) => e.truc.id === 'distributeur')
      expect(machines.length).toBeGreaterThan(0)
      for (const e of machines) {
        const libre = (x: number, marge: number) => Math.abs(m.reseau.ecart(e.x + e.taille.l / 2, x)) >= e.taille.l / 2 + marge
        for (const o of m.offres) {
          if (!o.proprio.fixe || o.proprio === e) continue
          const p = m.positionOffre(o)
          if (Math.abs(p.y - e.y) < 20) expect(libre(p.x, 7)).toBe(true)
        }
        for (const v of machines) if (v !== e) expect(libre(v.x, 0) && libre(v.x + v.taille.l, 0)).toBe(true)
      }
      passer(m, 90, () => { if (m.entites.some((e) => e.utilise && e.cible!.proprio.truc.id === 'distributeur')) servis++ })
    }
    expect(servis).toBeGreaterThan(0)
  })
  it('les câbles pendent entre deux accroches, sans être trop longs ni toucher les vitrines', () => {
    for (const graine of [1, 42, 1798]) for (const galeries of ['aucune', 'beaucoup'] as const) {
      const m = genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), galeries)
      const batiments = m.entites.filter((e) => e.truc.categorie === 'batiment')
      const cables = m.entites.filter((e) => e.truc.apparition.tendu)
      expect(cables.length).toBeGreaterThan(3)
      for (const c of cables) {
        const { l, y1, y2, fleche, longueur } = c.moi, haut = c.y - c.taille.h
        const proprios = [[c.x, haut + y1], [c.x + l, haut + y2]].map(([x, y]) => batiments.find((b) =>
          b.truc.accroches!(b.moi).some((a) => Math.abs(m.reseau.ecart(b.x + a.x, x!)) < 0.01 && Math.abs(b.y - b.taille.h + a.y - y!) < 0.01)))
        expect(proprios[0]).toBeDefined()
        expect(proprios[1]).toBeDefined()
        expect(proprios[0]).not.toBe(proprios[1])
        expect(fleche).toBeGreaterThan(0)
        expect(longueur).toBeLessThan(Math.hypot(l, y2 - y1) * 1.1)
        for (const b of batiments) if (m.reseau.ecart(c.x, b.x) < l && m.reseau.ecart(c.x, b.x) + b.taille.l > 0) expect(c.y).toBeLessThan(b.y - 55)
      }
    }
  })
  it('personne ne marche sur place, même sur un balcon sans accès', () => {
    for (const graine of [1, 42]) {
      const m = ville(graine), arret = new Map<number, number>(), avant = new Map<number, [number, number]>(), chats = new Map<number, Set<string>>()
      passer(m, 240, () => {
        for (const e of m.entites) {
          if (!e.lieu) continue
          const p = avant.get(e.id), bouge = !p || Math.hypot(m.reseau.ecart(p[0], e.x), p[1] - e.y) > 0.01
          avant.set(e.id, [e.x, e.y])
          const n = !bouge && (e.pose === 'marcher' || e.pose === 'courir') ? (arret.get(e.id) ?? 0) + 1 : 0
          arret.set(e.id, n)
          if (n > 20) throw new Error(`${e.truc.id} marche sur place (${e.etat})`)
          if (e.truc.id === 'chat') chats.set(e.id, (chats.get(e.id) ?? new Set()).add(e.etat))
        }
      })
      // Aucun chat ne reste figé dans le même état.
      for (const etats of chats.values()) expect(etats.size).toBeGreaterThan(1)
    }
  })
  it('en cycle, chaque temps revient selon sa chance', () => {
    const a = new Ambiance(MOMENTS, METEOS), vu: Record<string, number> = {}, n = 60 * 60 * 200
    for (let i = 0; i < 600; i++) a.avancer(1)
    expect(a.meteo.id).toBe('beau') // sans cycle, rien ne change
    a.cycleMeteo = true
    for (let i = 0; i < n; i++) { a.avancer(1); vu[a.meteo.id] = (vu[a.meteo.id] ?? 0) + 1 }
    const total = METEOS.reduce((s, m) => s + m.chance, 0)
    for (const m of METEOS) expect(Math.abs((vu[m.id] ?? 0) / n - m.chance / total)).toBeLessThan(0.02)
  })

  it('le soleil se lève, monte puis se couche, et le cycle fait le tour des moments', () => {
    const [matin, midi, soir] = [7, 13, 19].map(courseSoleil) as [number, number, number][]
    expect(matin[0]).toBeLessThan(midi[0]); expect(midi[0]).toBeLessThan(soir[0])
    expect(midi[1]).toBeLessThan(matin[1]); expect(midi[1]).toBeLessThan(soir[1])
    expect(courseSoleil(1)[2]).toBe(0)
    const a = new Ambiance(MOMENTS, METEOS, 'aube'), vus: string[] = []
    a.cycle = true
    for (let i = 0; i < 240 * 60; i++) { a.avancer(1 / 60); if (vus.at(-1) !== a.moment.id) vus.push(a.moment.id) }
    expect(vus).toEqual(['aube', 'jour', 'crepuscule', 'nuit', 'aube'])
    for (const m of MOMENTS) { a.cycle = false; a.choisirMoment(m.id); for (let i = 0; i < 400; i++) a.avancer(1 / 60); expect([a.moment.id, a.heure]).toEqual([m.id, m.heure]) }
  })
  it('le chat saute en parabole et ne reste jamais suspendu', () => {
    const m = ville(12), chats = m.entites.filter((e) => e.truc.id === 'chat')
    let bonds = 0
    passer(m, 240, () => {
      for (const e of chats) {
        const a = m.reseau.aretes[e.lieu!.arete]!
        if (a.type !== 'saut') continue
        if (e.etat === 'assis') throw new Error('assis en plein saut')
        const t = e.lieu!.d / a.long
        if (t > 0.45 && t < 0.55 && e.y < m.reseau.position(e.lieu!).y + e.dy - 4) bonds++
      }
    })
    expect(bonds).toBeGreaterThan(0)
  })
  it('les voitures proches sont grandes, et seules elles se garent', () => {
    const m = ville(3), v = m.entites.filter((e) => e.truc.id === 'voiture-volante')
    const l = (plan: string) => v.filter((e) => e.plan === plan).map((e) => e.taille.l)
    expect(new Set(l('rue'))).toEqual(new Set([54]))
    expect(new Set(l('ciel-moyen'))).toEqual(new Set([28]))
    expect(new Set(l('ciel-lointain'))).toEqual(new Set([14]))
    passer(m, 200, () => { for (const e of v) if (e.cible && e.plan !== 'rue') throw new Error('garée depuis le lointain') })
  })
})

describe('galeries', () => {
  const HAUT = SOL - GALERIE
  it('ajoutent des boutiques en hauteur sans changer les bâtiments voisins', () => {
    const bats = (m: Monde, y: number) => m.entites.filter((e) => e.truc.categorie === 'batiment' && e.y === y)
    for (const graine of [1, 21, 1798]) {
      const m = genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), 'quelques'), simple = bats(ville(graine), SOL).map((e) => JSON.stringify([e.x, e.truc.id, e.moi]))
      const socles = bats(m, SOL).filter((e) => e.taille.h === GALERIE)
      expect(socles.length).toBeGreaterThan(1)
      expect(bats(m, HAUT).map((e) => e.x)).toEqual(socles.map((e) => e.x))
      for (const e of bats(m, SOL)) if (!socles.includes(e)) expect(simple).toContain(JSON.stringify([e.x, e.truc.id, e.moi]))
    }
  })
  it('montent et descendent d’un seul niveau à la fois, même là où la ville boucle', () => {
    for (const galeries of ['quelques', 'beaucoup'] as const) {
      let doubles = 0
      for (let graine = 1; graine <= 300; graine++) {
        const r = relief(graine, 26, galeries)
        expect(r.length).toBe(26)
        r.forEach((v, i) => expect(Math.abs(v - r[(i + 1) % 26]!)).toBeLessThanOrEqual(1))
        expect(r).toContain(0)
        expect(r).toContain(1)
        if (r.includes(2)) doubles++
      }
      expect(doubles).toBeGreaterThan(100)
    }
    expect(new Set(relief(1, 26, 'aucune'))).toEqual(new Set([0]))
  })
  it('rien de posé n’est assez large pour disparaître avant d’être sorti de l’écran', () => {
    for (const graine of [1, 7, 42, 1798]) {
      const m = genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), 'beaucoup')
      for (const e of m.entites) if (e.fixe) expect(e.taille.l).toBeLessThanOrEqual(LARGEUR_MAX)
    }
  })
  it('sur deux niveaux, on monte jusqu’en haut, et les boutiques y ont des clients', () => {
    const m = genererVille(3, trucs, new Ambiance(MOMENTS, METEOS), 'beaucoup'), sommet = SOL - 2 * GALERIE
    const clients = new Set(), montes = new Set(), enRue = new Set(m.entites.filter((e) => e.truc.id === 'passant' && e.y >= SOL))
    passer(m, 240, () => {
      for (const e of m.entites) {
        if (e.truc.id !== 'passant' || !e.lieu) continue
        if (e.utilise && e.cible!.proprio.y === sommet) clients.add(e)
        if (enRue.has(e) && m.reseau.aretes[e.lieu.arete]!.type === 'trottoir' && Math.abs(m.reseau.position(e.lieu).y - sommet) < 1) montes.add(e)
      }
    })
    expect(clients.size).toBeGreaterThan(1)
    expect(montes.size).toBeGreaterThan(0)
  })
  it('sont accessibles depuis la rue, et fréquentées', () => {
    for (const [graine, galeries] of [[3, 'quelques'], [21, 'beaucoup']] as const) {
      const m = genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), galeries)
      const passant = trucs.find((t) => t.id === 'passant')!, types = (passant.deplacement as unknown as { emprunte: never[] }).emprunte
      const trajets = m.reseau.explorer(m.reseau.plusProche(0, SOL, ['trottoir'])!, types)
      m.reseau.aretes.forEach((a, arete) => { if (a.profondeur) expect(trajets.coutVers({ arete, d: 0 })).toBeLessThan(Infinity) })
      const clients = new Set(), montes = new Set(), rue = new Set(m.entites.filter((e) => e.truc === passant && e.y >= SOL))
      passer(m, 240, () => {
        for (const e of m.entites) {
          if (e.truc !== passant || !e.lieu) continue
          if (e.utilise && e.cible!.proprio.y === HAUT && e.cible!.proprio.truc.categorie === 'batiment') clients.add(e)
          const a = m.reseau.aretes[e.lieu.arete]!
          if (a.profondeur && rue.has(e)) montes.add(e)
          if (a.profondeur && e.etat === 'flaner' && e.tEtat > 0.1 && !e.attente && (e.z <= 5 || e.z >= 7) && e.dy >= 0) throw new Error(`mal placé sur la galerie : z ${e.z}`)
        }
      })
      expect(clients.size).toBeGreaterThan(2)
      expect(montes.size).toBeGreaterThan(2)
    }
  })
})

describe('styles', () => {
  it('chaque style dessine toutes les poses des passants, différemment, avec des couleurs et des positions valides', () => {
    const passants = ville(42).entites.filter((e) => e.truc.id === 'passant')
    const a = passants[0]!.truc.apparence as ApparenceDessinee<any>
    expect(a.styles!.length).toBe(3)
    const tracer = (moi: any, pose: string, image: number, style: string, marques = new Set<string>()) => {
      const traits: unknown[][] = []
      const p = new Proxy({}, { get: () => (...args: unknown[]) => { traits.push(args) } })
      a.dessiner(p as any, moi, { pose, image, marques, style, visite: 0 })
      for (const v of traits.flat()) {
        if (typeof v === 'number' ? !Number.isFinite(v) || Math.abs(v) > 50 : !/^#([0-9a-f]{6}|[0-9a-f]{8})$/.test(String(v))) throw new Error(`${style}, ${pose} ${image} : ${v}`)
      }
      return JSON.stringify(traits)
    }
    for (const { moi } of passants) {
      for (const [pose, { images = 1 }] of Object.entries(a.poses!))
        for (let i = 0; i < images; i++) expect(new Set(a.styles!.map((s) => tracer(moi, pose, i, s.id))).size).toBe(3)
      for (const s of a.styles!) expect(tracer(moi, 'marcher', 0, s.id, new Set(['parapluie']))).not.toBe(tracer(moi, 'marcher', 0, s.id))
    }
    expect(new Set(passants.map((e) => tracer(e.moi, 'debout', 0, 'elances'))).size).toBe(passants.length)
  })
})

describe('ajouter un truc sans toucher au reste', () => {
  it('un nouveau fournisseur est trouvé par ceux qui cherchent', () => {
    const stand = minimal({ id: 'stand', offre: [{ service: 'repas', x: 5, y: 10 }] })
    const m = ville(9, [...trucs.filter((t) => !t.etiquettes?.includes('restaurant')), stand])
    let servi = false
    passer(m, 180, () => { servi ||= m.entites.some((e) => e.utilise && e.cible?.proprio.truc === stand) })
    expect(servi).toBe(true)
  })
  it('un visiteur de passage arrive puis repart', () => {
    const drone = minimal({
      id: 'drone', categorie: 'vehicule', apparition: { ou: ['ciel'], frequence: 0, toutesLes: [10, 20] }, deplacement: { mode: 'vol', vitesse: [20, 20] },
      comportement: { depart: 'passer', etats: { passer: { action: 'voler', duree: [5, 5], puis: 'partir' } } },
    })
    const m = ville(9, [...trucs, drone])
    const compte: number[] = []
    passer(m, 60, () => compte.push(m.entites.filter((e) => e.truc === drone).length))
    expect(Math.max(...compte)).toBe(1)
    expect(Math.min(...compte)).toBe(0)
  })
  it('une ville sans service ne bloque personne', () => {
    const m = ville(9, trucs.filter((t) => t.categorie !== 'batiment'))
    passer(m, 60)
    expect(m.entites.length).toBeGreaterThan(0)
  })
  it('les erreurs sont expliquées', () => {
    const e = verifierTruc(minimal({ apparition: { ou: ['mer' as never], frequence: 1 }, comportement: { depart: 'x', etats: { a: { action: 'nager', puis: 'b' } } } })).join('\n')
    for (const mot of ['zone inconnue « mer »', 'action inconnue « nager »', "l'état inconnu « x »", "l'état inconnu « b »"]) expect(e).toContain(mot)
  })
})
