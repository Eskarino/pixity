import { definirTruc } from '@/kit'

const COULEURS = ['#4de8ff', '#ff5ce1', '#ffb03a', '#5cff9d']

const PASSAGE = 13 // profondeur où l'on marche

/** Tronçon de passerelle devant une façade : le sol d'une seconde (ou troisième) rue, au-dessus des boutiques. */
export default definirTruc({
  id: 'galerie',
  nom: 'Galerie',
  categorie: 'decor',
  etiquettes: ['passerelle'],
  apparition: { ou: ['galerie'], frequence: 1 },

  creer: (alea, place) => ({
    l: place.largeur,
    h: place.hauteur,
    piliers: place.piliers,
    neon: COULEURS[place.serie % COULEURS.length]!,
    // Là où un autre tronçon prend la suite, rien ne marque le bord.
    g: place.jonctions.gauche ? 0 : 2,
    d: place.largeur - (place.jonctions.droite ? 0 : 2),
    bacs: Array.from({ length: Math.floor(place.largeur / 60) }, (_, i) => Math.round(20 + i * 60 + alea.entre(0, 30))).filter(() => alea.chance(0.5)),
  }),
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  chemins: (moi) => [{ type: 'trottoir', profondeur: PASSAGE - 2, points: [[moi.g, 0], [moi.d, 0]] }],

  eclaire: (moi) => Array.from({ length: Math.floor(moi.l / 72) }, (_, i) => ({ x: 36 + i * 72, y: moi.h, rayon: 50, couleur: '#ffd98a', force: 0.3 })),

  apparence: {
    dessiner(p, moi) {
      const { l, h, g, d } = moi, dessous = PASSAGE + 6
      // Ombre portée sur les boutiques du bas
      ;[0.4, 0.25, 0.12].forEach((a, i) => p.rect(0, dessous + i * 3, l, 3, `rgba(12,6,40,${a})`))
      // Piliers
      for (const x of moi.piliers) {
        p.rect(x, dessous, 6, h - dessous, '#6c6a92')
        p.rect(x, dessous, 1, h - dessous, '#a4a2cc')
        p.rect(x + 4, dessous, 2, h - dessous, '#454268')
        p.rect(x - 2, dessous, 10, 3, '#8a88b2')
        p.rect(x - 1, h - 5, 8, 5, '#55527c')
        p.brille(x + 2, dessous + 14, 1, 16, moi.neon)
      }
      // Dalles, puis tranche
      p.rect(0, 0, l, PASSAGE, '#7b7ea4')
      p.rect(0, 0, l, 1, '#565880')
      for (let x = 0; x < l; x += 14) { p.rect(x, 1, 1, 6, '#676a90'); p.rect(x + 7, 7, 1, PASSAGE - 7, '#676a90') }
      p.rect(0, 6, l, 1, '#676a90')
      p.rect(0, PASSAGE - 1, l, 1, '#b8bcda')
      p.rect(0, PASSAGE, l, 6, '#4e4c70')
      p.rect(0, PASSAGE + 5, l, 1, '#2e2a4c')
      p.brille(g, PASSAGE + 2, d - g, 1, moi.neon)
      for (let x = 24; x < l; x += 72) p.halo(x, PASSAGE + 2, 26, moi.neon, 0.14)
      // Spots sous la passerelle
      for (let x = 18; x < l - 10; x += 36) {
        p.brille(x, dessous, 6, 1, '#ffe2a0')
        p.halo(x + 3, dessous + 3, 18, '#ffd98a', 0.22)
      }
      p.devant(() => {
        // Garde-corps vitré
        const y = PASSAGE - 11
        p.rect(g, y + 2, d - g, 9, '#a8d8f026')
        for (let x = 1; x < l; x += 12) p.rect(x, y, 1, 11, '#8a88b2')
        if (d < l) p.rect(l - 2, y, 1, 11, '#8a88b2')
        p.rect(0, y, l, 1, '#d8d6ee')
        p.rect(0, y + 1, l, 1, '#77739c')
        for (const x of moi.bacs) if (x < l - 18) {
          p.rect(x, PASSAGE - 5, 14, 5, '#a5583c')
          p.rect(x, PASSAGE - 5, 14, 1, '#cc7a58')
          p.rect(x + 1, PASSAGE - 9, 5, 4, '#3f8a5a')
          p.rect(x + 5, PASSAGE - 11, 5, 6, '#5cae72')
          p.rect(x + 9, PASSAGE - 8, 4, 3, '#4b9c66')
          p.rect(x + 2, PASSAGE - 1, 2, 4, '#3f8a5a')
          p.rect(x + 9, PASSAGE - 1, 2, 6, '#4b9c66')
        }
      })
    },
  },
})
