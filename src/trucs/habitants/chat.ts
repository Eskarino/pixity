import { definirTruc, dessinerChat, POSES_CHAT, tirerChat } from '@/kit'

export default definirTruc({
  id: 'chat',
  nom: 'Chat',
  categorie: 'habitant',
  etiquettes: ['animal', 'petit'],
  apparition: { ou: ['trottoir', 'toit', 'balcon'], frequence: 2, max: 24 },

  creer: tirerChat,
  taille: { l: 16, h: 11 },

  recherche: {
    sieste: { service: 'perchoir', etiquettes: ['hauteur'], rayon: 900 },
    faim: 'gamelle',
    calin: { service: 'compagnie', rayon: 160 },
    abri: { service: 'abri', rayon: 400 },
  },

  deplacement: { mode: 'chemins', vitesse: [16, 28], emprunte: ['trottoir', 'balcon', 'toit', 'facade', 'auvent', 'ascenseur', 'saut'] },
  comportement: {
    depart: 'flaner',
    etats: {
      flaner: { action: 'marcher', sur: ['trottoir', 'balcon', 'toit'], duree: [8, 25], puis: { assis: 3, dormir: 3, manger: 2, suivre: 1.5 } },
      assis: { action: 'attendre', pose: 'assis', duree: [4, 12], puis: 'flaner' },
      dormir: { action: 'utiliser', besoin: 'sieste', pose: 'dormir', duree: [25, 70], puis: 'flaner' },
      manger: { action: 'utiliser', besoin: 'faim', pose: 'manger', duree: [6, 14], puis: { flaner: 1, dormir: 2 } },
      suivre: { action: 'utiliser', besoin: 'calin', pose: 'assis', duree: [4, 10], puis: 'flaner' },
      abriter: { action: 'utiliser', besoin: 'abri', pose: 'assis', duree: [25, 60], puis: 'flaner' },
    },
  },
  reactions: [
    { quand: (c) => c.pluie > 0.2, vitesse: 1.6 },
    { quand: (c) => c.pluie > 0.2, probabilite: 0.7, etat: 'abriter' },
  ],

  apparence: {
    poses: POSES_CHAT,
    dessiner: dessinerChat,
  },
})
