import { definirTruc } from '@/kit'

const COULEURS = ['#ff5ce1', '#4de8ff', '#ffcf4a', '#5cff9d', '#ff6a5a', '#b79cff']

/** Feu d'artifice : certaines nuits claires, au-dessus de l'horizon. En ville, on lève la tête. */
export default definirTruc({
  id: 'feu-artifice',
  nom: "Feu d'artifice",
  categorie: 'vehicule',
  apparition: { ou: ['horizon'], frequence: 0, toutesLes: [240, 520], max: 1, altitude: [112, 122], quand: (c) => c.moment === 'nuit' && c.pluie < 0.05 && c.brume < 0.3 },
  fete: true,

  creer: (alea) => ({
    fusees: Array.from({ length: 5 }, (_, i) => ({
      x: 22 + i * 39 + alea.entier(-8, 8), y: alea.entier(24, 62), r: alea.entier(20, 36), periode: alea.entre(2.4, 3.6),
      couleurs: [alea.choisir(COULEURS), alea.choisir(COULEURS), alea.choisir(COULEURS)],
    })),
  }),
  taille: { l: 200, h: 100 },

  deplacement: { mode: 'vol', vitesse: [0, 0] },
  comportement: { depart: 'tirer', etats: { tirer: { action: 'attendre', duree: [24, 34], puis: 'partir' } } },

  apparence: {
    miroir: false,
    dessiner(p, moi) {
      for (const f of moi.fusees) p.gerbe(f.x, f.y, f.r, f.couleurs, f.periode)
    },
  },
})
