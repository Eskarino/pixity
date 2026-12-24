import { definirTruc } from '@/kit'

export default definirTruc({
  id: 'cables-lanternes',
  nom: 'Câbles et lanternes',
  categorie: 'decor',
  etiquettes: ['aerien'],
  apparition: { ou: ['aerien'], frequence: 2.6, altitude: [24, 92] },

  creer: (alea) => ({ l: alea.entier(90, 190), fleche: alea.entier(10, 24), lanternes: alea.chance(0.6), rouge: alea.chance(0.75) }),
  taille: (moi) => ({ l: moi.l, h: moi.fleche + 16 }),

  apparence: {
    dessiner(p, moi) {
      const y = (x: number) => Math.round(4 * moi.fleche * (x / moi.l) * (1 - x / moi.l))
      for (let x = 0; x <= moi.l; x++) p.rect(x, y(x), 1, 1, '#2a2440')
      if (!moi.lanternes) return
      const couleur = moi.rouge ? '#ff6a45' : '#ffd070'
      for (let x = 16; x < moi.l - 10; x += 26)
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
