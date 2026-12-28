import { beforeAll, expect, it } from 'vitest'
import { Ambiance } from '@/moteur/ambiance'
import { genererVille, reglerFoule, type Galeries } from '@/moteur/generateur'
import type { Monde } from '@/moteur/monde'
import { chargerBibliotheque, METEOS, MOMENTS } from '@/moteur/registre'
import { SOL, type DefTruc } from '@/moteur/types'

let trucs: DefTruc[]
beforeAll(async () => { const b = await chargerBibliotheque(); expect(b.erreurs).toEqual([]); trucs = b.trucs })
const ville = (graine: number, g: Galeries = 'quelques', foule = 1, moment = 'jour') => genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS, moment, 'beau'), g, foule)
const passer = (m: Monde, s: number, chaquePas?: () => void) => { for (let i = 0; i < s * 60; i++) { m.pas(); chaquePas?.() } }
const un = (m: Monde, id: string) => { const tous = m.entites.filter((e) => e.truc.id === id); expect(tous.length, id).toBe(1); return tous[0]! }

it('dans chaque ville, elle habite au-dessus du cinéma, avec son dragon', () => {
  for (let graine = 1; graine <= 12; graine++) for (const g of ['aucune', 'quelques', 'beaucoup'] as const) {
    const m = ville(graine, g, 0.5), elle = un(m, 'nono'), cinema = un(m, 'cinema'), { chambre, etages } = cinema.moi
    expect(etages.at(-1).baies).toEqual([])
    expect(chambre.lLit).toBeGreaterThanOrEqual(24)
    expect(chambre.bureau + 19).toBeLessThanOrEqual(chambre.pouf)
    expect(un(m, 'salameche').meneur).toBe(elle)
    const chez = m.reseau.auHasard(['interieur'], 0.5, 'chambre')!, rue = m.reseau.plusProche(0, SOL, ['trottoir'])!
    expect(m.reseau.explorer(rue, (elle.truc.deplacement as any).emprunte, 'chambre').coutVers(chez)).toBeLessThan(Infinity)
  }
}, 120000)

for (const [graine, g] of [[1, 'aucune'], [7, 'beaucoup'], [42, 'quelques']] as [number, Galeries][])
  it(`ville ${graine} : elle sort, revient, et son dragon ne la perd jamais`, () => {
    const m = ville(graine, g), elle = un(m, 'nono'), dragon = un(m, 'salameche'), faits = new Set<string>()
    let loin = 0, fige = 0, sorties = 0, retours = 0, dehors = 0, la = elle.chezLui, x = elle.x, y = elle.y
    passer(m, 900, () => {
      expect(dragon.meneur).toBe(elle)
      if (elle.utilise) faits.add(elle.cible!.def.service)
      if (elle.pose === 'danser') faits.add('danser')
      if (dragon.pose === 'dormir') faits.add('sieste du dragon')
      loin = Math.hypot(m.reseau.ecart(elle.x, dragon.x), elle.y - dragon.y) > 90 && !dragon.utilise ? loin + 1 : 0
      if (loin > 60 * 12) throw new Error(`dragon perdu (${elle.etat})`)
      fige = !elle.chezLui && !elle.utilise && !elle.bavarde && elle.pose !== 'danser' && elle.x === x && elle.y === y ? fige + 1 : 0
      if (fige > 60 * 25) throw new Error(`coincée (${elle.etat})`)
      if (elle.chezLui !== la) { elle.chezLui ? retours++ : sorties++; la = elle.chezLui }
      dehors = elle.chezLui ? 0 : dehors + 1
      if (dehors > 60 * 400) throw new Error(`ne rentre pas (${elle.etat})`)
      ;({ x, y } = elle)
    })
    expect(sorties).toBeGreaterThan(0)
    expect(retours).toBeGreaterThanOrEqual(sorties - 1)
    for (const f of ['film', 'danser', 'sieste du dragon']) expect([...faits]).toContain(f)
    expect([...faits]).not.toContain('verre')
  }, 60000)

it('des lunettes de soleil dehors le jour, jamais chez elle ni la nuit', () => {
  for (const moment of ['jour', 'nuit']) {
    const m = ville(42, 'quelques', 1, moment), elle = un(m, 'nono')
    let vues = 0
    passer(m, 300, () => { if (elle.marques.has('lunettes')) { vues++; if (elle.chezLui && elle.utilise) throw new Error('lunettes au lit') } })
    vues ? expect(moment).toBe('jour') : expect(moment).toBe('nuit')
  }
}, 60000)

it('elle est pote avec AI guy : ils se parlent dès qu’ils se croisent', () => {
  const m = ville(42, 'aucune'), eux = ['nono', 'bidouilleur'].map((id) => un(m, id))
  eux.forEach((e, i) => { m.forcerEtat(e, 'observer' in e.truc.comportement!.etats ? 'observer' : 'danserSeule'); Object.assign(e, { lieu: m.reseau.plusProche(900 + i * 16, SOL, ['trottoir']), dx: 0, dy: e.profondeur, opacite: 1, bavardeApres: 0 }) })
  passer(m, 1)
  expect(eux[0]!.bavarde?.avec).toBe(eux[1])
})

it('le dragon crache sa flamme quand on le touche, puis s’arrête ; elle répond', () => {
  const m = ville(42), dragon = un(m, 'salameche'), elle = un(m, 'nono')
  m.toucher(dragon); m.toucher(elle)
  expect(dragon.marques.has('flamme')).toBe(true)
  expect(elle.parole!.texte).toBe('Why not?')
  passer(m, 3)
  expect(dragon.marques.has('flamme')).toBe(false)
})

it('changer la foule ne lui prend ni son dragon, ni sa place', () => {
  const m = ville(3, 'quelques', 5)
  reglerFoule(m, trucs, 0.5); passer(m, 5); reglerFoule(m, trucs, 5)
  expect(un(m, 'salameche').meneur).toBe(un(m, 'nono'))
})
