import { CHEMINS_DEHORS, definirTruc, dessinerPersonne, ENVIES_DEHORS, etatsDehors, POSES_BIDOUILLEUR, POSES_PERSONNE, REACTIONS_DEHORS, STYLES_PERSONNE, tirerPersonne } from '@/kit'

/** Il code la nuit, dort sur son clavier le jour, construit un robot entre les deux, et sort parfois manger ou boire un verre. */
export default definirTruc({
  id: 'bidouilleur',
  nom: 'Bidouilleur',
  categorie: 'habitant',
  etiquettes: ['bidouilleur', 'humain', 'pote'],
  apparition: { ou: ['interieur'], piece: 'informatique', frequence: 0, min: 1, max: 1 },

  // Toujours le même : t-shirt noir, jean, cheveux noirs et barbe courte.
  creer: (alea) => ({
    ...tirerPersonne(alea),
    peau: '#f2c29b', cheveux: '#2b2233', coiffure: 'court', visage: 'barbe', tete: 'rien', sac: 'rien', taille: 0,
    tenue: 'tshirt', haut: '#34323f', jambes: 'jean', bas: '#4a68a8', chaussures: '#f4f2ff',
  }),
  taille: { l: 14, h: 22 },
  auToucher: { dit: ['that\'s worth at least 2000 euros', 'it works on my machine', 'one more prompt...', 'I wanna go to Costa Rica'] },

  recherche: { ...ENVIES_DEHORS, code: 'code', sieste: 'sieste', soudure: 'soudure', vue: 'fenetre' },
  deplacement: { mode: 'chemins', vitesse: [12, 12], emprunte: CHEMINS_DEHORS },
  chezSoi: { absence: [70, 140], retour: 'rentrer' },
  rencontre: { avec: 'pote', connait: 1, toujours: true, duree: [10, 18] },
  reactions: REACTIONS_DEHORS,
  comportement: {
    depart: 'coder',
    etats: {
      ...etatsDehors('coder'),
      coder: { action: 'utiliser', besoin: 'code', duree: [20, 40], puis: { souder: 3, dormir: 3, regarder: 2, assoupir: 0.6, sortir: 1.5 } },
      souder: { action: 'utiliser', besoin: 'soudure', duree: [12, 24], puis: { coder: 3, regarder: 1 } },
      regarder: { action: 'utiliser', besoin: 'vue', duree: [10, 18], puis: { coder: 2, souder: 1, sortir: 1.5 } },
      // La vraie sieste n'est possible que le jour ; la nuit, il pique du nez de temps en temps.
      dormir: { action: 'utiliser', besoin: 'sieste', duree: [35, 70], puis: { coder: 1, sortir: 1 }, sinon: 'coder' },
      assoupir: { action: 'utiliser', besoin: 'code', pose: 'affale', duree: [8, 15], puis: 'coder' },
    },
  },

  apparence: {
    styles: STYLES_PERSONNE,
    poses: { ...POSES_PERSONNE, ...POSES_BIDOUILLEUR },
    dessiner: dessinerPersonne,
  },
})
