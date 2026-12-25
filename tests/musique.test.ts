import { expect, it } from 'vitest'
import { METEOS, MOMENTS } from '@/moteur/registre'
import { ecouterVille } from '@/pages/musique'

it('la musique suit la ville, sans jamais perdre sa batterie', () => {
  for (const { lumieres: nuit } of MOMENTS) for (const { pluie, brume } of METEOS) {
    const r = ecouterVille({ nuit, pluie, brume })
    for (const v of Object.values(r)) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(1) }
    expect(r.energie).toBeGreaterThan(0.3)
  }
  expect(ecouterVille({ nuit: 1, pluie: 0, brume: 0 }).lumiere).toBeLessThan(ecouterVille({ nuit: 0, pluie: 0, brume: 0 }).lumiere)
})
