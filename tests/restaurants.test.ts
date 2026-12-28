import { beforeAll, expect, it } from 'vitest'
import { Ambiance } from '@/moteur/ambiance'
import { genererVille } from '@/moteur/generateur'
import { chargerBibliotheque, METEOS, MOMENTS } from '@/moteur/registre'
import type { DefTruc } from '@/moteur/types'

let trucs: DefTruc[]
beforeAll(async () => { trucs = (await chargerBibliotheque()).trucs })
const resto = (t: DefTruc) => !!t.etiquettes?.includes('restaurant')

it('les restaurants se partagent un seul poids : plus de choix, pas plus de tables', () => {
  const restos = trucs.filter(resto)
  expect(restos.length).toBeGreaterThanOrEqual(4)
  expect(restos.reduce((s, t) => s + t.apparition.frequence, 0)).toBeCloseTo(1)
})

it('chaque ville propose plusieurs cuisines, et chacune a ses clients', () => {
  const servis = new Set<string>()
  for (const graine of [1, 7, 42, 1798]) {
    const m = genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), 'quelques', 2)
    expect(new Set(m.entites.filter((e) => resto(e.truc)).map((e) => e.truc.id)).size).toBeGreaterThan(1)
    for (let i = 0; i < 60 * 60; i++) { m.pas(); for (const e of m.entites) if (e.utilise && resto(e.cible!.proprio.truc)) servis.add(e.cible!.proprio.truc.id) }
  }
  expect([...servis].sort()).toEqual(trucs.filter(resto).map((t) => t.id).sort())
})
