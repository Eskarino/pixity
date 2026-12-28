import { beforeAll, describe, expect, it } from 'vitest'
import { Ambiance } from '@/moteur/ambiance'
import { genererVille, type Galeries } from '@/moteur/generateur'
import type { Monde } from '@/moteur/monde'
import { chargerBibliotheque, METEOS, MOMENTS } from '@/moteur/registre'
import { SOL, type ApparenceDessinee, type DefTruc } from '@/moteur/types'

let trucs: DefTruc[]
beforeAll(async () => { trucs = (await chargerBibliotheque()).trucs })
const ville = (graine: number, galeries: Galeries = 'quelques', foule = 2) => genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), galeries, foule)
const passer = (m: Monde, s: number, chaquePas?: () => void) => { for (let i = 0; i < s * 60; i++) { m.pas(); chaquePas?.() } }
const des = (m: Monde, id: string) => m.entites.filter((e) => e.truc.id === id)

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
  it('ses chats n’en sortent jamais, et elle passe d’un ouvrage à l’autre', () => {
    const m = ville(42), [atelier] = des(m, 'atelier'), [elle] = des(m, 'couturiere'), poses = new Set<string>(), siestes = new Set<string>()
    const { x, l } = atelier!.moi.boutique
    passer(m, 400, () => {
      for (const e of des(m, 'chat-de-boutique')) {
        const dx = m.reseau.ecart(atelier!.x, e.x)
        if (dx < x || dx > x + l || e.y > atelier!.y - 50 || e.y < atelier!.y - 65) throw new Error(`${e.truc.id} est sorti en ${dx},${e.y}`)
        siestes.add(e.utilise ? e.pose : '')
      }
      poses.add(elle!.utilise ? elle!.pose : '')
    })
    for (const p of ['coudre', 'epingler', 'couper']) expect([...poses]).toContain(p)
    expect([...siestes]).toContain('dormir')
  }, 60000)
  it('ses boucles d’oreilles ne se voient que du côté gauche, dans les trois styles', () => {
    const e = des(ville(42), 'couturiere')[0]!, a = e.truc.apparence as ApparenceDessinee<any>
    expect(a.styles!.length).toBe(3)
    for (const { id } of a.styles!) for (const [pose, { images = 1 }] of Object.entries(a.poses!)) for (let image = 0; image < images; image++) {
      const compter = (sens: 1 | -1, moi: any) => {
        const traits: number[] = []
        const p = new Proxy({}, { get: () => (x: number) => { traits.push(x) } })
        a.dessiner(p as any, moi, { pose, image, marques: new Set(), style: id, sens, visite: 0 })
        return traits
      }
      const sans = { ...e.moi, boucles: undefined }, dos = ['dos', 'assis', 'jouer'].includes(pose), n = e.moi.boucles.length
      expect(compter(-1, e.moi).length - compter(-1, sans).length).toBe(n)
      expect(compter(1, e.moi).length - compter(1, sans).length).toBe(dos ? n : 0)
      // De dos, elles pendent à gauche de l'écran : l'image est retournée quand elle va à gauche.
      if (dos) { expect(Math.max(...compter(1, e.moi).slice(-n))).toBeLessThan(7); expect(Math.min(...compter(-1, e.moi).slice(-n))).toBeGreaterThan(7) }
    }
  })
})
