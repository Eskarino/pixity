import { accrochesImmeuble, cheminsImmeuble, definirTruc, dessinerImmeuble, eclaireBoutique, enseigne, HABITS, offresImmeuble, planImmeuble, toitLibreImmeuble, type Offre, type Pinceau } from '@/kit'

const PAS = 16, COIN = 27

/** Une laverie ouverte toute la nuit : les tambours tournent, on attend son linge sur le banc. */
export default definirTruc({
  id: 'laverie',
  nom: 'Laverie',
  categorie: 'batiment',
  etiquettes: ['calme'],
  apparition: { ou: ['rue'], frequence: 0.65, largeur: [90, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { toits: ['terrasse', 'terrasse', 'gradin'], enseignes: ['洗濯', 'コインランドリー', '団地'] })
    const { x, l } = plan.boutique, n = Math.max(2, Math.floor((l - COIN - 5) / PAS))
    return {
      ...plan, machines: Array.from({ length: n }, (_, i) => x + 4 + i * PAS), banc: x + l - COIN,
      // Deux rangées de tambours : certains sont vides
      linge: Array.from({ length: n * 2 }, () => (alea.chance(0.7) ? [alea.choisir(HABITS), alea.choisir(HABITS)] : null)),
      teinte: alea.choisir(['#4a9ac8', '#4ab0a4', '#7a8ad0']),
    }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresImmeuble(moi),
    ...moi.machines.map((x): Offre => ({ service: 'lessive', x: x + 7, y: moi.h, pour: ['humain'], pose: 'dos' })),
    ...[6, 17].map((dx): Offre => ({ service: 'lessive', x: moi.banc + dx, y: moi.h, pour: ['humain'], pose: 'banc' })),
    // Le dessus de la dernière machine est tiède : place réservée
    { service: 'perchoir', x: moi.machines.at(-1)! + 7, y: moi.h - 20, etiquettes: ['hauteur'], pour: ['petit'] },
    { service: 'abri', x: moi.banc - 2, y: moi.h, places: 2 },
  ],
  chemins: cheminsImmeuble,
  accroches: accrochesImmeuble,
  toitLibre: toitLibreImmeuble,
  eclaire: eclaireBoutique,

  apparence: {
    dessiner(p, moi) {
      dessinerImmeuble(p, moi)
      const { x, y, l } = moi.boutique, sol = moi.h, c = moi.teinte, bx = moi.banc
      p.rect(x, y + 6, l, 44, '#dfe6ee')
      p.brille(x + 2, y + 11, l - 4, 39, '#b4d0d8')
      // Carrelage, et une frise de couleur
      for (let i = y + 17; i < sol - 4; i += 6) p.brille(x + 2, i, l - 4, 1, '#a4c2cc')
      p.brille(x + 2, y + 12, l - 4, 1, '#ffffff')
      p.brille(x + 2, sol - 4, l - 4, 4, '#8aa4b4')

      const caisse = (cx: number, cy: number) => {
        p.brille(cx, cy, 15, 18, '#e8eef4'); p.brille(cx, cy, 15, 1, '#ffffff'); p.brille(cx + 14, cy, 1, 18, '#a8b8c8'); p.brille(cx, cy + 17, 15, 1, '#8a9cb0')
        p.brille(cx + 2, cy + 2, 5, 1, c); p.brille(cx + 11, cy + 2, 2, 1, '#ffb03a')
        p.ellipse(cx + 7, cy + 10, 6, 6, '#8a9cb0', true)
      }
      const derniere = moi.machines.length - 1
      moi.machines.forEach((mx, i) => { caisse(mx, sol - 20); if (i < derniere) caisse(mx, sol - 38) })
      // Au-dessus de la dernière, l'étagère à lessive
      const ex = moi.machines[derniere]!
      p.brille(ex, y + 19, 14, 1, '#7a8ca0')
      for (const [dx, h, k] of [[1, 5, '#e0465f'], [5, 4, '#ffcf4a'], [9, 5, '#3f7fe0']] as const) { p.brille(ex + dx, y + 19 - h, 3, h, k); p.brille(ex + dx, y + 19 - h, 3, 1, '#ffffff') }
      // Tous les tambours en une seule image animée
      p.piece({ x: x + 4, y: sol - 38, l: moi.machines.length * PAS, h: 36, images: 8, ips: 7 }, (q, i) => {
        moi.machines.forEach((_, k) => [0, 1].forEach((r) => {
          if (r || k < derniere) tambour(q, k * PAS + 7, r * 18 + 10, moi.linge[k * 2 + r]!, r ? i : (i * 3 + k) % 8)
        }))
      })
      p.brille(x + 2, y + 11, l - 4, 1, '#ffffff')
      p.halo(x + l / 2, sol - 16, 56, '#c8f0ff', 0.16)

      // Le coin d'attente : horaires, banc, panier
      p.brille(bx + 4, y + 17, 15, 10, '#ffffff'); p.brille(bx + 4, y + 17, 15, 2, c)
      for (const [r, n] of [[0, 9], [1, 6], [2, 8]] as const) p.brille(bx + 6, y + 21 + r * 2, n, 1, '#8a9cb0')
      p.brille(bx, sol - 13, 23, 3, c); p.brille(bx, sol - 7, 23, 2, c); p.brille(bx, sol - 13, 23, 1, '#ffffff'); p.brille(bx, sol - 7, 23, 1, '#ffffff')
      for (const dx of [2, 20]) p.rect(bx + dx, sol - 10, 1, 10, '#6a7c94')

      p.devant(() => {
        p.rect(x - 1, y + 3, l + 2, 8, c); p.rect(x - 1, y + 3, l + 2, 1, '#ffffff'); p.rect(x - 1, y + 10, l + 2, 1, '#4a5a70')
        for (let i = x + 4; i < x + l - 4; i += 9) { p.brille(i, y + 6, 2, 2, '#ffffff'); p.brille(i + 4, y + 5, 1, 1, '#ffffff') }
        enseigne(p, x + l / 2, y - 9, { texte: 'LAUNDRY', couleur: '#8fd8ff' })
      })
    },
  },
})

/** Le linge glisse au fond, remonte, puis retombe. */
function tambour(q: Pinceau, cx: number, cy: number, linge: string[] | null, i: number) {
  q.ellipse(cx, cy, 4, 4, linge ? '#4a7a9c' : '#3a4a64', true)
  if (linge) {
    const a = (i / 8) * Math.PI * 2
    linge.forEach((c, k) => { const b = a + k * 2.6; q.brille(cx - 1 + Math.round(Math.cos(b) * 2), cy - 1 + Math.round(Math.sin(b) * 2), 3, 2, c) })
    q.brille(cx + Math.round(Math.cos(a + 4) * 3), cy + Math.round(Math.sin(a + 4) * 3), 1, 1, '#ffffff')
  }
  q.brille(cx - 3, cy - 2, 1, 2, '#c8ecff'); q.brille(cx - 2, cy - 3, 1, 1, '#c8ecff')
}
