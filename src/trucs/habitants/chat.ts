import { definirTruc } from '@/kit'

const ROBES = [['#3a3448', '#5a5270'], ['#e09a4a', '#f4c07a'], ['#e8e4f0', '#b8b0c8'], ['#8a8aa8', '#b4b4cc']] as const

export default definirTruc({
  id: 'chat',
  nom: 'Chat',
  categorie: 'habitant',
  etiquettes: ['animal', 'petit'],
  apparition: { ou: ['trottoir', 'toit', 'balcon'], frequence: 2, max: 24 },

  creer(alea) {
    const [robe, clair] = alea.choisir(ROBES)
    return { robe, clair, yeux: alea.choisir(['#9dff7a', '#ffe27a', '#7ae0ff']), collier: alea.chance(0.5) ? '#ff4d6d' : null }
  },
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
    poses: { assis: { images: 2, ips: 0.8 }, debout: {}, marcher: { images: 4, ips: 8 }, dormir: { images: 2, ips: 0.7 }, manger: { images: 2, ips: 3 }, grimper: { images: 2, ips: 6 }, sauter: {} },
    dessiner(p, moi, { pose, image }) {
      const { robe, clair } = moi
      const tete = (x: number, y: number, yeux = true) => {
        p.rect(x, y, 5, 4, robe)
        p.rect(x, y - 1, 1, 1, robe)
        p.rect(x + 4, y - 1, 1, 1, robe)
        p.rect(x + 3, y + 2, 2, 2, clair)
        if (yeux) p.brille(x + 3, y + 1, 1, 1, moi.yeux)
        if (moi.collier) p.rect(x, y + 4, 3, 1, moi.collier)
      }
      if (pose === 'dormir') {
        p.rect(3, 7 - image, 10, 4 + image, robe)
        p.rect(4, 6 - image, 8, 1, robe)
        p.rect(6, 7 - image, 4, 1, clair)
        p.rect(2, 9, 3, 2, clair)
        tete(9, 7, false)
      } else if (pose === 'assis' || pose === 'debout') {
        // Un chat arrêté s'assoit : debout, on croirait qu'il marche sur place.
        p.rect(5, 5, 5, 6, robe)
        p.rect(4, 8, 7, 3, robe)
        p.rect(8, 6, 2, 4, clair)
        p.rect(image ? 1 : 2, image ? 8 : 10, image ? 2 : 3, 1, robe)
        tete(6, 2)
      } else if (pose === 'grimper') {
        p.rect(6, 3, 4, 8, robe)
        p.rect(7, 4, 2, 6, clair)
        for (const [x, y] of image ? [[5, 3], [10, 5], [5, 9], [10, 8]] : [[5, 5], [10, 3], [5, 8], [10, 9]]) p.rect(x!, y!, 1, 2, robe)
        p.rect(image ? 6 : 8, 11, 1, 4, robe)
        tete(6, 0, false)
      } else {
        const mange = pose === 'manger', saute = pose === 'sauter'
        p.rect(3, 5, 8, 3, robe)
        p.rect(4, 7, 6, 1, clair)
        const pattes = saute ? [1, 2, 11, 12] : pose === 'marcher' ? [[3, 5, 8, 10], [4, 4, 9, 9], [5, 3, 10, 8], [4, 4, 9, 9]][image]! : [3, 5, 8, 10]
        for (const x of pattes) p.rect(x, 8, 1, saute ? 1 : 3, robe)
        p.rect(2, 4, 1, 2, robe)
        p.rect(image % 2 ? 0 : 1, 2, 1, 3, robe)
        tete(10, mange ? 6 + image : 2)
      }
    },
  },
})
