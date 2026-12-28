import { beforeAll, expect, it } from 'vitest'
import { Ambiance } from '@/moteur/ambiance'
import type { Entite } from '@/moteur/entite'
import { genererVille, type Galeries } from '@/moteur/generateur'
import type { Monde } from '@/moteur/monde'
import { chargerBibliotheque, METEOS, MOMENTS } from '@/moteur/registre'
import { GALERIE, SOL, type DefTruc, type TypeChemin } from '@/moteur/types'

const TOUTES: Galeries[] = ['aucune', 'quelques', 'beaucoup']
let trucs: DefTruc[], villes: { nom: string; m: Monde }[]
const ville = (graine: number, galeries: Galeries, foule = 0.5) => genererVille(graine, trucs, new Ambiance(MOMENTS, METEOS), galeries, foule)
beforeAll(async () => {
  trucs = (await chargerBibliotheque()).trucs
  villes = Array.from({ length: 12 }, (_, i) => TOUTES.map((g) => ({ nom: `${i + 1} ${g}`, m: ville(i + 1, g) }))).flat()
}, 60000)
const batiments = (m: Monde) => m.entites.filter((e) => e.truc.categorie === 'batiment')
/** Un commerce, c'est là où l'on vient manger, boire, jouer ou acheter. */
const commerce = (m: Monde, e: Entite) => m.offres.some((o) => o.proprio === e && ['repas', 'verre', 'jeu', 'achats'].includes(o.def.service))

it('un tiers des rez-de-chaussée environ ne sont pas des commerces, dans la rue comme sur les galeries', () => {
  for (const niveau of [0, 1, 2]) {
    const tous = villes.flatMap(({ m }) => batiments(m).filter((e) => e.y === SOL - niveau * GALERIE).map((e) => commerce(m, e)))
    const part = tous.filter((c) => !c).length / tous.length
    expect(part, `niveau ${niveau}`).toBeGreaterThan(0.25)
    expect(part, `niveau ${niveau}`).toBeLessThan(0.42)
  }
})

it('jamais deux fois le même côte à côte, ni l’un sur l’autre, même là où la ville boucle', () => {
  for (const { nom, m } of villes) {
    const tous = batiments(m)
    for (const e of tous) {
      const voisin = tous.find((v) => v !== e && v.y === e.y && Math.abs(m.reseau.ecart(e.x + e.taille.l, v.x)) < 32)
      const dessus = tous.find((v) => v.x === e.x && v.y === e.y - GALERIE)
      for (const v of [voisin, dessus]) if (v) expect(v.truc.id, `ville ${nom}, en ${e.x},${e.y}`).not.toBe(e.truc.id)
    }
  }
})

it('on monte toujours à toutes les galeries et à tous les rooftops', () => {
  const types: TypeChemin[] = ['trottoir', 'escalier', 'toit', 'ascenseur']
  for (const { nom, m } of villes) {
    const trajets = m.reseau.explorer(m.reseau.plusProche(0, SOL, ['trottoir'])!, types)
    m.reseau.aretes.forEach((a, arete) => { if (a.profondeur) expect(trajets.coutVers({ arete, d: 0 }), nom).toBeLessThan(Infinity) })
    const bars = m.offres.filter((o) => o.proprio.truc.apparition.ou.includes('toit-libre') && o.def.service === 'verre')
    expect(bars.length, nom).toBeGreaterThan(0)
    for (const o of bars) { const p = m.positionOffre(o); expect(trajets.coutVers(m.reseau.plusProche(p.x, p.y, types)!), nom).toBeLessThan(Infinity) }
  }
})

it('rien ne se pose devant un jardin ou un temple', () => {
  for (const { nom, m } of villes) {
    const degages = batiments(m).filter((e) => e.truc.apparition.degage && e.y === SOL)
    for (const d of m.entites) if (d.fixe && d.truc.categorie === 'decor' && d.y > SOL && d.y < SOL + 25 && !d.truc.apparition.ou.includes('galerie'))
      for (const b of degages) { const dx = m.reseau.ecart(b.x, d.x); expect(dx < b.taille.l && dx + d.taille.l > 0, `${nom} : ${d.truc.id}`).toBe(false) }
  }
})

it('on y attend son linge, on s’y assoit, on s’y recueille, et les chats y font la sieste', () => {
  const vus = new Set<string>()
  for (const [graine, g] of [[3, 'quelques'], [5, 'beaucoup']] as const) {
    const m = ville(graine, g, 2)
    for (let i = 0; i < 180 * 60; i++) { m.pas(); for (const e of m.entites) if (e.utilise && !commerce(m, e.cible!.proprio)) vus.add(`${e.truc.id}:${e.cible!.def.service}`) }
  }
  for (const v of ['passant:lessive', 'passant:banc', 'passant:recueillement', 'passant:logement', 'chat:perchoir']) expect([...vus]).toContain(v)
})

it('presque tous ceux qui ont faim ou soif trouvent une place', () => {
  // Celui qui ne trouve rien change d'avis dans l'instant : on lui donne ici un état bien visible.
  const temoins = trucs.map((t) => {
    if (t.id !== 'passant') return t
    const { etats, ...c } = t.comportement!
    return { ...t, comportement: { ...c, etats: { ...etats, manger: { ...etats.manger!, sinon: 'bredouille' }, boire: { ...etats.boire!, sinon: 'bredouille' }, bredouille: { action: 'attendre', duree: [0.1, 0.1] as [number, number], puis: 'flaner' } } } }
  })
  let bredouilles = 0, servis = 0
  for (const graine of [1, 42]) {
    const m = genererVille(graine, temoins, new Ambiance(MOMENTS, METEOS), 'quelques', 2), avant = new Map<Entite, string>()
    for (let i = 0; i < 180 * 60; i++) {
      m.pas()
      for (const e of m.entites) if (e.truc.id === 'passant' && !e.meneur && avant.get(e) !== e.etat) {
        if (e.etat === 'bredouille') bredouilles++
        if (e.etat === 'manger' || e.etat === 'boire') servis++
        avant.set(e, e.etat)
      }
    }
  }
  expect(servis).toBeGreaterThan(80)
  expect(servis / (servis + bredouilles)).toBeGreaterThan(0.6)
})
