import { definirTruc, type Pinceau } from '@/kit'

/** Un modèle par profondeur : plus la voiture est loin, plus elle est petite, simple et lente. */
const MODELES = {
  proche: { l: 54, h: 21, vitesse: [38, 72] },
  moyenne: { l: 28, h: 11, vitesse: [24, 46] },
  lointaine: { l: 14, h: 6, vitesse: [12, 24] },
} satisfies Record<string, { l: number; h: number; vitesse: [number, number] }>

interface Voiture { modele: keyof typeof MODELES; couleur: string; taxi: boolean; reacteur: string; pilote: string }

export default definirTruc<Voiture>({
  id: 'voiture-volante',
  nom: 'Voiture volante',
  categorie: 'vehicule',
  etiquettes: ['volant'],
  apparition: { ou: ['ciel', 'ciel-moyen', 'ciel-lointain'], frequence: 3.6, max: 28, altitude: [-20, 84] },

  creer: (alea, place) => ({
    modele: place.zone === 'ciel-lointain' ? 'lointaine' : place.zone === 'ciel-moyen' ? 'moyenne' : 'proche',
    couleur: alea.choisir(['#e0567a', '#5a90e0', '#e8c04a', '#aab0dc', '#58c0a0']),
    taxi: alea.chance(0.3),
    reacteur: alea.choisir(['#4de8ff', '#ff5ce1']),
    pilote: alea.choisir(['#241c2c', '#5a3520', '#ff5ce1']),
  }),
  taille: ({ modele }) => ({ l: MODELES[modele].l, h: MODELES[modele].h }),

  recherche: { pause: { service: 'stationnement', rayon: 900 } },
  deplacement: { mode: 'vol', vitesse: (moi: Voiture) => MODELES[moi.modele].vitesse },
  comportement: {
    depart: 'rouler',
    etats: {
      rouler: { action: 'voler', duree: [15, 45], puis: { rouler: 2, stationner: 3 } },
      stationner: { action: 'utiliser', besoin: 'pause', pose: 'garee', duree: [15, 40], puis: 'rouler' },
    },
  },
  reactions: [{ quand: (c) => c.pluie > 0.5 || c.brume > 0.6, vitesse: 0.65 }],

  apparence: {
    poses: { voler: { images: 2, ips: 10 }, garee: {} },
    dessiner(p, moi, { pose, image }) {
      ;({ proche, moyenne, lointaine })[moi.modele](p, moi, pose === 'voler', image)
    },
  },
})

function proche(p: Pinceau, moi: Voiture, vole: boolean, image: number) {
  const c = moi.couleur
  // Habitacle
  p.rect(17, 0, 19, 1, c)
  p.rect(14, 1, 25, 2, c)
  p.rect(12, 3, 30, 5, c)
  p.rect(17, 0, 19, 1, '#ffffff60')
  p.brille(15, 3, 11, 6, '#8fd8f4')
  p.brille(28, 3, 12, 6, '#b4ecff')
  p.rect(33, 4, 4, 5, moi.pilote)
  p.rect(35, 6, 2, 3, '#f2c29b')
  for (let i = 0; i < 4; i++) p.brille(18 + i, 7 - i, 2, 1, '#e8fbff')
  // Caisse
  p.rect(4, 8, 45, 2, c)
  p.rect(2, 10, 50, 6, c)
  p.rect(4, 8, 44, 1, '#ffffff70')
  p.ombre(2, 14, 50, 2, 0.35)
  p.rect(1, 11, 1, 4, '#4a4a70')
  p.rect(52, 11, 2, 4, '#4a4a70')
  p.rect(27, 9, 1, 6, '#00000055')
  p.rect(14, 9, 1, 6, '#00000055')
  p.rect(23, 11, 3, 1, '#ffffffa0')
  p.rect(5, 12, 44, 1, '#ffffff40')
  // Réacteurs et béquilles
  for (const x of [6, 36]) {
    p.rect(x, 16, 13, 3, '#4a4a70')
    p.rect(x, 16, 13, 1, '#77779c')
    if (vole) p.lueur(x + 2, 19, 9, 2 + image * 2, moi.reacteur)
    else p.rect(x + 5, 19, 3, 2, '#33334f')
  }
  if (moi.taxi) {
    p.piece({ x: 20, y: -6, l: 13, h: 6, vie: 'neon' }, (q) => {
      q.rect(0, 5, 13, 1, '#4a4a70')
      q.brille(0, 0, 13, 5, '#ffe27a')
      for (const x of [2, 5, 8]) q.rect(x, 2, 2, 1, '#4a3a20')
      q.halo(6, 3, 16, '#ffe27a', 0.35)
    })
    for (let x = 4; x < 48; x += 4) p.rect(x, 13, 2, 1, '#2a2436')
  }
  p.brille(2, 11, 2, 3, '#ff4d6d')
  p.brille(49, 11, 3, 3, '#fff6b0')
  if (!vole) return
  p.halo(53, 13, 24, '#fff6b0', 0.4)
  p.halo(1, 13, 14, '#ff4d6d', 0.4)
  p.halo(27, 22, 28, moi.reacteur, 0.4)
}

function moyenne(p: Pinceau, moi: Voiture, vole: boolean, image: number) {
  p.rect(8, 1, 12, 4, moi.couleur)
  p.rect(10, 0, 8, 1, moi.couleur)
  p.brille(9, 2, 5, 3, '#9fe8ff')
  p.brille(15, 2, 5, 3, '#c8f4ff')
  p.rect(2, 5, 24, 4, moi.couleur)
  p.rect(3, 4, 22, 1, moi.couleur)
  p.rect(3, 5, 20, 1, '#ffffff80')
  p.ombre(2, 8, 24, 1, 0.4)
  p.rect(5, 9, 6, 2, '#4a4a70')
  p.rect(17, 9, 6, 2, '#4a4a70')
  if (moi.taxi) p.brille(12, -2, 5, 2, '#ffe27a')
  p.brille(24, 6, 2, 2, '#fff6b0')
  p.brille(2, 6, 2, 2, '#ff4d6d')
  if (!vole) return
  p.halo(27, 7, 13, '#fff6b0', 0.4)
  for (const x of [6, 18]) p.lueur(x, 11, 4, 1 + image, moi.reacteur)
  p.halo(14, 12, 14, moi.reacteur, 0.4)
}

function lointaine(p: Pinceau, moi: Voiture, _vole: boolean, image: number) {
  p.rect(4, 0, 6, 2, moi.couleur)
  p.brille(5, 1, 4, 1, '#9fe8ff')
  p.rect(1, 2, 12, 2, moi.couleur)
  p.brille(12, 2, 1, 1, '#fff6b0')
  p.brille(1, 2, 1, 1, '#ff4d6d')
  p.lueur(4, 4, 6, 1, image ? moi.reacteur : '#ffffff')
  p.halo(7, 4, 8, moi.reacteur, 0.35)
}
