import { definirTruc, NEONS } from '@/kit'

const VOITURES = 5, L = 36, H = 13

/** Métro aérien : il fait le tour du quartier du fond, sur le rail. On le voit passer de temps en temps. */
export default definirTruc({
  id: 'metro',
  nom: 'Métro aérien',
  categorie: 'vehicule',
  apparition: { ou: ['voie'], frequence: 0, min: 1, max: 1 },

  creer: (alea) => ({
    neon: alea.choisir(NEONS), caisse: alea.choisir(['#d8dcf0', '#c4cce8', '#e4d8e8']),
    // Une fenêtre sur trois laisse voir quelqu'un.
    voyageurs: Array.from({ length: VOITURES * 5 }, () => (alea.chance(0.35) ? alea.choisir(['#4a3a68', '#6a3a58', '#3a4a78']) : null)),
  }),
  taille: { l: VOITURES * L, h: H },

  deplacement: { mode: 'vol', vitesse: [72, 80] },
  comportement: { depart: 'rouler', etats: { rouler: { action: 'rouler', duree: [600, 600], puis: 'rouler' } } },

  apparence: {
    dessiner(p, moi) {
      for (let v = 0; v < VOITURES; v++) {
        const x = v * L, tete = v === VOITURES - 1, queue = v === 0
        p.rect(x + 1, 1, L - 2, H - 3, moi.caisse)
        p.rect(x + 2, 0, L - 4, 1, '#ffffff')
        p.rect(x + 1, H - 4, L - 2, 2, '#8a8eb0')
        p.brille(x + 1, H - 5, L - 2, 1, moi.neon)
        for (const dx of [5, L - 11]) p.rect(x + dx, H - 2, 6, 2, '#4a4868')
        if (!queue) p.rect(x - 1, 4, 2, 5, '#4a4868') // soufflet
        for (let f = 0; f < 5; f++) {
          const fx = x + 4 + f * 6
          p.brille(fx, 3, 4, 4, '#ffe8b0')
          const c = moi.voyageurs[v * 5 + f]
          if (c) { p.brille(fx + 1, 4, 2, 3, c) }
        }
        // Nez incliné, phares devant et feux rouges derrière
        if (tete) { p.rect(x + L - 1, 3, 2, H - 6, moi.caisse); p.brille(x + L - 4, 2, 4, 4, '#a8e4ff'); p.brille(x + L, 7, 1, 2, '#fff6d8'); p.halo(x + L + 4, 8, 16, '#fff0c0', 0.6) }
        if (queue) { p.brille(x + 1, 7, 1, 2, '#ff4d5d'); p.halo(x, 8, 7, '#ff4d5d', 0.4) }
      }
    },
  },
})
