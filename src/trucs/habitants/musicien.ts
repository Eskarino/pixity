import { definirTruc, dessinerPersonne, STYLES_PERSONNE, tirerPersonne, type Offre } from '@/kit'

const H = 22, X = 10

/** Musicien de rue : il ne joue que si la musique du site est allumée. Alors, des passants s'arrêtent. */
export default definirTruc({
  id: 'musicien',
  nom: 'Musicien de rue',
  categorie: 'habitant',
  etiquettes: ['artiste'],
  apparition: { ou: ['trottoir'], frequence: 0.25, min: 1, max: 2, ecart: 500, largeur: [62, 84], profondeur: [29, 29] },

  creer: (alea, place) => ({
    l: place.largeur, qui: { ...tirerPersonne(alea), sac: 'rien', tenue: alea.choisir(['veste', 'capuche', 'tshirt']) },
    instrument: alea.choisir(['guitare', 'guitare', 'saxo']), bois: alea.choisir(['#c8783c', '#a8482c', '#4a3a78']),
    public: Array.from({ length: Math.floor((place.largeur - 34) / 11) }, (_, i) => 40 + i * 11 + alea.entier(-2, 2)),
  }),
  taille: (moi) => ({ l: moi.l, h: H }),

  offre: (moi) => moi.public.map((x, i): Offre => ({ service: 'spectacle', x, y: H - [5, 6, 4][i % 3]!, pour: ['humain'], pose: 'ecouter', vers: -1, attrait: 1.5, quand: (c) => c.musique > 0 })),
  eclaire: () => [{ x: X + 6, y: H, rayon: 30, couleur: '#ffd9a0', force: 0.5 }],

  comportement: {
    depart: 'pause',
    etats: { pause: { action: 'attendre', pose: 'debout', duree: [20, 40], puis: 'pause' }, jouer: { action: 'attendre', pose: 'gratter', duree: [20, 40], puis: 'jouer' } },
  },
  reactions: [
    { quand: (c) => c.musique > 0, etat: 'jouer' },
    { quand: (c) => c.musique === 0, etat: 'pause' },
    { quand: (c) => c.pluie > 0.2, marque: 'parasol' },
  ],

  apparence: {
    styles: STYLES_PERSONNE,
    poses: { debout: {}, gratter: { images: 8, ips: 4 } },
    dessiner(p, moi, { pose, image, marques, style }) {
      const joue = pose === 'gratter', { qui, bois } = moi
      // Ampli, et étui ouvert pour les pièces
      p.rect(0, H - 10, 9, 10, '#3a3450')
      p.rect(1, H - 7, 7, 6, '#5a5478')
      p.brille(1, H - 9, 1, 1, joue ? '#5cff9d' : '#ff4d6d')
      p.rect(X + 14, H - 2, 13, 2, '#4a2e3a')
      p.rect(X + 15, H - 2, 11, 1, '#b83a58')
      p.rect(X + 13, H - 6, 1, 5, '#4a2e3a')
      for (const x of [17, 20, 22]) p.brille(X + x, H - 2, 1, 1, '#ffe27a')
      const decale = (f: 'rect' | 'brille') => (x: number, y: number, l: number, h: number, c: string) => p[f](x + X, y, l, h, c)
      dessinerPersonne({ rect: decale('rect'), brille: decale('brille'), ombre: (x, y, l, h, f) => p.ombre(x + X, y, l, h, f) }, qui, { pose: joue ? 'ecouter' : 'debout', image: joue ? image % 2 : 0, marques: new Set(), style })
      const y = style === 'manga' ? 14 : 11, main = joue ? [0, 1, 2, 1][image % 4]! : 0
      if (moi.instrument === 'guitare') {
        p.rect(X + 3, y, 6, 5, bois)
        p.rect(X + 4, y - 1, 3, 1, bois)
        p.rect(X + 5, y + 1, 2, 2, '#2a1a28')
        for (let k = 0; k < 7; k++) p.rect(X + 9 + k, y + 1 - (k >> 1), 1, 2, '#6a4630')
        p.rect(X + 16, y - 3, 2, 3, '#4a3020')
        p.rect(X + 5, y + main, 2, 2, qui.peau)
        p.rect(X + 12, y, 1, 2, qui.peau)
      } else {
        p.brille(X + 10, y - 3, 1, 1, '#ffe08a')
        for (let k = 0; k < 6; k++) p.brille(X + 10 + (k >> 2), y - 2 + k, 2, 1, '#f0b840')
        p.brille(X + 12, y + 3, 2, 2, '#f0b840')
        p.brille(X + 13, y, 3, 3, '#ffd870')
        p.rect(X + 10, y - 1 + main, 1, 2, qui.peau)
      }
      // Les notes s'envolent
      if (joue) for (const [d, c] of [[0, '#4de8ff'], [4, '#ff5ce1']] as const) {
        const k = (image + d) % 8, x = X + 14 + Math.round(Math.sin(k * 0.9 + d) * 2) + d, ny = 5 - k * 2
        p.brille(x, ny + 3, 2, 2, c); p.brille(x + 1, ny, 1, 4, c); p.brille(x + 2, ny, 2, 1, c)
      }
      if (marques.has('parasol')) {
        p.rect(X + 1, -10, 1, H + 10, '#a9afc8')
        for (let k = 0; k < 6; k++) p.rect(X - 1 - k * 2, -16 + k, 6 + k * 4, 1, k === 5 ? qui.parapluie : k % 2 ? '#f4f2ff' : qui.parapluie)
      }
      p.halo(X + 6, H - 4, 26, '#ffd9a0', joue ? 0.35 : 0.15)
    },
  },
})
