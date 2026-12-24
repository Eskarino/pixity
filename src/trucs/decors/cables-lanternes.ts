import { crochet, definirTruc, tendreCable, yCable } from '@/kit'

export default definirTruc({
  id: 'cables-lanternes',
  nom: 'Câbles et lanternes',
  categorie: 'decor',
  etiquettes: ['aerien'],
  apparition: { ou: ['aerien'], frequence: 2.6, tendu: [55, 190] },

  creer: (alea, place) => ({ ...tendreCable(alea, place, 16), lanternes: alea.chance(0.6), rouge: alea.chance(0.75) }),
  taille: (moi) => ({ l: moi.l, h: Math.max(moi.y1, moi.y2) + moi.fleche + 16 }),

  apparence: {
    dessiner(p, moi) {
      const y = (x: number) => Math.round(yCable(moi, x))
      // Sur une forte pente, chaque colonne rejoint la suivante : pas de trou dans le câble.
      for (let x = 0; x < moi.l; x++) p.rect(x, Math.min(y(x), y(x + 1)), 1, Math.max(1, Math.abs(y(x + 1) - y(x))), '#2a2440')
      crochet(p, 0, moi.y1)
      crochet(p, moi.l, moi.y2)
      if (!moi.lanternes) return
      const couleur = moi.rouge ? '#ff6a45' : '#ffd070'
      const n = Math.max(1, Math.round(moi.l / 26) - 1)
      for (let i = 1, x; (x = Math.round((i * moi.l) / (n + 1))), i <= n; i++)
        p.piece({ x: x - 5, y: y(x) + 1, l: 11, h: 14, images: 4, ips: 1.6, vie: 'neon' }, (q, i) => {
          const s = [0, 1, 0, -1][i]!
          q.rect(5, 0, 1, 3, '#2a2440')
          q.rect(3 + s, 2, 5, 1, '#4a2420')
          q.brille(2 + s, 3, 7, 8, couleur)
          q.brille(4 + s, 3, 3, 8, '#ffd9a0')
          q.rect(3 + s, 11, 5, 1, '#4a2420')
          q.brille(5 + s, 12, 1, 2, couleur)
          q.halo(5, 7, 17, moi.rouge ? '#ff8a4a' : '#ffd070', 0.4)
        })
    },
  },
})
