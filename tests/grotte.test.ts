import { beforeAll, describe, expect, it } from 'vitest'
import { Ambiance } from '@/moteur/ambiance'
import { genererVille, type Galeries } from '@/moteur/generateur'
import type { Monde } from '@/moteur/monde'
import { chargerBibliotheque, METEOS, MOMENTS } from '@/moteur/registre'
import { type DefTruc } from '@/moteur/types'

let trucs: DefTruc[]
beforeAll(async () => { trucs = (await chargerBibliotheque()).trucs })
const ville = (graine: number, galeries: Galeries = 'quelques', foule = 2) => genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), galeries, foule)
const passer = (m: Monde, s: number, chaquePas?: () => void) => { for (let i = 0; i < s * 60; i++) { m.pas(); chaquePas?.() } }
const des = (m: Monde, id: string) => m.entites.filter((e) => e.truc.id === id)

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
      let chezLui = 0
      passer(m, 900, () => { if (!lui!.chezLui) return; chezLui++; if (lui!.utilise) poses[lui!.pose] = (poses[lui!.pose] ?? 0) + 1 })
      for (const p of ['taper', 'souder', 'cafe']) expect(Object.keys(poses)).toContain(p)
      return (poses.affale ?? 0) / chezLui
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
