import { definirTruc, GALERIE, NEONS } from '@/kit'

const KIOSQUE = 46

/** Tube antigravité : monte de la rue aux galeries, en s'arrêtant à chaque niveau. N'apparaît que là où il y en a une. */
export default definirTruc({
  id: 'tube-ascenseur',
  nom: 'Tube ascenseur',
  categorie: 'decor',
  etiquettes: ['liaison'],
  apparition: { ou: ['liaison'], frequence: 1 },

  creer: (alea, place) => ({ l: place.largeur, h: place.hauteur + KIOSQUE, niveaux: Array.from({ length: Math.round(place.hauteur / GALERIE) + 1 }, (_, i) => place.hauteur + KIOSQUE - i * GALERIE), cx: Math.round(place.largeur / 2), neon: alea.choisir(NEONS), bancs: alea.chance(0.7) }),
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  chemins: (moi) => [{ type: 'ascenseur', points: moi.niveaux.map((y) => [moi.cx, y] as [number, number]) }],
  offre: (moi) => [{ service: 'abri', x: moi.cx - 26, y: moi.h, places: 1 }, { service: 'abri', x: moi.cx + 26, y: KIOSQUE, places: 1 }],

  apparence: {
    dessiner(p, moi) {
      const { cx, h, l } = moi
      // Piliers qui portent la dalle
      for (const x of [4, l - 16]) {
        p.rect(x, KIOSQUE, 12, h - KIOSQUE, '#6c6a92')
        p.rect(x, KIOSQUE, 2, h - KIOSQUE, '#9a98c2')
        p.rect(x + 9, KIOSQUE, 3, h - KIOSQUE, '#454268')
        for (let y = h - 24; y > KIOSQUE + 60; y -= 44) { p.rect(x - 1, y, 14, 4, '#8a88b2'); p.brille(x + 3, y + 1, 6, 1, moi.neon) }
        p.rect(x - 3, h - 8, 18, 8, '#55527c')
        p.rect(x - 3, h - 8, 18, 1, '#9a98c2')
      }
      // Fond du tube et anneaux de lumière qui montent
      p.rect(cx - 13, 14, 26, h - 14, '#3a4a7c')
      p.lueur(cx - 13, 14, 26, h - 14, '#1c3a78')
      p.lueur(cx - 5, 14, 10, h - 14, '#2c5aa0')
      for (let y = 20; y < h - 8; y += 40)
        p.piece({ x: cx - 12, y, l: 24, h: 40, images: 8, ips: 10 }, (q, i) => {
          const d = 39 - i * 5
          q.brille(0, d, 24, 1, '#7affff')
          q.lueur(3, d + 1, 18, 1, '#3a9ad0')
          if (y % 80 === 20) q.halo(12, 20, 26, '#4de8ff', 0.16)
        })
      const accueil = (sol: number) => {
        for (const s of [-1, 1]) {
          p.rect(cx + s * 16 - 2, sol - 32, 4, 32, '#8a88b2')
          p.brille(cx + s * 16 - 1, sol - 28, 1, 24, moi.neon)
        }
        p.rect(cx - 21, sol - 37, 42, 6, '#55527c')
        p.rect(cx - 21, sol - 37, 42, 1, '#b4b2d6')
        p.piece({ x: cx - 7, y: sol - 46, l: 14, h: 9, images: 2, ips: 2, vie: 'neon' }, (q, i) => {
          q.rect(0, 0, 14, 9, '#2a2244')
          for (let k = 0; k < 3; k++) { q.brille(3 - k, 2 + k + i, 1, 1, moi.neon); q.brille(3 + k, 2 + k + i, 1, 1, moi.neon); q.brille(10 - k, 6 - k - i + 1, 1, 1, '#ffffff'); q.brille(10 + k, 6 - k - i + 1, 1, 1, '#ffffff') }
          q.halo(7, 4, 20, moi.neon, 0.4)
        })
        p.halo(cx, sol - 6, 36, '#4de8ff', 0.3)
        if (moi.bancs) for (const x of [cx - 38, cx + 26]) if (x > 16 && x < l - 28) {
          p.rect(x, sol - 6, 12, 6, '#a5583c')
          p.rect(x + 1, sol - 14, 10, 8, '#3f8a5a')
          p.rect(x + 3, sol - 18, 6, 4, '#5cae72')
        }
      }
      moi.niveaux.forEach(accueil)
      // Reflets de la vitre, devant les passagers
      p.devant(() => {
        p.rect(cx - 14, 14, 1, h - 14, '#a8d8f0')
        p.rect(cx + 13, 14, 1, h - 14, '#6a9ac8')
        p.rect(cx - 10, 14, 2, h - 14, '#ffffff30')
        for (let y = h - 60; y > KIOSQUE; y -= 40) p.rect(cx - 15, y, 30, 2, '#8a88b2')
      })
    },
  },
})
