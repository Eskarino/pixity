/**
 * MODÈLE : copie ce fichier dans le bon dossier (habitants/, decors/...), renomme-le sans le « _ »,
 * et c'est tout. Il apparaît dans la ville et le catalogue sans autre modification.
 */
import { definirTruc } from '@/kit'

export default definirTruc({
  // --- Identité ---
  id: 'modele', // unique
  nom: 'Modèle',
  categorie: 'habitant', // batiment | habitant | vehicule | decor
  etiquettes: ['animal', 'petit'], // libres : elles servent aux offres réservées (`pour`)

  // --- Où, et combien ---
  apparition: { ou: ['trottoir'], frequence: 1, max: 5 }, // ~1 par écran, 5 dans toute la ville

  // --- Ce qui rend chaque exemplaire unique (à garder AVANT les champs qui utilisent `moi`) ---
  creer: (alea) => ({ couleur: alea.choisir(['#e0465f', '#4a8af0']) }),
  taille: { l: 12, h: 10 },

  // --- Les autres ---
  offre: [], // ex. [{ service: 'compagnie', x: 6, y: 10, pour: ['humain'] }]
  recherche: { sommeil: 'perchoir' }, // mon besoin : le service qui y répond

  // --- La vie ---
  deplacement: { mode: 'chemins', vitesse: [10, 20], emprunte: ['trottoir', 'balcon', 'toit', 'facade', 'saut'] },
  comportement: {
    depart: 'flaner',
    etats: {
      flaner: { action: 'marcher', duree: [5, 15], puis: { pause: 2, dormir: 1 } }, // 2 chances contre 1
      pause: { action: 'attendre', duree: [2, 5], puis: 'flaner' },
      dormir: { action: 'utiliser', besoin: 'sommeil', pose: 'dormir', duree: [10, 20], puis: 'flaner' },
    },
  },
  reactions: [{ quand: (c) => c.pluie > 0.2, probabilite: 0.8, vitesse: 1.8 }],

  // --- L'apparence (tourné vers la droite ; retourné tout seul vers la gauche) ---
  apparence: {
    poses: { debout: {}, marcher: { images: 2, ips: 6 }, dormir: {} },
    dessiner(p, moi, { pose, image }) {
      if (pose === 'dormir') return p.rect(1, 7, 10, 3, moi.couleur)
      p.rect(1, 2, 10, 6, moi.couleur)
      p.brille(8, 4, 1, 1, '#ffffff') // brille la nuit
      p.rect(3 - image, 8, 2, 2, moi.couleur)
      p.rect(7 + image, 8, 2, 2, moi.couleur)
    },
  },
})
