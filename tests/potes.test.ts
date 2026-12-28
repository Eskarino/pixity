import { beforeAll, describe, expect, it } from 'vitest'
import { Ambiance } from '@/moteur/ambiance'
import type { Entite } from '@/moteur/entite'
import { genererVille, type Galeries } from '@/moteur/generateur'
import type { Monde } from '@/moteur/monde'
import { chargerBibliotheque, METEOS, MOMENTS } from '@/moteur/registre'
import { SOL, type DefTruc } from '@/moteur/types'

let trucs: DefTruc[]
beforeAll(async () => { trucs = (await chargerBibliotheque()).trucs })
const ville = (graine: number, galeries: Galeries = 'quelques', foule = 2) => genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), galeries, foule)
const passer = (m: Monde, s: number, chaquePas?: () => void) => { for (let i = 0; i < s * 60; i++) { m.pas(); chaquePas?.() } }
const des = (m: Monde, id: string) => m.entites.filter((e) => e.truc.id === id)

const EUX = ['couturiere', 'bidouilleur']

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
          // Celui qui discute déjà avec un autre pote n'ignore personne.
          const croise = !a.bavarde && !b.bavarde && debout(a) && debout(b) && Math.abs(m.reseau.ecart(a.x, b.x)) < 15 && Math.abs(a.y - b.y) < 24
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
