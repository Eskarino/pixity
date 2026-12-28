import { definirTruc, dessinerPersonne, POSES_BIDOUILLEUR, POSES_PERSONNE, STYLES_PERSONNE, tirerPersonne } from '@/kit'

const { debout, marcher } = POSES_PERSONNE

/** Il code la nuit, dort sur son clavier le jour, et construit un robot entre les deux. */
export default definirTruc({
  id: 'bidouilleur',
  nom: 'Bidouilleur',
  categorie: 'habitant',
  etiquettes: ['bidouilleur'],
  apparition: { ou: ['interieur'], piece: 'informatique', frequence: 0, min: 1, max: 1 },

  // Toujours le même : t-shirt noir, jean, cheveux noirs et barbe courte.
  creer: (alea) => ({
    ...tirerPersonne(alea),
    peau: '#f2c29b', cheveux: '#2b2233', coiffure: 'court', visage: 'barbe', tete: 'rien', sac: 'rien', taille: 0,
    tenue: 'tshirt', haut: '#34323f', jambes: 'jean', bas: '#4a68a8', chaussures: '#f4f2ff',
  }),
  taille: { l: 14, h: 22 },
  auToucher: { dit: ['it works on my machine', 'one more prompt...', 'I wanna go to Costa Rica'] },

  recherche: { code: 'code', sieste: 'sieste', soudure: 'soudure', vue: 'fenetre' },
  deplacement: { mode: 'chemins', vitesse: [9, 9], emprunte: ['interieur'] },
  comportement: {
    depart: 'coder',
    etats: {
      coder: { action: 'utiliser', besoin: 'code', duree: [20, 40], puis: { souder: 3, dormir: 3, regarder: 2, assoupir: 0.6 } },
      souder: { action: 'utiliser', besoin: 'soudure', duree: [12, 24], puis: { coder: 3, regarder: 1 } },
      regarder: { action: 'utiliser', besoin: 'vue', duree: [10, 18], puis: { coder: 2, souder: 1 } },
      // La vraie sieste n'est possible que le jour ; la nuit, il pique du nez de temps en temps.
      dormir: { action: 'utiliser', besoin: 'sieste', duree: [35, 70], puis: 'coder', sinon: 'coder' },
      assoupir: { action: 'utiliser', besoin: 'code', pose: 'affale', duree: [8, 15], puis: 'coder' },
    },
  },

  apparence: {
    styles: STYLES_PERSONNE,
    poses: { debout: debout!, marcher: marcher!, ...POSES_BIDOUILLEUR },
    dessiner: dessinerPersonne,
  },
})
