import { definirTruc, dessinerPersonne, HABITS, POSES_ARTISAN, POSES_PERSONNE, STYLES_PERSONNE, tirerPersonne } from '@/kit'

const { debout, marcher } = POSES_PERSONNE

/** Elle ne quitte pas son atelier : elle coud, épingle, coupe, et admire le résultat. */
export default definirTruc({
  id: 'couturiere',
  nom: 'Couturière',
  categorie: 'habitant',
  etiquettes: ['artisan'],
  apparition: { ou: ['interieur'], piece: 'couture', frequence: 0, min: 1, max: 1 },

  // Son visage et ses cheveux ne changent jamais ; ses vêtements, à chaque ville.
  creer: (alea) => ({
    ...tirerPersonne(alea),
    peau: '#fbe4d6', cheveux: '#e8622a', coiffure: 'soleil', tete: 'rien', visage: 'rien', sac: 'rien', taille: 0,
    metre: '#ffd83a', boucles: ['#ffe27a', '#4de8ff', '#ff5ce1', '#ffe27a', '#5cff9d'], ouvrage: alea.choisir(HABITS),
  }),
  taille: { l: 14, h: 22 },
  auToucher: { dit: ['lolz'] },

  recherche: { couture: 'couture', essayage: 'essayage', coupe: 'decoupe' },
  deplacement: { mode: 'chemins', vitesse: [9, 9], emprunte: ['interieur'] },
  comportement: {
    depart: 'coudre',
    etats: {
      coudre: { action: 'utiliser', besoin: 'couture', duree: [20, 40], puis: { montrer: 2, epingler: 2, couper: 1 } },
      montrer: { action: 'attendre', pose: 'montrer', duree: [5, 8], puis: { epingler: 2, coudre: 1 } },
      epingler: { action: 'utiliser', besoin: 'essayage', duree: [10, 20], puis: { couper: 2, coudre: 2, souffler: 1 } },
      couper: { action: 'utiliser', besoin: 'coupe', duree: [10, 20], puis: { coudre: 4, souffler: 1 } },
      souffler: { action: 'attendre', duree: [3, 6], puis: 'coudre' },
    },
  },

  apparence: {
    styles: STYLES_PERSONNE,
    asymetrique: true,
    poses: { debout: debout!, marcher: marcher!, ...POSES_ARTISAN },
    dessiner: dessinerPersonne,
  },
})
