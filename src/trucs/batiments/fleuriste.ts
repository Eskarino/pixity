import { accrochesImmeuble, auvent, cheminsImmeuble, definirTruc, dessinerImmeuble, eclaireBoutique, enseigne, offresImmeuble, planImmeuble, toitLibreImmeuble, type Offre, type Pinceau } from '@/kit'

const FLEURS = ['#ff6a8a', '#ffd04a', '#ffffff', '#c88aff', '#ff9a4a', '#ff5ce1', '#8ab8ff']

export default definirTruc({
  id: 'fleuriste',
  nom: 'Fleuriste',
  categorie: 'batiment',
  etiquettes: ['boutique'],
  apparition: { ou: ['rue'], frequence: 0.45, largeur: [90, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { toits: ['terrasse', 'tuiles', 'gradin'], enseignes: ['花屋', '喫茶店', '薬局'] })
    const { x, l } = plan.boutique
    const seaux = Array.from({ length: Math.floor((l - 8) / 11) }, (_, i) => ({ x: x + 5 + i * 11, fleur: alea.choisir(FLEURS), haut: alea.entier(0, 3) }))
    return { ...plan, seaux, fond: Array.from({ length: 24 }, () => alea.choisir(FLEURS)), store: alea.choisir(['#3f9a68', '#d86a94', '#5a9a4a']) }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresImmeuble(moi),
    // Un client tous les deux seaux
    ...moi.seaux.filter((_, i) => i % 2).map((s): Offre => ({ service: 'achats', x: s.x + 4, y: moi.h + 1, pour: ['humain'], pose: 'dos' })),
    { service: 'abri', x: moi.boutique.x + 4, y: moi.h, pour: ['petit'] },
  ],
  chemins: cheminsImmeuble,
  accroches: accrochesImmeuble,
  toitLibre: toitLibreImmeuble,
  eclaire: eclaireBoutique,

  apparence: {
    dessiner(p, moi) {
      dessinerImmeuble(p, moi)
      const { x, y, l } = moi.boutique, sol = moi.h
      p.rect(x, y + 6, l, 44, '#4a6a5c')
      p.brille(x + 2, y + 10, l - 4, 40, '#e8dca8')
      p.brille(x + 2, y + 10, l - 4, 8, '#c8b880')
      // Étagère de bouquets au fond
      moi.fond.forEach((c, i) => {
        const bx = x + 6 + i * 9
        if (bx > x + l - 10) return
        p.brille(bx + 1, y + 24, 4, 4, '#8a6a50')
        bouquet(p, bx, y + 18, c)
      })
      p.brille(x + 4, y + 28, l - 8, 1, '#8a6a4a')
      // Fleuriste, arrosoir en main
      p.piece({ x: x + Math.round(l * 0.62), y: y + 20, l: 20, h: 20, images: 4, ips: 1.4 }, (q, i) => {
        q.brille(4, 1, 6, 6, '#f2c29b')
        q.brille(3, 0, 7, 2, '#5a3520')
        q.brille(3, 2, 2, 5, '#5a3520')
        q.brille(3, 7, 8, 13, '#4a9a6a')
        q.brille(5, 9, 5, 11, '#f4f1e0')
        q.brille(11, 10, 5, 4, '#6ab0d8')
        q.brille(16, 9, 2, 1, '#6ab0d8')
        if (i % 2) q.brille(18, 11, 1, 3, '#b8e8ff')
      })
      // Gradin de seaux débordant sur le trottoir
      p.rect(x + 1, sol - 12, l - 2, 3, '#a8784e')
      p.rect(x + 1, sol - 9, l - 2, 9, '#7a5238')
      p.ombre(x + 1, sol - 9, l - 2, 2, 0.35)
      moi.seaux.forEach((s, i) => {
        const haut = i % 2 ? 0 : 9
        p.rect(s.x, sol - haut - 7, 8, 7, '#b4c4d4')
        p.rect(s.x, sol - haut - 7, 8, 1, '#e4eef6')
        p.rect(s.x + 6, sol - haut - 6, 2, 6, '#7c90a4')
        for (let k = 0; k < 4; k++) p.rect(s.x + k * 2, sol - haut - 11 - s.haut + (k % 2), 1, 5, '#3f8a5a')
        bouquet(p, s.x, sol - haut - 14 - s.haut, s.fleur)
      })
      p.halo(x + l / 2, sol - 16, 54, '#ffe8a0', 0.3)
      auvent(p, x, y + 2, l, moi.store)
      p.devant(() => {
        // Suspensions
        for (let i = x + 12; i < x + l - 8; i += 24) {
          p.rect(i + 3, y + 10, 1, 4, '#5a4a40')
          p.rect(i, y + 14, 7, 3, '#a5583c')
          p.rect(i - 1, y + 12, 9, 3, '#4b9c66')
          p.rect(i - 1, y + 15, 1, 5, '#5cae72')
          p.rect(i + 7, y + 15, 1, 7, '#5cae72')
          p.rect(i + 2, y + 11, 2, 2, moi.fond[i % 24]!)
        }
        enseigne(p, x + l / 2, y - 9, { texte: 'FLOWERS', couleur: '#5cff9d' })
      })
    },
  },
})

function bouquet(p: Pinceau, x: number, y: number, couleur: string) {
  p.brille(x, y + 3, 7, 4, '#4b9c66')
  for (const [dx, dy] of [[0, 1], [3, 0], [5, 2], [2, 3]] as const) p.brille(x + dx, y + dy, 2, 2, couleur)
}
