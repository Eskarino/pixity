import { accrochesImmeuble, cheminsImmeuble, definirTruc, dessinerImmeuble, eclaireBoutique, enseigne, HABITS, offresImmeuble, planImmeuble, toitLibreImmeuble, type Offre } from '@/kit'

const TENUES = ['robe', 'manteau', 'veste'] as const

export default definirTruc({
  id: 'boutique-mode',
  nom: 'Boutique de fringues',
  categorie: 'batiment',
  etiquettes: ['boutique'],
  apparition: { ou: ['rue'], frequence: 0.45, largeur: [90, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { toits: ['terrasse', 'gradin', 'piste'], enseignes: ['古着', 'ファッション', '電脳堂'] })
    const { x, l } = plan.boutique
    const mannequins = Array.from({ length: Math.floor((l - 34) / 17) }, (_, i) => ({ x: x + 5 + i * 17, tenue: alea.choisir(TENUES), haut: alea.choisir(HABITS), bas: alea.choisir(HABITS) }))
    return { ...plan, mannequins, porte: x + l - 24, neon: alea.choisir(['#ff5ce1', '#9d7bff', '#4de8ff']), cintres: Array.from({ length: 40 }, () => alea.choisir(HABITS)) }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresImmeuble(moi),
    ...moi.mannequins.map((m): Offre => ({ service: 'achats', x: m.x + 14, y: moi.h, pour: ['humain'], pose: 'dos' })),
    { service: 'achats', x: moi.porte + 10, y: moi.h, places: 3, pour: ['humain'], cache: true },
    { service: 'abri', x: moi.porte - 3, y: moi.h },
  ],
  chemins: cheminsImmeuble,
  accroches: accrochesImmeuble,
  toitLibre: toitLibreImmeuble,
  eclaire: eclaireBoutique,

  apparence: {
    dessiner(p, moi) {
      dessinerImmeuble(p, moi)
      const { x, y, l } = moi.boutique, sol = moi.h
      p.rect(x, y + 4, l, 46, '#3c3450')
      p.brille(x + 2, y + 10, l - 4, 34, '#8a5a86')
      p.brille(x + 2, y + 10, l - 4, 3, '#f0d0e4')
      p.brille(x + 2, sol - 12, l - 4, 6, '#6a4470')
      // Portants au fond
      p.brille(x + 5, y + 17, l - 34, 1, '#e8c8dc')
      moi.cintres.forEach((c, i) => {
        const cx = x + 7 + i * 4
        if (cx < moi.porte - 5) p.brille(cx, y + 18, 3, 7 + (i % 3), c + '90')
      })
      // Estrade et mannequins sous leurs spots
      p.rect(x, sol - 6, l, 6, '#58496c')
      p.rect(x, sol - 6, l, 1, '#a898bc')
      for (const m of moi.mannequins) {
        const my = sol - 32
        p.brille(m.x + 2, y + 11, 4, 1, '#ffffff')
        p.lueur(m.x - 1, y + 12, 11, 32, '#ffe0f030')
        p.brille(m.x + 2, my, 4, 5, '#fff4ea')
        p.brille(m.x + 3, my + 5, 2, 1, '#d8c8c0')
        if (m.tenue === 'robe') {
          p.brille(m.x + 1, my + 6, 6, 6, m.haut)
          for (let i = 0; i < 9; i++) p.brille(m.x + 1 - (i >> 2), my + 12 + i, 6 + 2 * (i >> 2), 1, m.haut)
          p.brille(m.x + 1, my + 11, 6, 1, m.bas)
          p.brille(m.x + 3, my + 21, 2, 5, '#fff4ea')
        } else {
          const long = m.tenue === 'manteau' ? 14 : 8
          p.brille(m.x + 1, my + long, 2, 26 - long, m.bas)
          p.brille(m.x + 5, my + long, 2, 26 - long, m.bas)
          p.brille(m.x, my + 6, 8, long, m.haut)
          p.brille(m.x + 3, my + 6, 2, long - 1, '#fff4ea')
          p.brille(m.x - 1, my + 7, 1, 7, m.haut)
          p.brille(m.x + 8, my + 7, 1, 7, m.haut)
        }
      }
      // Porte
      const px = moi.porte
      p.rect(px - 1, y + 10, 23, 40, '#2c2440')
      p.brille(px + 1, y + 12, 19, 38, '#c890b4')
      p.brille(px + 5, y + 18, 10, 20, '#a8709a')
      p.brille(px + 5, y + 26, 10, 2, moi.neon)
      p.rect(px + 10, y + 12, 1, 38, '#8a7a94')
      p.rect(px + 8, sol - 22, 1, 8, '#ffe08a')
      p.rect(px + 12, sol - 22, 1, 8, '#ffe08a')
      p.halo(x + l / 2, sol - 14, 58, '#ffb0dc', 0.16)
      p.ombre(x, y + 9, l, 3, 0.25)
      p.devant(() => {
        p.rect(x - 2, y, l + 4, 9, '#2c2440')
        p.rect(x - 2, y, l + 4, 1, '#8a7aa4')
        p.brille(x - 2, y + 8, l + 4, 1, moi.neon)
        enseigne(p, x + l / 2 - 11, y - 10, { texte: 'FASHION', couleur: moi.neon })
        // Cintre au néon
        p.piece({ x: x + l / 2 + 15, y: y - 10, l: 19, h: 15, vie: 'neon' }, (q) => {
          q.rect(0, 0, 19, 15, '#2a2244')
          q.brille(9, 2, 2, 1, '#fff6ff')
          q.brille(11, 3, 1, 2, '#fff6ff')
          q.brille(9, 5, 2, 1, '#fff6ff')
          for (let i = 0; i < 7; i++) { q.brille(8 - i, 6 + (i >> 1), 1, 1, '#fff6ff'); q.brille(10 + i, 6 + (i >> 1), 1, 1, '#fff6ff') }
          q.brille(2, 10, 15, 1, '#fff6ff')
          q.halo(9, 7, 20, moi.neon, 0.35)
        })
      })
    },
  },
})
