import { beforeAll, expect, it } from 'vitest'
import { AFFICHE, FILMS, programme } from '@/kit'
import { Ambiance } from '@/moteur/ambiance'
import { genererVille } from '@/moteur/generateur'
import { chargerBibliotheque, METEOS, MOMENTS } from '@/moteur/registre'
import type { DefTruc } from '@/moteur/types'
import { connaitTexte, largeurPixels } from '@/rendu/police'

let trucs: DefTruc[]
beforeAll(async () => { trucs = (await chargerBibliotheque()).trucs })

it('il y a un cinéma par ville, avec trois ou quatre affiches', () => {
  for (let graine = 1; graine <= 12; graine++) for (const g of ['aucune', 'quelques', 'beaucoup'] as const) {
    const cinemas = genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), g, 0.5).entites.filter((e) => e.truc.id === 'cinema')
    expect(cinemas.length).toBe(1)
    const { affiches, boutique: { x, l } } = cinemas[0]!.moi
    expect([3, 4]).toContain(affiches.length)
    expect(affiches[0]).toBeGreaterThanOrEqual(x)
    expect(affiches.at(-1) + AFFICHE.l + 2).toBeLessThanOrEqual(x + l)
    for (const f of FILMS) expect(largeurPixels(f.titre), f.titre).toBeLessThanOrEqual(l + 2)
  }
}, 120000)

it('le programme change à chaque visite, et tous les films finissent par passer', () => {
  const vus = new Set<string>()
  for (let v = 0; v < FILMS.length; v++) {
    const ce = programme(v, 4), suivant = programme(v + 1, 4)
    expect(new Set(ce).size).toBe(4)
    expect(ce.filter((f) => suivant.includes(f))).toEqual([])
    for (const f of programme(v, 3)) vus.add(f.titre)
  }
  expect(vus.size).toBe(FILMS.length)
})

it('chaque titre s’écrit en pixels, et chaque mot tient sur son affiche', () => {
  for (const f of FILMS) {
    expect(connaitTexte(f.titre), f.titre).toBe(true)
    expect(f.mot, f.titre).toMatch(/^[A-Z ]{1,6}$/)
  }
})

it('on regarde les affiches, puis on entre voir un film', () => {
  const m = genererVille(42, trucs, new Ambiance(MOMENTS, METEOS), 'quelques', 2), vus = new Set<string>()
  for (let i = 0; i < 240 * 60; i++) { m.pas(); for (const e of m.entites) if (e.utilise) vus.add(e.cible!.def.service) }
  expect([...vus]).toContain('affiche')
  expect([...vus]).toContain('film')
}, 60000)
