import { accrochesImmeuble, cheminsImmeuble, definirTruc, dessinerImmeuble, eclaireBoutique, enseigne, offresImmeuble, planImmeuble, toitLibreImmeuble, TRINQUER, type Offre } from '@/kit'

export default definirTruc({
  id: 'bar',
  nom: 'Bar à néons',
  categorie: 'batiment',
  etiquettes: ['boutique', 'nocturne'],
  apparition: { ou: ['rue'], frequence: 0.8, largeur: [90, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { toits: ['terrasse', 'piste', 'tuiles'], enseignes: ['酒場', 'カラオケ', 'バー', 'ホテル'] })
    const { x, l } = plan.boutique
    const [neon, neon2] = alea.choisir([['#ff5ce1', '#4de8ff'], ['#9d7bff', '#ff4d6d'], ['#4de8ff', '#ffb03a'], ['#ff4d6d', '#5cff9d']] as const)
    return {
      ...plan, neon, neon2,
      sieges: Array.from({ length: Math.floor((l - 12) / 16) }, (_, i) => x + 14 + i * 16),
      bouteilles: Array.from({ length: 60 }, () => alea.choisir(['#5cff9d', '#ffb03a', '#4de8ff', '#ff6a8a', '#d8b0ff', '#fff0b0'])),
    }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresImmeuble(moi),
    ...moi.sieges.map((x): Offre => ({ service: 'verre', x, y: moi.h, pour: ['humain'], pose: 'assis', geste: TRINQUER })),
  ],
  chemins: cheminsImmeuble,
  accroches: accrochesImmeuble,
  toitLibre: toitLibreImmeuble,
  eclaire: eclaireBoutique,

  apparence: {
    dessiner(p, moi) {
      dessinerImmeuble(p, moi)
      const { x, y, l } = moi.boutique, sol = moi.h, cx = Math.round(x + l / 2)
      // Salle sombre, mur du fond baigné de couleur
      p.rect(x, y + 4, l, 46, '#241a3c')
      p.brille(x + 2, y + 7, l - 4, 43, '#2a1548')
      p.lueur(x + 2, y + 7, l - 4, 14, moi.neon + '38')
      p.lueur(x + 2, y + 21, l - 4, 10, moi.neon2 + '28')
      // Bouteilles rétroéclairées
      let k = 0
      for (const ry of [y + 19, y + 29]) {
        p.brille(x + 6, ry, l - 12, 1, moi.neon2)
        for (let i = x + 7; i < x + l - 8; i += 4) {
          const h = 4 + (k * 5) % 3
          p.brille(i, ry - h, 2, h, moi.bouteilles[k++ % 60]!)
          p.brille(i, ry - h - 1, 1, 1, '#ffffff')
        }
      }
      // Barman qui secoue son shaker
      p.piece({ x: cx - 9, y: y + 15, l: 18, h: 20, images: 4, ips: 5 }, (q, i) => {
        q.brille(5, 2, 7, 6, '#e0a880')
        q.brille(5, 0, 7, 3, '#2a1a28')
        q.brille(4, 8, 9, 12, '#e8e6ff')
        q.brille(7, 8, 3, 12, '#3a2a50')
        q.brille(13, 5 + (i % 2) * 3, 2, 4, '#e0a880')
        q.brille(13, 2 + (i % 2) * 3, 3, 4, '#d8f0ff')
      })
      // Comptoir au liseré lumineux
      p.brille(x + 1, sol - 17, l - 2, 2, '#c8b8f0')
      p.rect(x + 1, sol - 15, l - 2, 15, '#3a2a5c')
      p.brille(x + 1, sol - 14, l - 2, 1, moi.neon)
      p.brille(x + 1, sol - 2, l - 2, 1, moi.neon2)
      for (let i = x + 8; i < x + l - 4; i += 10) p.rect(i, sol - 12, 1, 9, '#251a40')
      moi.sieges.forEach((s, i) => {
        p.brille(s + 5, sol - 20, 2, 3, moi.bouteilles[i]!)
        p.rect(s - 3, sol - 7, 7, 2, '#8a5cf0')
        p.rect(s, sol - 5, 1, 5, '#a9afc8')
        p.rect(s - 2, sol - 1, 5, 1, '#767c9c')
      })
      p.halo(cx, sol - 24, 58, moi.neon, 0.35)
      p.halo(cx, sol, 46, moi.neon2, 0.25)
      p.ombre(x, y + 7, l, 3, 0.4)
      p.devant(() => {
        // Cadre de néon autour de la vitrine
        p.rect(x - 2, y + 1, l + 4, 5, '#30244e')
        p.brille(x - 1, y + 5, l + 2, 1, moi.neon)
        for (const ex of [x - 1, x + l]) p.brille(ex, y + 5, 1, 45, moi.neon)
        enseigne(p, cx - 8, y - 12, { texte: 'BAR', couleur: moi.neon })
        // Verre à cocktail qui se remplit
        p.piece({ x: cx + 9, y: y - 17, l: 21, h: 23, images: 6, ips: 2, vie: 'neon' }, (q, i) => {
          q.rect(0, 0, 21, 23, '#2a2244')
          for (let d = 0; d < 8; d++) { q.brille(3 + d, 4 + d, 1, 1, moi.neon2); q.brille(17 - d, 4 + d, 1, 1, moi.neon2) }
          q.brille(3, 4, 15, 1, moi.neon2)
          q.brille(10, 12, 1, 6, moi.neon2)
          q.brille(7, 18, 7, 1, moi.neon2)
          for (let d = 0; d < Math.min(i, 5); d++) q.brille(10 - d, 10 - d, 1 + d * 2, 1, moi.neon)
          q.brille(14, 1, 3, 3, '#5cff9d')
          q.halo(10, 10, 26, moi.neon2, 0.35)
        })
      })
    },
  },
})
