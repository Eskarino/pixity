import { CHEMINS_DEHORS, definirTruc, dessinerPersonne, ENVIES_DEHORS, etatsDehors, HABITS, POSES_ARTISAN, POSES_PERSONNE, REACTIONS_DEHORS, STYLES_PERSONNE, tirerPersonne } from '@/kit'

/** Elle coud, épingle, coupe, admire le résultat, et sort parfois prendre l'air. */
export default definirTruc({
  id: 'couturiere',
  nom: 'Couturière',
  categorie: 'habitant',
  etiquettes: ['artisan', 'humain', 'pote'],
  apparition: { ou: ['interieur'], piece: 'couture', frequence: 0, min: 1, max: 1 },

  // Son visage et ses cheveux ne changent jamais ; ses vêtements, à chaque ville.
  creer: (alea) => ({
    ...tirerPersonne(alea),
    peau: '#fbe4d6', cheveux: '#e8622a', coiffure: 'soleil', tete: 'rien', visage: 'rien', sac: 'rien', taille: 0,
    metre: '#ffd83a', boucles: ['#ffe27a', '#4de8ff', '#ff5ce1', '#ffe27a', '#5cff9d'], ouvrage: alea.choisir(HABITS),
  }),
  taille: { l: 14, h: 22 },
  auToucher: { dit: ['lolz'] },

  recherche: { ...ENVIES_DEHORS, couture: 'couture', essayage: 'essayage', coupe: 'decoupe' },
  deplacement: { mode: 'chemins', vitesse: [12, 12], emprunte: CHEMINS_DEHORS },
  chezSoi: { absence: [70, 140], retour: 'rentrer' },
  rencontre: { avec: 'pote', connait: 1, toujours: true, duree: [10, 18] },
  reactions: REACTIONS_DEHORS,
  comportement: {
    depart: 'coudre',
    etats: {
      ...etatsDehors('coudre'),
      coudre: { action: 'utiliser', besoin: 'couture', duree: [20, 40], puis: { montrer: 2, epingler: 2, couper: 1 } },
      montrer: { action: 'attendre', pose: 'montrer', duree: [5, 8], puis: { epingler: 2, coudre: 1, sortir: 2 } },
      epingler: { action: 'utiliser', besoin: 'essayage', duree: [10, 20], puis: { couper: 2, coudre: 2, souffler: 1 } },
      couper: { action: 'utiliser', besoin: 'coupe', duree: [10, 20], puis: { coudre: 3, souffler: 1, sortir: 1 } },
      souffler: { action: 'attendre', duree: [3, 6], puis: { coudre: 1, sortir: 1 } },
    },
  },

  apparence: {
    styles: STYLES_PERSONNE,
    asymetrique: true,
    poses: { ...POSES_PERSONNE, ...POSES_ARTISAN },
    dessiner: dessinerPersonne,
  },
})
