import { accesPiece, accrochesImmeuble, AFFICHE, cheminsImmeuble, definirTruc, dessinerAffiche, dessinerImmeuble, enseigne, offresImmeuble, plancher, planImmeuble, portePiece, programme, seuil, toitLibreImmeuble, type Offre, type Pinceau, type PlanImmeuble } from '@/kit'

const LIVRES = ['#e0465f', '#ffcf4a', '#4de8ff', '#f4f2ff', '#5cbf8a', '#8a5ad6', '#ff9a3a']
const LA = AFFICHE.l + 2, HA = AFFICHE.h + 2, PORTE = 28, OR = '#ffcf6e'

/** Le cinéma du quartier : les affiches occupent tout le premier étage, et changent à chaque visite. Au dernier, une chambre d'ado. */
export default definirTruc({
  id: 'cinema',
  nom: 'Cinéma',
  categorie: 'batiment',
  etiquettes: ['spectacle'],
  // Un seul par ville, mais toujours là.
  apparition: { ou: ['rue'], frequence: 0, min: 1, max: 1, largeur: [122, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { etages: [3, 4], enseignes: ['映画館', '映画', 'シネマ'] })
    // Les affiches remplacent les fenêtres du premier, et rien ne pend devant.
    plan.etages[0] = { baies: [], balcons: [] }
    const { x, l } = plan.boutique, e = plan.enseigne, dernier = plan.etages.length - 1, sol = plancher(plan, dernier)
    plan.etages[dernier] = { baies: [], balcons: [] }
    // L'enseigne verticale pend entre la chambre et les affiches, si elle y tient.
    if (e) e.y = sol + 5
    // La chambre, à côté de sa porte : bibliothèque, bureau, pouf et lit
    const gauche = plan.entree === 'gauche', cx = gauche ? x + 4 : x, cl = l - 4, lit = Math.min(36, cl - 53)
    const chambre = { x: cx, l: cl, sol, bureau: cx + 17, pouf: cx + cl - lit - 16, lit: cx + cl - lit - 2, lLit: lit }
    const n = l >= 4 * LA + 6 ? 4 : 3, ecart = (l - n * LA) / (n + 1)
    return {
      ...plan, livres: Array.from({ length: 24 }, () => ({ h: alea.entier(3, 5), c: alea.choisir(LIVRES) })), chambre, enseigne: e && e.y + e.texte.length * 12 + 6 < plancher(plan, 1) ? e : null, porte: Math.round(x + l - PORTE - 3),
      affiches: Array.from({ length: n }, (_, i) => Math.round(x + ecart + i * (LA + ecart))),
      velours: alea.choisir(['#b8243c', '#a02a5a', '#2a4a9a']),
    }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresImmeuble(moi),
    ...moi.affiches.map((x): Offre => ({ service: 'affiche', x: x + LA / 2, y: moi.h, pour: ['humain'], pose: 'dos' })),
    { service: 'film', x: moi.porte + PORTE / 2, y: moi.h, places: 12, pour: ['humain'], cache: true },
    { service: 'abri', x: moi.porte - 5, y: moi.h, places: 3 },
    // Dans la chambre
    { service: 'lecture', x: moi.chambre.x + 16, y: moi.chambre.sol, pour: ['ado'], pose: 'lire', vers: -1 },
    { service: 'ordinateur', x: moi.chambre.bureau + 2, y: moi.chambre.sol, pour: ['ado'], pose: 'taper', vers: 1 },
    { service: 'lit', x: moi.chambre.lit + 9, y: moi.chambre.sol, pour: ['ado'], pose: 'couche', vers: 1 },
    { service: 'panier', x: moi.chambre.pouf + 6, y: moi.chambre.sol - 7, pour: ['dragon'], pose: 'dormir' },
  ],
  chemins: (moi) => {
    const { x, l, sol } = moi.chambre, porte = seuil(moi)
    return [...cheminsImmeuble(moi), ...accesPiece(moi, moi.etages.length - 1, 'chambre'), { type: 'interieur', piece: 'chambre', points: [[Math.min(porte, x + 8), sol], [Math.max(porte, x + l - 8), sol]] }]
  },
  // Aucun câble accroché devant les affiches ni devant la chambre
  accroches: (moi) => accrochesImmeuble(moi).filter((a) => a.y < plancher(moi, 1) && a.y > moi.chambre.sol),
  toitLibre: toitLibreImmeuble,
  eclaire: ({ boutique: { x, l }, h, chambre }) => [
    { x: x + l / 2, y: h, rayon: l * 0.8, couleur: '#ffe0b0', force: 0.9 },
    { x: x + l / 2, y: chambre.sol, rayon: l, couleur: '#fff2e4', force: 1 },
  ],

  apparence: {
    dessiner(p, moi, vue) {
      dessinerImmeuble(p, moi)
      const { x, y, l } = moi.boutique, sol = moi.h, px = moi.porte, c = moi.velours, haut = plancher(moi, 1) + 3
      const films = programme(vue.visite, moi.affiches.length)

      dessinerChambre(p, moi)

      // --- Les affiches, dans leurs cadres dorés
      p.rect(x, haut, l, y + 6 - haut, '#2a1a34')
      for (let i = x + 1; i < x + l; i += 4) p.rect(i, haut, 1, y + 6 - haut, '#3a2446')
      moi.affiches.forEach((ax, i) => {
        p.brille(ax - 1, haut, LA + 2, HA + 1, '#8a5a24')
        p.brille(ax, haut, LA, HA, OR)
        dessinerAffiche(p, films[i]!, ax + 1, haut + 1)
        p.halo(ax + LA / 2, haut + HA / 2, 26, '#fff0d0', 0.13)
      })

      // --- Le hall, derrière ses vitres
      const vy = y + 18
      p.rect(x, y + 4, l, sol - y - 4, '#4a2030')
      p.brille(x + 2, vy, px - x - 5, sol - vy, '#e8a868')
      p.brille(x + 2, vy, px - x - 5, 4, '#c07a48')
      p.brille(x + 2, sol - 5, px - x - 5, 5, c)
      // Le guichet, et celle qui vend les billets
      const gx = x + 4
      p.brille(gx, vy + 2, 20, sol - vy - 2, OR); p.brille(gx + 2, vy + 5, 16, 14, '#fff4d8')
      p.brille(gx + 7, vy + 8, 6, 3, '#3d2a3a'); p.brille(gx + 7, vy + 10, 1, 4, '#3d2a3a'); p.brille(gx + 12, vy + 10, 1, 4, '#3d2a3a')
      p.brille(gx + 8, vy + 10, 4, 5, '#f7d7b5'); p.brille(gx + 8, vy + 11, 1, 1, '#2b2233'); p.brille(gx + 11, vy + 11, 1, 1, '#2b2233')
      p.brille(gx + 6, vy + 15, 8, 4, c); p.brille(gx + 9, vy + 15, 2, 2, '#ffffff')
      p.brille(gx, vy + 19, 20, 2, '#fff0c0'); p.brille(gx + 1, vy + 21, 18, sol - vy - 21, c)
      for (let i = gx + 3; i < gx + 19; i += 4) p.brille(i, vy + 22, 1, sol - vy - 23, OR)
      // La machine à pop-corn
      const mx = gx + 25
      p.brille(mx, vy + 6, 14, 3, '#e0465f'); p.brille(mx + 1, vy + 9, 12, 10, '#fff4d0'); p.brille(mx, vy + 19, 14, sol - vy - 19, '#e0465f')
      for (let i = mx + 2; i < mx + 13; i += 4) p.brille(i, vy + 20, 2, sol - vy - 21, '#ffffff')
      p.piece({ x: mx + 1, y: vy + 9, l: 12, h: 10, images: 4, ips: 5 }, (q, i) => {
        q.brille(0, 6, 12, 4, '#ffe27a'); q.brille(4, 0, 4, 3, '#8a90b0')
        for (let k = 0; k < 7; k++) q.brille((k * 5 + 1) % 11, 5 + (k % 3), 1, 1, '#ffffff')
        for (let k = 0; k < 4; k++) q.brille((k * 3 + i * 2) % 11, 1 + ((k * 2 + i * 3) % 5), 1, 1, '#ffffff')
      })
      // Un cordon rouge, s'il reste de la place
      for (let i = mx + 18; i + 12 < px - 2; i += 12) {
        for (const dx of [0, 11]) { p.brille(i + dx, sol - 12, 1, 11, OR); p.brille(i + dx - 1, sol - 13, 3, 1, '#fff0c0') }
        for (let k = 1; k < 11; k++) p.brille(i + k, sol - 11 + Math.round(3 * Math.sin((k / 11) * Math.PI)), 1, 2, '#e0465f')
      }

      // --- Les portes battantes
      p.rect(px - 2, vy - 2, PORTE + 4, sol - vy + 2, '#8a5a24')
      for (const dx of [0, PORTE / 2]) {
        p.brille(px + dx, vy, PORTE / 2 - 1, sol - vy, c)
        p.brille(px + dx + 2, vy + 3, PORTE / 2 - 5, 17, '#ffd89a'); p.brille(px + dx + 2, vy + 3, PORTE / 2 - 5, 4, '#c88a50')
        p.brille(px + dx + 2, sol - 7, PORTE / 2 - 5, 4, OR)
      }
      p.brille(px + PORTE / 2 - 3, vy + 13, 1, 7, '#fff0c0'); p.brille(px + PORTE / 2 + 1, vy + 13, 1, 7, '#fff0c0')
      p.halo(px + PORTE / 2, sol - 12, 34, '#ffc070', 0.25)
      p.halo(x + l / 2, sol - 8, 60, '#ffc070', 0.2)

      p.devant(() => {
        // La marquise : les titres défilent, les ampoules courent autour
        const mh = 17, my = y + 1
        p.rect(x - 4, my, l + 8, mh, '#8a1a30'); p.rect(x - 4, my + mh, l + 8, 2, '#4a1020')
        p.brille(x - 1, my + 3, l + 2, mh - 6, '#fff4d8')
        p.piece({ x: x - 1, y: my + 3, l: l + 2, h: mh - 6, images: films.length, ips: 0.35 }, (q, i) => {
          q.brille(0, 0, l + 2, mh - 6, '#fff4d8')
          const t = films[i]!.titre
          q.texte(t, (l + 2 - q.tailleTexte(t).l) / 2, -1, '#a01c34', { brille: true })
        })
        const tour: [number, number][] = []
        for (let i = x - 3; i < x + l + 3; i += 4) tour.push([i, 1])
        for (let i = x + l + 1; i > x - 4; i -= 4) tour.push([i, mh - 2])
        p.piece({ x: x - 4, y: my, l: l + 8, h: mh, images: 3, ips: 5 }, (q, i) => {
          tour.forEach(([bx, by], k) => (k % 3 === i ? q.brille(bx - x + 4, by, 1, 1, '#ffffff') : q.brille(bx - x + 4, by, 1, 1, '#ffb03a')))
        })
        for (const f of [0.2, 0.5, 0.8]) p.halo(x + l * f, my + 8, 32, '#ffd890', 0.2)
        // Juste au-dessus des affiches, ou sur le bord du toit si la chambre est là
        enseigne(p, x + l / 2, plancher(moi, moi.etages.length > 2 ? 1 : 2) - 13, { texte: 'CINEMA', couleur: '#ff4d6d' })
      })
    },
  },
})

interface Chambre { x: number; l: number; sol: number; bureau: number; pouf: number; lit: number; lLit: number }

/** Murs bleu marine et blanc, posters, bibliothèque, ordinateur, pouf et grand lit. */
function dessinerChambre(p: Pinceau, moi: PlanImmeuble & { chambre: Chambre; livres: { h: number; c: string }[] }) {
  const { x: cx, l: cl, sol, bureau, pouf, lit, lLit } = moi.chambre, { x, l } = moi.boutique, haut = plancher(moi, moi.etages.length) + 3
  p.rect(x, haut, l, sol - haut, '#1e1a3a')
  p.brille(x + 1, haut + 1, l - 2, sol - haut - 1, '#2a4280')
  p.brille(x + 1, sol - 12, l - 2, 12, '#e4e6f4'); p.brille(x + 1, sol - 12, l - 2, 1, '#ffffff'); p.brille(x + 1, sol - 2, l - 2, 2, '#a87850')
  for (let i = x + 7; i < x + l - 2; i += 7) p.brille(i, sol - 11, 1, 9, '#c8cce2')
  portePiece(p, moi, sol)

  // Guirlande
  const fil = (i: number) => haut + 2 + Math.round(3 * Math.sin(((i % 24) / 24) * Math.PI))
  for (let i = 2; i < cl - 2; i++) p.brille(cx + i, fil(i), 1, 1, '#14204a')
  for (let i = 3, k = 0; i < cl - 2; i += 6, k++) { p.brille(cx + i, fil(i) + 1, 1, 2, ['#ffe27a', '#ff8ab0', '#8fe8ff'][k % 3]!); if (k % 3 === 1) p.halo(cx + i, fil(i) + 2, 14, '#ffd8a0', 0.18) }

  // Bibliothèque
  p.brille(cx + 1, sol - 30, 14, 30, '#7a4e30')
  for (let k = 0; k < 4; k++) {
    p.brille(cx + 2, sol - 29 + k * 7, 12, 6, '#4a2c1c')
    for (let i = 0; i < 6; i++) { const v = moi.livres[k * 6 + i]!; p.brille(cx + 2 + i * 2, sol - 23 + k * 7 - v.h, 2, v.h, v.c) }
  }

  // Bureau et ordinateur
  p.brille(bureau, sol - 10, 19, 2, '#f4f2ff'); p.brille(bureau + 1, sol - 8, 1, 8, '#a8a4c4'); p.brille(bureau + 17, sol - 8, 1, 8, '#a8a4c4')
  p.brille(bureau + 7, sol - 22, 12, 10, '#14101e'); p.brille(bureau + 12, sol - 12, 2, 2, '#14101e'); p.brille(bureau + 5, sol - 11, 5, 1, '#c8c4dc')
  p.piece({ x: bureau + 8, y: sol - 21, l: 10, h: 8, images: 6, ips: 3 }, (q, i) => {
    // Un petit jeu : ça saute par-dessus les obstacles
    q.brille(0, 0, 10, 8, '#4a2a8a'); q.brille(0, 6, 10, 2, '#ff5ce1'); q.brille(2, 4 - [0, 2, 3, 2, 0, 0][i]!, 2, 2, '#ffe27a'); q.brille(9 - ((i * 2) % 10), 4, 1, 2, '#5cff9d')
    q.halo(5, 4, 14, '#c88aff', 0.3)
  })

  // Posters et drapeau, autant que le mur en laisse la place
  const poster = (a: number, fond: string, sujet: string, bas: string) => { p.brille(a, sol - 30, 10, 13, '#ffffff'); p.brille(a + 1, sol - 29, 8, 11, fond); p.brille(a + 3, sol - 27, 4, 4, sujet); p.brille(a + 2, sol - 23, 6, 3, bas) }
  const drapeau = (a: number) => {
    const y = sol - 29
    p.brille(a, y, 17, 12, '#ffffff'); p.brille(a + 1, y + 1, 15, 10, '#24386e')
    for (let i = 0; i < 15; i++) { const d = Math.round((i * 9) / 14); p.brille(a + 1 + i, y + 1 + d, 1, 1, '#ffffff'); p.brille(a + 1 + i, y + 10 - d, 1, 1, '#ffffff') }
    p.brille(a + 7, y + 1, 3, 10, '#ffffff'); p.brille(a + 1, y + 4, 15, 4, '#ffffff'); p.brille(a + 8, y + 1, 1, 10, '#d82a44'); p.brille(a + 1, y + 5, 15, 2, '#d82a44')
  }
  let mur = bureau + 23
  const fin = cx + cl - 2
  for (const [large, peindre] of [
    [10, (a: number) => poster(a, '#14143c', '#8fe8ff', '#ff5ce1')], [17, drapeau],
    [10, (a: number) => poster(a, '#ff9a6a', '#ffe27a', '#2a6ab0')], [10, (a: number) => poster(a, '#7a1c2c', '#ffb03a', '#3cb878')],
  ] as const) if (mur + large <= fin) { peindre(mur); mur += large + 3 }

  // Pouf bordeaux
  p.brille(pouf, sol - 6, 13, 6, '#8a2040'); p.brille(pouf + 1, sol - 7, 11, 1, '#b03a5a'); p.brille(pouf, sol - 1, 13, 1, '#5a1430')
  // Grand lit
  const bout = lit + lLit
  p.brille(lit, sol - 15, 2, 15, '#7a4e30'); p.brille(bout - 2, sol - 10, 2, 10, '#7a4e30'); p.brille(lit + 2, sol - 4, lLit - 4, 3, '#7a4e30')
  p.brille(lit + 2, sol - 9, lLit - 4, 5, '#ffffff'); p.brille(lit + 2, sol - 12, 8, 4, '#ffffff'); p.brille(lit + 3, sol - 11, 6, 1, '#c8cce2')
  p.brille(lit + 10, sol - 10, lLit - 12, 6, '#3a5aa8'); p.brille(lit + 10, sol - 10, lLit - 12, 1, '#7a9ae0')
  for (let i = lit + 13; i < bout - 3; i += 5) p.brille(i, sol - 8, 1, 1, '#ffffff')
  p.halo(x + l / 2, sol - 16, 54, '#ffe0c0', 0.16)
}
