import { banc, cheminsEnclos, definirTruc, dessinerEnclos, eclaireEnclos, feuillage, lanternePierre, offresEnclos, planEnclos, type Offre } from '@/kit'

/** Érable, cerisier ou pin : feuillage clair, moyen, sombre */
const ARBRES = { erable: ['#f08a4a', '#d8583a', '#9a3438'], cerisier: ['#ffd4e4', '#f4a4c4', '#c4709c'], pin: ['#7ac07a', '#4a9464', '#2c6450'] } as const

/** Une respiration entre deux immeubles : un arbre, un bassin, une lanterne et un banc. */
export default definirTruc({
  id: 'jardin',
  nom: 'Petit jardin',
  categorie: 'batiment',
  etiquettes: ['calme'],
  apparition: { ou: ['rue'], frequence: 0.5, superposable: true, degage: true },

  creer(alea, place) {
    const plan = planEnclos(alea, place, 84), { x, l } = plan.lieu
    // Le bassin au milieu, l'arbre d'un côté, le banc de l'autre
    const arbreAGauche = alea.chance(0.5), large = l >= 80
    return {
      ...plan, espece: alea.choisir(['erable', 'cerisier', 'pin'] as const),
      arbre: arbreAGauche ? x + Math.round(l * 0.24) : x + l - Math.round(l * 0.24),
      banc: arbreAGauche ? x + l - 31 : x + 5,
      bassin: large ? x + Math.round(l * (arbreAGauche ? 0.48 : 0.52)) : null,
      lanterne: arbreAGauche ? x + 7 : x + l - 8,
      herbes: Array.from({ length: 30 }, () => ({ x: alea.entier(2, l - 4), h: alea.entier(2, 5) })),
    }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresEnclos(moi),
    ...[7, 19].map((dx): Offre => ({ service: 'banc', x: moi.banc + dx, y: moi.h, pour: ['humain'], pose: { banc: 4, fumer: 0.6 }, quand: moi.plan ? undefined : (c) => c.pluie < 0.2, attrait: 1.5 })),
    // Regarder les carpes
    ...(moi.bassin === null ? [] : [{ service: 'banc', x: moi.bassin, y: moi.h, pour: ['humain'], pose: 'dos' } satisfies Offre]),
    { service: 'perchoir', x: moi.arbre, y: moi.h - 3, etiquettes: ['hauteur'], pour: ['petit'] },
    { service: 'gamelle', x: moi.bassin ?? moi.lanterne, y: moi.h + 1, pour: ['petit'] },
  ],
  chemins: cheminsEnclos,
  accroches: () => [],
  eclaire: (moi) => eclaireEnclos(moi, '#ffe0a8'),

  apparence: {
    dessiner(p, moi) {
      dessinerEnclos(p, moi, '#4a6a5c', '#24443c')
      const { x, l } = moi.lieu, sol = moi.h, dehors = !moi.plan, [clair, base, sombre] = ARBRES[moi.espece]
      // Palissade de bambou au fond
      const haut = dehors ? 30 : 26
      for (let i = x + 1; i < x + l - 1; i += 4) { p.rect(i, sol - haut - ((i >> 2) % 2), 3, haut, '#a89a5c'); p.rect(i, sol - haut, 1, haut, '#ccc080'); for (const k of [8, 19]) p.rect(i, sol - k - (i % 3), 3, 1, '#84763e') }
      for (const k of [haut - 5, 11]) { p.rect(x + 1, sol - k, l - 2, 2, '#6e5c3a'); p.rect(x + 1, sol - k, l - 2, 1, '#94805a') }
      p.lueur(x + 1, sol - haut, l - 2, haut, '#ffb86014')
      // Massifs, puis mousse et gravier ratissé
      for (let i = x + 5, k = 0; i < x + l - 4; i += 11, k++) p.ellipse(i, sol - 9, 7, 4 + (k * 5) % 3, k % 2 ? '#3a7a58' : '#4a8c62')
      p.rect(x, sol - 9, l, 9, '#5c9a5e'); p.rect(x, sol - 9, l, 1, '#7cb878')
      p.rect(x + 2, sol - 5, l - 4, 5, '#c8c0ac')
      for (const k of [4, 2]) p.rect(x + 2, sol - k, l - 4, 1, '#aca48e')
      for (const h of moi.herbes) p.rect(x + h.x, sol - 6 - h.h, 1, h.h, h.x % 2 ? '#8ccc80' : '#3a7a50')
      // Bassin et carpes
      if (moi.bassin !== null) {
        const bx = moi.bassin
        p.ellipse(bx, sol - 5, 15, 4, '#8a8a9c'); p.ellipse(bx, sol - 5, 13, 3, '#3f7f9c')
        p.piece({ x: bx - 12, y: sol - 8, l: 24, h: 6, images: 12, ips: 3 }, (q, i) => {
          for (const [k, c] of [[0, '#ff7a4a'], [5, '#fff4e8']] as const) {
            const t = ((i + k) % 12) / 12, d = Math.round(Math.abs(t * 2 - 1) * 13), s = t < 0.5 ? 1 : -1
            q.rect(4 + d, k ? 3 : 1, 4, 1, c); q.rect(4 + d + (s < 0 ? -1 : 4), k ? 3 : 1, 1, 1, '#ffb890')
          }
          q.lueur(8 + (i >> 2), 2, 6, 1, '#ffe0a060')
        })
        p.rect(bx + 5, sol - 7, 4, 1, '#6ab870'); p.rect(bx - 9, sol - 4, 3, 1, '#6ab870'); p.rect(bx + 6, sol - 8, 1, 1, '#ffc4dc')
      }
      lanternePierre(p, moi.lanterne, sol - 3)
      // L'arbre
      const a = moi.arbre, r = dehors ? 24 : 12, cy = sol - (dehors ? 56 : 30)
      for (let i = 0; i < sol - 6 - cy; i++) { const w = dehors ? 3 + (i > 38 ? 2 : 0) : 2; p.rect(a - 1 + Math.round(Math.sin(i / 9) * 2), cy + i, w, 1, '#6a4a3c'); p.rect(a - 1 + Math.round(Math.sin(i / 9) * 2), cy + i, 1, 1, '#8c6650') }
      if (moi.espece === 'pin') for (const [dx, dy, t] of [[-0.5, 0.45, 0.55], [0.55, 0.15, 0.55], [-0.1, -0.35, 0.6]] as const) feuillage(p, a + Math.round(dx * r), cy + Math.round(dy * r), Math.round(t * r), [clair, base, sombre])
      else {
        feuillage(p, a, cy, r, [clair, base, sombre])
        // Quelques feuilles tombent
        p.piece({ x: a - 20, y: cy + 8, l: 40, h: sol - cy - 14, images: 16, ips: 3 }, (q, i) => {
          for (let k = 0; k < 4; k++) { const t = ((i + k * 4) % 16) / 16; q.rect(6 + k * 9 + Math.round(Math.sin(t * 9 + k) * 3), Math.round(t * (sol - cy - 16)), 2, 1, k % 2 ? base : clair) }
        })
      }
      banc(p, moi.banc, sol, 26)
      // Lucioles
      p.piece({ x: x + 4, y: sol - 30, l: l - 8, h: 22, images: 6, ips: 1.2 }, (q, i) => {
        for (let k = 0; k < 6; k++) if ((i + k) % 3) q.lueur(Math.round(((k * 37 + i * 2) % (l - 10))), (k * 7 + (i % 3)) % 20, 1, 1, '#e8ff9a')
      })
      if (dehors) p.devant(() => { for (const bx of [x, x + l - 4]) { p.rect(bx, sol - 13, 4, 13, '#8a8a9c'); p.rect(bx, sol - 13, 4, 2, '#b4b4c4'); p.rect(bx + 3, sol - 11, 1, 11, '#6c6c80') } })
    },
  },
})
