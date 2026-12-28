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
    let sorties = 0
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
        expect(s.sorties, `${graine} ${s.e.truc.id}`).toBeGreaterThan(0)
        sorties += s.sorties
        expect(s.retours).toBeGreaterThanOrEqual(s.sorties - 1)
        expect(s.services.size).toBeGreaterThan(0)
      }
    }
    expect(sorties).toBeGreaterThanOrEqual(12) // un quart d'heure dans quatre villes : une fois et demie chacun, au moins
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
