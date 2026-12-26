import { definirTruc, enseigne, TRINQUER, type Offre } from '@/kit'

const H = 48
const BOUTEILLES = ['#5cff9d', '#ffb03a', '#4de8ff', '#ff6a8a', '#d8b0ff', '#fff0b0']
const GUIRLANDE = ['#ffe2a0', '#ffcf6e', '#ffe2a0', '#ff9ad5']

/** Bar à ciel ouvert, sur le toit d'un immeuble : comptoir sous un auvent, guirlandes, et un coin pour admirer la vue. */
export default definirTruc({
  id: 'bar-rooftop',
  nom: 'Bar en rooftop',
  categorie: 'decor',
  etiquettes: ['nocturne'],
  apparition: { ou: ['toit-libre'], frequence: 0.2, min: 1, max: 3 },

  creer: (alea, place) => {
    const l = Math.min(110, place.largeur), coin = l >= 78 ? 28 : 0, gauche = alea.chance(0.5)
    const [neon, neon2] = alea.choisir([['#ff5ce1', '#4de8ff'], ['#9d7bff', '#ffb03a'], ['#4de8ff', '#ff5ce1'], ['#ff4d6d', '#ffb03a']] as const)
    const x = gauche ? coin : 0, c = l - coin
    return {
      l, neon, neon2, x, c, // comptoir
      coin: coin ? (gauche ? 0 : c) : null,
      nom: alea.choisir(['SKY BAR', 'ROOFTOP', 'MOON', 'CLOUD 9'].filter((t) => t.length * 6 + 8 <= c)),
      sieges: Array.from({ length: Math.floor((c - 8) / 15) }, (_, i) => x + 11 + i * 15),
      bouteilles: Array.from({ length: 24 }, () => alea.choisir(BOUTEILLES)),
      peau: alea.choisir(['#f2c29b', '#c08457', '#8f5a3a']),
    }
  },
  taille: (moi) => ({ l: moi.l, h: H }),

  offre: (moi) => [
    ...moi.sieges.map((x): Offre => ({ service: 'verre', x, y: H, pour: ['humain'], pose: 'assis', attrait: 2, geste: TRINQUER })),
    ...(moi.coin === null ? [] : [5, 23].map((dx): Offre => ({ service: 'point-de-vue', x: moi.coin! + dx, y: H, pour: ['humain'], pose: { debout: 3, fumer: 2 } }))),
  ],
  eclaire: (moi) => [{ x: moi.l / 2, y: H, rayon: moi.l * 0.7, couleur: '#ffd9b0', force: 0.8 }],

  apparence: {
    dessiner(p, moi) {
      const { x, c, l } = moi, cx = Math.round(x + c / 2)
      // Fond vitré : on devine la ville derrière
      p.rect(x + 2, 18, c - 4, H - 18, '#2a1f48c8')
      p.lueur(x + 2, 18, c - 4, 14, moi.neon + '30')
      // Étagère rétroéclairée
      p.brille(x + 5, 29, c - 10, 1, moi.neon2)
      for (let i = x + 6, k = 0; i < x + c - 7; i += 4, k++) {
        const h = 4 + (k * 5) % 3
        p.brille(i, 29 - h, 2, h, moi.bouteilles[k % 24]!)
        p.brille(i, 28 - h, 1, 1, '#ffffff')
      }
      // Quelqu'un prépare les verres, d'un bout à l'autre du comptoir
      p.piece({ x: cx - 9, y: 17, l: 18, h: 16, images: 6, ips: 2.5 }, (q, i) => {
        const dx = [0, 1, 2, 2, 1, 0][i]!
        q.brille(4 + dx, 3, 6, 5, moi.peau)
        q.brille(4 + dx, 1, 6, 3, '#2b2233')
        q.brille(3 + dx, 8, 8, 8, '#f4f2ff')
        q.brille(6 + dx, 8, 2, 8, moi.neon)
        q.brille(11 + dx, 8 + (i % 2), 2, 3, moi.peau)
        q.brille(12 + dx, 5 + (i % 2), 2, 3, '#d8f0ff')
      })
      // Comptoir en bois et tabourets
      p.brille(x + 1, H - 16, c - 2, 2, '#ffe2c0')
      p.rect(x + 1, H - 14, c - 2, 14, '#7a4a38')
      for (let i = x + 5; i < x + c - 2; i += 6) p.rect(i, H - 13, 1, 13, '#5c3428')
      p.brille(x + 1, H - 13, c - 2, 1, moi.neon)
      moi.sieges.forEach((s, i) => {
        p.brille(s + 5, H - 19, 2, 3, moi.bouteilles[i]!)
        p.rect(s - 3, H - 7, 7, 2, moi.neon2)
        p.rect(s, H - 5, 1, 5, '#a9afc8')
        p.rect(s - 2, H - 1, 5, 1, '#767c9c')
      })
      // Poteaux et auvent
      for (const px of [x, x + c - 2]) { p.rect(px, 14, 2, H - 14, '#8a5a44'); p.rect(px, 14, 1, H - 14, '#b07a58') }
      p.rect(x - 2, 11, c + 4, 4, '#3a2a5c')
      p.rect(x - 2, 11, c + 4, 1, '#8d89b4')
      p.brille(x - 1, 14, c + 2, 1, moi.neon2)
      for (let i = x; i < x + c; i += 8) { p.rect(i, 15, 4, 3, '#f4e8f0'); p.rect(i + 4, 15, 4, 3, moi.neon) }
      p.ombre(x + 2, 18, c - 4, 2, 0.35)
      enseigne(p, cx, -4, { texte: moi.nom, couleur: moi.neon })
      // Coin vue : palmier en pot, mange-debout et sa bougie, guirlande jusqu'au poteau
      if (moi.coin !== null) {
        const k = moi.coin, bord = k ? k + 26 : k, pot = k ? k + 21 : k + 2
        p.rect(bord, 16, 1, H - 16, '#8a5a44')
        const [a, b] = k ? [x + c, bord] : [bord, x]
        for (let i = 0; i <= b - a; i++) {
          const t = i / (b - a), y = Math.round(16 + 20 * t * (1 - t))
          p.rect(a + i, y, 1, 1, '#4a4868')
          if (i % 5 === 3) { p.brille(a + i, y + 1, 2, 2, GUIRLANDE[i % 4]!); p.halo(a + i + 1, y + 2, 7, '#ffd98a', 0.4) }
        }
        p.rect(k + 10, H - 12, 9, 1, '#f4e8f0')
        p.rect(k + 14, H - 11, 1, 10, '#a9afc8')
        p.rect(k + 12, H - 1, 5, 1, '#767c9c')
        p.brille(k + 14, H - 14, 1, 2, '#ffcf6e')
        p.halo(k + 14, H - 13, 12, '#ffb03a', 0.5)
        p.rect(pot, H - 6, 6, 6, '#a5583c')
        p.rect(pot, H - 6, 6, 1, '#cc7a58')
        p.rect(pot + 2, H - 17, 2, 11, '#7a5238')
        for (const [dx, dy, ll] of [[-3, -19, 5], [4, -19, 5], [-4, -17, 3], [7, -17, 3], [0, -21, 6]] as const) p.rect(pot + dx, H + dy, ll, 2, dy === -21 ? '#5cae72' : '#3f8a5a')
      }
      p.halo(cx, 30, 44, moi.neon, 0.3)
      p.halo(l / 2, H, 40, '#ffd9b0', 0.2)
    },
  },
})
