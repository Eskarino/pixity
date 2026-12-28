import { definirTruc, dessinerChat, POSES_CHAT, tirerChat } from '@/kit'

/** Un chat qui ne sort jamais : il vit dans une pièce, derrière la vitrine. */
export default definirTruc({
  id: 'chat-de-boutique',
  nom: 'Chat de boutique',
  categorie: 'habitant',
  etiquettes: ['animal', 'petit'],
  apparition: { ou: ['interieur'], piece: 'couture', frequence: 0.23, min: 1, max: 2 },

  creer: tirerChat,
  taille: { l: 16, h: 11 },

  recherche: { sieste: { service: 'perchoir', etiquettes: ['interieur'] } },
  deplacement: { mode: 'chemins', vitesse: [10, 16], emprunte: ['interieur'] },
  comportement: {
    depart: 'flaner',
    etats: {
      flaner: { action: 'marcher', sur: ['interieur'], duree: [3, 8], puis: { assis: 2, dormir: 3 } },
      assis: { action: 'attendre', pose: 'assis', duree: [6, 16], puis: { flaner: 2, dormir: 2 } },
      dormir: { action: 'utiliser', besoin: 'sieste', pose: 'dormir', duree: [25, 60], puis: 'flaner' },
    },
  },

  apparence: { poses: POSES_CHAT, dessiner: dessinerChat },
})
