import { CHEMINS_DEHORS, definirTruc, dessinerPersonne, POSES_CHAMBRE, POSES_PERSONNE, REACTIONS_DEHORS, STYLES_PERSONNE, tirerPersonne } from '@/kit'

// Ni verre, ni cigarette : c'est une ado.
const { trinquer: _trinquer, fumer: _fumer, ...POSES } = POSES_PERSONNE

/** Elle habite au-dessus du cinéma avec son dragon, et passe sa vie devant un film, une borne d'arcade, ou à danser. */
export default definirTruc({
  id: 'nono',
  nom: 'Nono',
  categorie: 'habitant',
  etiquettes: ['ado', 'humain', 'pote', 'dragonniere'],
  apparition: { ou: ['interieur'], piece: 'chambre', frequence: 0, min: 1, max: 1 },

  // Toujours la même : longs cheveux bruns, yeux verts, fine et élancée, t-shirt à bandes, jean qui s'évase et baskets bordeaux.
  creer: (alea) => ({
    ...tirerPersonne(alea),
    peau: '#f2c8a4', cheveux: '#6a3f26', coiffure: 'long', yeux: '#1fa050', visage: 'rien', tete: 'rien', sac: 'rien', taille: 0, fine: true, fumeur: false,
    tenue: 'large', haut: '#f4f2ff', bandes: ['#24386e', '#c8283c'], jambes: 'large', bas: '#4a6aa8', chaussures: '#8a2040', semelles: '#ffffff',
    ouvrage: '#3a5aa8', parapluie: '#24386e',
  }),
  taille: { l: 14, h: 22 },
  auToucher: { dit: ['Why not?', 'My bad', 'LOL'] },

  recherche: {
    livres: 'lecture', ordi: 'ordinateur', sommeil: 'lit', faim: 'repas',
    affiches: { service: 'affiche', rayon: 1500 }, cinema: { service: 'film', rayon: 1500 }, arcade: { service: 'jeu', rayon: 1500 }, musique: { service: 'spectacle', rayon: 700 },
  },
  deplacement: { mode: 'chemins', vitesse: [14, 14], emprunte: CHEMINS_DEHORS },
  chezSoi: { absence: [90, 160], retour: 'rentrer' },
  rencontre: { avec: 'pote', connait: 1, toujours: true, duree: [10, 18] },
  reactions: [
    ...REACTIONS_DEHORS,
    // Des lunettes de soleil, seulement quand il y en a
    { quand: (c) => c.nuit < 0.4 && c.pluie < 0.2, dehors: true, marque: 'lunettes' },
  ],
  comportement: {
    depart: 'surfer',
    etats: {
      surfer: { action: 'utiliser', besoin: 'ordi', duree: [15, 30], puis: { lire: 2, danserIci: 2, dormir: 1, sortir: 3 } },
      lire: { action: 'utiliser', besoin: 'livres', duree: [14, 28], puis: { surfer: 2, dormir: 1.5, sortir: 3 } },
      danserIci: { action: 'attendre', pose: 'danser', duree: [8, 14], puis: { surfer: 1, lire: 1, sortir: 2 } },
      dormir: { action: 'utiliser', besoin: 'sommeil', duree: [20, 40], puis: { surfer: 1, lire: 1, sortir: 2 } },

      sortir: { action: 'marcher', duree: [6, 12], puis: { choisirFilm: 3, jouer: 3, danser: 2 }, sinon: 'surfer' },
      flaner: { action: 'marcher', duree: [6, 14], puis: { choisirFilm: 2, jouer: 3, danser: 3, manger: 1, rentrer: 0.5 }, sinon: 'rentrer' },
      choisirFilm: { action: 'utiliser', besoin: 'affiches', duree: [4, 8], puis: 'voirFilm', sinon: 'flaner' },
      voirFilm: { action: 'utiliser', besoin: 'cinema', duree: [30, 50], puis: { jouer: 2, danser: 2, flaner: 1 }, sinon: 'flaner' },
      jouer: { action: 'utiliser', besoin: 'arcade', duree: [15, 30], puis: { choisirFilm: 3, danser: 1, flaner: 1 }, sinon: 'danser' },
      // Devant un musicien s'il y en a un, sinon toute seule sur le trottoir
      danser: { action: 'utiliser', besoin: 'musique', pose: 'danser', duree: [15, 30], puis: 'flaner', sinon: 'danserSeule' },
      danserSeule: { action: 'attendre', pose: 'danser', duree: [10, 20], puis: 'flaner' },
      manger: { action: 'utiliser', besoin: 'faim', duree: [12, 25], puis: 'flaner', sinon: 'flaner' },
      admirer: { action: 'attendre', pose: 'admirer', duree: [9, 22], puis: 'flaner' },
      rentrer: { action: 'rentrer', puis: 'surfer', sinon: 'rentrer' },
    },
  },

  apparence: {
    styles: STYLES_PERSONNE,
    poses: { ...POSES, ...POSES_CHAMBRE, taper: { images: 4, ips: 7 } },
    dessiner: dessinerPersonne,
  },
})
