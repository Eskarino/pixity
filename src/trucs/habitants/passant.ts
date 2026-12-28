import { definirTruc, dessinerPersonne, POSES_PERSONNE, STYLES_PERSONNE, tirerPersonne } from '@/kit'

export default definirTruc({
  id: 'passant',
  nom: 'Passant',
  categorie: 'habitant',
  etiquettes: ['humain'],
  apparition: { ou: ['trottoir'], frequence: 13, max: 110 },

  creer: tirerPersonne,
  taille: { l: 14, h: 22 },

  offre: [{ service: 'compagnie', x: 14, y: 23, pour: ['chat'] }],
  recherche: {
    faim: 'repas',
    amusement: 'jeu',
    envies: 'achats',
    soif: 'verre',
    repos: 'logement',
    linge: 'lessive',
    pause: 'banc',
    voeu: 'recueillement',
    reverie: { service: 'point-de-vue', rayon: 900 },
    abri: { service: 'abri', rayon: 250 },
    affiches: { service: 'affiche', rayon: 900 },
    cinema: 'film',
    ecoute: { service: 'spectacle', rayon: 260 },
  },

  deplacement: { mode: 'chemins', vitesse: [9, 20], emprunte: ['trottoir', 'escalier', 'toit', 'ascenseur'] },
  comportement: {
    depart: 'flaner',
    etats: {
      flaner: { action: 'marcher', duree: [10, 35], puis: { flaner: 3, observer: 3, manger: 2.5, jouer: 1.5, acheter: 3.5, boire: 1.5, rentrer: 1.5, rever: 1.5, ecouter: 2.5, laver: 0.8, souffler: 1.4, prier: 0.9, choisirFilm: 1.2 } },
      observer: { action: 'attendre', duree: [2, 6], puis: 'flaner' },
      manger: { action: 'utiliser', besoin: 'faim', duree: [15, 40], puis: 'flaner' },
      jouer: { action: 'utiliser', besoin: 'amusement', duree: [12, 35], puis: 'flaner' },
      acheter: { action: 'utiliser', besoin: 'envies', duree: [8, 22], puis: 'flaner' },
      boire: { action: 'utiliser', besoin: 'soif', duree: [15, 40], puis: 'flaner' },
      rentrer: { action: 'utiliser', besoin: 'repos', duree: [15, 45], puis: 'flaner' },
      rever: { action: 'utiliser', besoin: 'reverie', duree: [12, 30], puis: 'flaner' },
      ecouter: { action: 'utiliser', besoin: 'ecoute', duree: [14, 40], puis: 'flaner' },
      laver: { action: 'utiliser', besoin: 'linge', duree: [25, 60], puis: 'flaner' },
      souffler: { action: 'utiliser', besoin: 'pause', duree: [18, 45], puis: 'flaner' },
      prier: { action: 'utiliser', besoin: 'voeu', duree: [8, 18], puis: 'flaner' },
      // On regarde les affiches, puis on entre, ou pas
      choisirFilm: { action: 'utiliser', besoin: 'affiches', duree: [5, 12], puis: { voirFilm: 4, flaner: 1 } },
      voirFilm: { action: 'utiliser', besoin: 'cinema', duree: [45, 90], puis: 'flaner' },
      admirer: { action: 'attendre', pose: 'admirer', duree: [9, 22], puis: 'flaner' },
      abriter: { action: 'utiliser', besoin: 'abri', duree: [15, 40], puis: { flaner: 1, rentrer: 2 } },
    },
  },
  enDuo: 0.18,
  rencontre: { avec: 'humain', connait: 0.08, duree: [6, 16] },
  reactions: [
    { quand: (c) => c.pluie > 0.2, probabilite: 0.6, marque: 'parapluie' },
    { quand: (c) => c.pluie > 0.2, saufSi: 'parapluie', vitesse: 2.1 },
    { quand: (c) => c.pluie > 0.2, saufSi: 'parapluie', probabilite: 0.4, etat: 'abriter' },
    { quand: (c) => c.fete > 0, probabilite: 0.75, etat: 'admirer', saufOccupe: true },
  ],

  apparence: {
    styles: STYLES_PERSONNE,
    poses: POSES_PERSONNE,
    dessiner: dessinerPersonne,
  },
})
