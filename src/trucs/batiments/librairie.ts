import { accrochesImmeuble, cheminsImmeuble, definirTruc, dessinerImmeuble, eclaireBoutique, enseigne, offresImmeuble, planImmeuble, toitLibreImmeuble, type Offre } from '@/kit'

const DOS = ['#c84a4a', '#3f7a9a', '#d8a83a', '#5a8a5a', '#8a5a9a', '#e8dcc0', '#3a4a7a', '#d8784a']

export default definirTruc({
  id: 'librairie',
  nom: 'Librairie',
  categorie: 'batiment',
  etiquettes: ['boutique', 'calme'],
  apparition: { ou: ['rue'], frequence: 0.45, largeur: [90, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { enseignes: ['本屋', 'まんが', '古本', '喫茶店'] })
    const { x, l } = plan.boutique
    return {
      ...plan,
      boiserie: alea.choisir(['#2f6a5c', '#7a3a3a', '#34508a', '#6a4a30']),
      livres: Array.from({ length: 160 }, () => ({ c: alea.choisir(DOS), h: alea.entier(4, 6), l: alea.entier(1, 2) })),
      porte: x + Math.round(l / 2) - 8,
      lecteurs: Array.from({ length: Math.floor(l / 18) }, (_, i) => x + 9 + i * 18).filter((lx) => Math.abs(lx - x - l / 2) > 14),
    }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresImmeuble(moi),
    ...moi.lecteurs.map((x): Offre => ({ service: 'achats', x, y: moi.h, pour: ['humain'], pose: 'dos' })),
    { service: 'achats', x: moi.porte + 8, y: moi.h, places: 2, pour: ['humain'], cache: true },
    // Le rebord de la vitrine : tout chat de librairie le sait
    { service: 'perchoir', x: moi.boutique.x + 12, y: moi.h - 12, etiquettes: ['hauteur'], pour: ['petit'] },
  ],
  chemins: cheminsImmeuble,
  accroches: accrochesImmeuble,
  toitLibre: toitLibreImmeuble,
  eclaire: eclaireBoutique,

  apparence: {
    dessiner(p, moi) {
      dessinerImmeuble(p, moi)
      const { x, y, l } = moi.boutique, sol = moi.h, c = moi.boiserie
      p.rect(x, y + 4, l, 46, c)
      p.brille(x + 3, y + 11, l - 6, 39, '#c88a4a')
      p.brille(x + 3, y + 11, l - 6, 4, '#8a5a30')
      // Murs de livres
      let k = 0
      for (let r = 0; r < 3; r++) {
        const ry = y + 21 + r * 8
        p.brille(x + 3, ry, l - 6, 1, '#6a4226')
        p.lueur(x + 3, ry - 7, l - 6, 7, '#7a4a28')
        for (let i = x + 5; i < x + l - 6; ) {
          const b = moi.livres[k++ % 160]!
          if (k % 9) p.brille(i, ry - b.h, b.l, b.h, b.c)
          i += b.l + (k % 5 ? 0 : 1)
        }
      }
      // Lampes suspendues
      for (let i = x + 14; i < x + l - 8; i += 26) {
        p.rect(i, y + 11, 1, 4, '#3a2a20')
        p.brille(i - 3, y + 15, 7, 2, '#5cb88a')
        p.brille(i - 1, y + 17, 3, 1, '#fff6c8')
        p.halo(i, y + 19, 22, '#ffd98a', 0.4)
      }
      // Soubassement et rebord de vitrine
      p.rect(x, sol - 12, l, 12, c)
      p.rect(x, sol - 12, l, 2, '#d8b48a')
      p.ombre(x, sol - 10, l, 2, 0.35)
      for (let i = x + 5; i < x + l - 12; i += 17) { p.rect(i, sol - 7, 12, 5, '#00000030'); p.rect(i, sol - 7, 12, 1, '#ffffff28') }
      for (let i = x + 3; i < x + l; i += 22) p.rect(i, y + 11, 1, 27, c)
      // Porte vitrée
      const px = moi.porte
      p.rect(px - 1, y + 12, 18, 38, '#3a2a28')
      p.rect(px, y + 13, 16, 37, c)
      p.brille(px + 3, y + 16, 10, 20, '#ffdc98')
      p.rect(px + 7, y + 16, 1, 20, c)
      p.rect(px + 3, y + 25, 10, 1, c)
      p.brille(px + 5, y + 19, 6, 4, '#f4f1e0')
      p.rect(px + 13, sol - 14, 1, 3, '#ffe08a')
      // Bacs de livres d'occasion
      for (const bx of [x + 24, x + l - 20]) if (Math.abs(bx + 7 - px - 8) > 18) {
        p.rect(bx, sol - 8, 15, 8, '#a8784e')
        p.rect(bx, sol - 8, 15, 1, '#d0a070')
        for (let i = 0; i < 6; i++) p.rect(bx + 1 + i * 2, sol - 11 + (i % 2), 2, 3, DOS[(i + bx) % 8]!)
      }
      p.halo(x + l / 2, sol - 8, 52, '#ffc070', 0.28)
      p.devant(() => {
        p.rect(x - 2, y + 2, l + 4, 8, c)
        p.rect(x - 2, y + 2, l + 4, 1, '#ffffff50')
        p.rect(x - 2, y + 9, l + 4, 1, '#d8b48a')
        enseigne(p, x + l / 2, y - 8, { texte: 'BOOKS', couleur: '#ffb03a' })
      })
    },
  },
})
