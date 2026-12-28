import { beforeAll, describe, expect, it } from 'vitest'
import { Ambiance } from '@/moteur/ambiance'
import type { Entite } from '@/moteur/entite'
import { genererVille, reglerFoule, type Galeries } from '@/moteur/generateur'
import type { Monde } from '@/moteur/monde'
import { chargerBibliotheque, METEOS, MOMENTS } from '@/moteur/registre'
import { SOL, type DefTruc, type TypeChemin } from '@/moteur/types'

let trucs: DefTruc[]
beforeAll(async () => { trucs = (await chargerBibliotheque()).trucs })
const ville = (graine: number, galeries: Galeries = 'quelques', foule = 2) => genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), galeries, foule)
const passer = (m: Monde, s: number, chaquePas?: () => void) => { for (let i = 0; i < s * 60; i++) { m.pas(); chaquePas?.() } }
const des = (m: Monde, id: string) => m.entites.filter((e) => e.truc.id === id)

const EUX = ['couturiere', 'bidouilleur']
/** Comment on entre dans l'immeuble où il vit */
const entree = (e: Entite) => (e.moi.escalier ? 'escalier' : e.moi.ascenseur ? 'ascenseur' : 'hall')
const maison = (m: Monde, e: Entite) => m.entites.find((b) => b.truc.chemins?.(b.moi).some((c) => c.type === 'interieur' && c.piece === e.truc.apparition.piece))!

describe('chez-soi', () => {
  it('ils sortent, reviennent toujours, et ne restent jamais coincés, quelle que soit l’entrée de l’immeuble', () => {
    const entrees = new Set<string>()
    for (const [graine, galeries] of [[1, 'aucune'], [7, 'beaucoup'], [12, 'quelques'], [42, 'quelques']] as [number, Galeries][]) {
      const m = ville(graine, galeries, 1), eux = EUX.map((id) => des(m, id)[0]!)
      const suivi = eux.map((e) => ({ e, chez: maison(m, e), sorties: 0, retours: 0, dehors: 0, fige: 0, cache: 0, services: new Set<string>(), x: e.x, y: e.y, la: e.chezLui }))
      for (const s of suivi) entrees.add(`${entree(s.chez)}${s.chez.y < SOL ? ' sur galerie' : ''}`)
      passer(m, 900, () => {
        for (const s of suivi) {
          const { e } = s, pas = Math.hypot(m.reseau.ecart(s.x, e.x), e.y - s.y)
          if (pas > 3) throw new Error(`${e.truc.id} se téléporte`)
          if (e.chezLui !== s.la) { e.chezLui ? s.retours++ : s.sorties++; s.la = e.chezLui }
          s.dehors = e.chezLui ? 0 : s.dehors + 1
          s.cache = e.opacite === 0 ? s.cache + 1 : 0
          s.fige = !e.chezLui && !e.utilise && !e.bavarde && pas < 0.01 ? s.fige + 1 : 0
          if (e.utilise && !e.chezLui) s.services.add(e.cible!.def.service)
          if (s.dehors > 60 * 330) throw new Error(`${graine} : ${e.truc.id} ne rentre pas (${e.etat})`)
          if (s.cache > 60 * 25) throw new Error(`${graine} : ${e.truc.id} a disparu (${e.etat})`)
          if (s.fige > 60 * 25) throw new Error(`${graine} : ${e.truc.id} est coincé (${e.etat})`)
          s.x = e.x; s.y = e.y
        }
      })
      for (const s of suivi) {
        expect(s.sorties, `${graine} ${s.e.truc.id}`).toBeGreaterThan(1)
        expect(s.retours).toBeGreaterThanOrEqual(s.sorties - 1)
        expect(s.services.size).toBeGreaterThan(0)
      }
    }
    for (const e of ['escalier', 'ascenseur', 'hall']) expect([...entrees].join()).toContain(e)
    expect([...entrees].join()).toContain('galerie')
  }, 120000)

  it('leur porte est toujours reliée à la rue, et personne d’autre ne peut entrer', () => {
    for (let graine = 1; graine <= 12; graine++) for (const g of ['aucune', 'quelques', 'beaucoup'] as const) {
      const m = ville(graine, g, 1), passant = trucs.find((t) => t.id === 'passant')!
      const tous = [...new Set(trucs.flatMap((t) => (t.deplacement?.mode === 'chemins' ? t.deplacement.emprunte : [])))]
      const rue = m.reseau.plusProche(0, SOL, ['trottoir'])!
      for (const id of EUX) {
        const { emprunte } = trucs.find((t) => t.id === id)!.deplacement as { emprunte: TypeChemin[] }, piece = des(m, id)[0]!.truc.apparition.piece!
        const chambre = m.reseau.auHasard(['interieur'], 0.5, piece)!
        expect(m.reseau.aretes[chambre.arete]!.piece).toBe(piece)
        expect(m.reseau.explorer(rue, emprunte, piece).coutVers(chambre)).toBeLessThan(Infinity)
        for (const autre of [undefined, 'ailleurs']) expect(m.reseau.explorer(rue, tous, autre).coutVers(chambre)).toBe(Infinity)
      }
      expect(passant.deplacement).toBeDefined()
    }
  }, 120000)

  it('l’écriteau se voit quand il est sorti, et le parapluie reste fermé à la maison', () => {
    const m = ville(42, 'quelques', 1), eux = EUX.map((id) => des(m, id)[0]!), panneaux = des(m, 'ecriteau')
    expect(panneaux.length).toBe(2)
    m.ambiance.choisirMeteo('pluie')
    let vus = 0, abrites = 0
    passer(m, 600, () => {
      for (const e of eux) {
        const p = panneaux.find((x) => x.piece === e.truc.apparition.piece)!
        expect(p.marques.has('occupe')).toBe(e.chezLui)
        if (!e.chezLui) vus++
        if (e.marques.has('parapluie')) abrites++
        if (e.marques.has('parapluie') && e.utilise && e.chezLui) throw new Error('parapluie au salon')
      }
    })
    expect(vus).toBeGreaterThan(0)
    expect(abrites).toBeGreaterThan(0)
  }, 60000)

  it('ils restent uniques dans la foule, et aucun chien ne s’attache à eux', () => {
    for (let graine = 1; graine <= 6; graine++) {
      const m = ville(graine, 'quelques', 5)
      reglerFoule(m, trucs, 0.5); passer(m, 5); reglerFoule(m, trucs, 5)
      for (const id of EUX) { expect(des(m, id).length).toBe(1); expect(des(m, id)[0]!.compagnon).toBeNull() }
    }
  }, 60000)

  it('les toucher les fait parler dehors aussi', () => {
    const m = ville(42, 'quelques', 1)
    for (const id of EUX) {
      const e = des(m, id)[0]!
      while (e.chezLui || e.opacite < 1) passer(m, 1)
      m.toucher(e)
      expect(e.parole?.texte).toBe(e.truc.auToucher!.dit![0])
      expect(e.partant).toBe(false)
    }
  }, 60000)
})

describe('potes', () => {
  /** Les pose sur le même trottoir, à cette distance l'un de l'autre. */
  const poser = (m: Monde, ecart: number, etats: [string, string], x0 = 900) => EUX.map((id, i) => {
    const e = des(m, id)[0]!
    m.forcerEtat(e, 'observer')
    Object.assign(e, { lieu: m.reseau.plusProche(x0 + i * ecart, SOL, ['trottoir']), dx: 0, dy: e.profondeur, opacite: 1 })
    passer(m, 0.1)
    m.forcerEtat(e, etats[i]!)
    e.route = m.reseau.explorer(e.lieu!, ['trottoir']).routeVers(m.reseau.plusProche(x0 + (i ? -200 : ecart + 200), SOL, ['trottoir'])!)
    return e
  }) as [Entite, Entite]

  it('quand ils se croisent, ils discutent à tous les coups, face à face, puis font une pause', () => {
    for (let graine = 1; graine <= 10; graine++) for (const meteo of ['beau', 'pluie']) {
      const m = genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS, 'jour', meteo), 'quelques', 1)
      // Une fois sur deux, à cheval sur le bord où la ville boucle.
      const [a, b] = poser(m, 60, ['flaner', 'flaner'], graine % 2 ? 900 : m.largeur - 30)
      let debut = 0, fin = 0, face = 0, parlent = 0
      for (let t = 1; t <= 60 * 60; t++) {
        m.pas()
        if (a.bavarde) {
          expect(a.bavarde.avec).toBe(b)
          expect(b.bavarde!.avec).toBe(a)
          debut ||= t
          if (fin) throw new Error('ils recommencent aussitôt')
          const d = m.reseau.ecart(a.x, b.x)
          if (a.pose === 'parler' && b.pose === 'parler') { parlent++; if (Math.sign(d) === a.dir && -Math.sign(d) === b.dir && Math.abs(d) >= 8 && Math.abs(d) < 20) face++ }
        } else if (debut) fin ||= t
        if (fin && t > fin + 60 * 20) break
      }
      expect(debut, `graine ${graine}, ${meteo}`).toBeGreaterThan(0)
      expect(parlent).toBeGreaterThan(60 * 6)
      expect(face / parlent).toBeGreaterThan(0.98)
    }
  }, 60000)

  it('jamais ils ne se croisent sans se parler au cours de leurs sorties', () => {
    let discussions = 0
    for (const graine of [1, 7, 42, 1798]) {
      const m = ville(graine, 'aucune', 1), [a, b] = EUX.map((id) => des(m, id)[0]!) as [Entite, Entite]
      let pres = 0, avant = false
      // Leurs maisons sont loin l'une de l'autre : on les pousse dehors en même temps, au même endroit de la ville.
      for (let tour = 0; tour < 5; tour++) {
        poser(m, 150, ['flaner', 'flaner'], 400 + tour * 500)
        passer(m, 80, () => {
          const debout = (e: Entite) => !e.utilise && !e.chezLui && e.opacite === 1 && m.temps > e.bavardeApres && m.reseau.aretes[e.lieu!.arete]!.type === 'trottoir'
          const croise = !a.bavarde && debout(a) && debout(b) && Math.abs(m.reseau.ecart(a.x, b.x)) < 15 && Math.abs(a.y - b.y) < 24
          pres = croise ? pres + 1 : 0
          if (pres > 15) throw new Error('ils se sont ignorés')
          if (a.bavarde && !avant) discussions++
          avant = !!a.bavarde
        })
      }
    }
    expect(discussions).toBeGreaterThan(4)
  }, 60000)
})
