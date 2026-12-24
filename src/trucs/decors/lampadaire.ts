import { definirTruc, NEONS } from '@/kit'

const PIED = 13 // axe du mât

/** Lampadaire au bord du trottoir. Il s'allume avec la nuit, et éclaire ceux qui passent dessous. */
export default definirTruc({
  id: 'lampadaire',
  nom: 'Lampadaire',
  categorie: 'decor',
  etiquettes: ['lumiere'],
  apparition: { ou: ['trottoir'], frequence: 0, espacement: 125, profondeur: [31, 31] },

  creer: (alea) => ({ sens: alea.chance(0.5) ? 1 : -1, neon: alea.choisir(NEONS), lampe: alea.choisir(['#ffe0a0', '#ffe0a0', '#d8ecff']) }),
  taille: { l: 26, h: 70 },

  eclaire: (moi) => [{ x: PIED + 6 * moi.sens, y: 62, rayon: 72, couleur: moi.lampe, force: 1 }],

  apparence: {
    dessiner(p, moi) {
      const tete = moi.sens > 0 ? PIED + 1 : PIED - 13, sous = tete + 6
      // Faisceau et tache au sol
      for (let i = 0; i < 58; i++) {
        const demi = 5 + i * 0.36
        p.lueur(sous - demi, 9 + i, demi * 2, 1, moi.lampe + (i < 20 ? '1c' : i < 40 ? '14' : '0c'))
      }
      for (const [r, y] of [[30, 64], [24, 62], [16, 60]] as const) p.lueur(sous - r, y, r * 2, 2 * (68 - y), moi.lampe + '12')
      // Pied, mât et bande de néon
      p.rect(PIED - 3, 67, 7, 3, '#4a4868')
      p.rect(PIED - 2, 63, 5, 4, '#5d5a80')
      p.rect(PIED - 1, 6, 3, 57, '#5d5a80')
      p.rect(PIED - 1, 6, 1, 57, '#8d8ab4')
      p.brille(PIED, 40, 1, 14, moi.neon)
      // Bras et tête
      p.rect(PIED - 1, 4, 3, 2, '#5d5a80')
      p.rect(tete, 4, 12, 3, '#6c6992')
      p.rect(tete, 4, 12, 1, '#a4a2cc')
      p.brille(tete + 1, 7, 10, 2, moi.lampe)
      p.halo(sous, 9, 24, moi.lampe, 0.6)
      p.halo(sous, 52, 40, moi.lampe, 0.16)
    },
  },
})
