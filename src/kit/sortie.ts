import type { Etat, TypeChemin } from '@/moteur/types'

/** Ce qu'on cherche dehors, à ajouter à `recherche`. */
export const ENVIES_DEHORS = { faim: 'repas', soif: 'verre' }
/** Chemins à emprunter pour sortir de chez soi et vivre en ville. */
export const CHEMINS_DEHORS: TypeChemin[] = ['interieur', 'couloir', 'trottoir', 'escalier', 'toit', 'ascenseur']

/** Une sortie en ville : à ajouter aux états de celui qui a un chez-soi. On part par « sortir », et l'on reprend « maison » au retour. */
export const etatsDehors = (maison: string): Record<string, Etat> => ({
  sortir: { action: 'marcher', duree: [18, 35], puis: { manger: 3, boire: 3, flaner: 1 }, sinon: maison },
  flaner: { action: 'marcher', duree: [15, 35], puis: { observer: 2, manger: 2, boire: 2, rentrer: 1 }, sinon: 'rentrer' },
  observer: { action: 'attendre', duree: [2, 6], puis: 'flaner' },
  manger: { action: 'utiliser', besoin: 'faim', duree: [15, 35], puis: 'flaner', sinon: 'flaner' },
  boire: { action: 'utiliser', besoin: 'soif', duree: [15, 35], puis: 'flaner', sinon: 'flaner' },
  admirer: { action: 'attendre', pose: 'admirer', duree: [9, 22], puis: 'flaner' },
  rentrer: { action: 'rentrer', puis: maison, sinon: 'rentrer' },
})

/** Dehors, il réagit au temps et à la fête comme n'importe quel passant. */
export const REACTIONS_DEHORS = [
  { quand: (c: { pluie: number }) => c.pluie > 0.2, dehors: true, probabilite: 0.6, marque: 'parapluie' },
  { quand: (c: { pluie: number }) => c.pluie > 0.2, dehors: true, saufSi: 'parapluie', vitesse: 2.1 },
  { quand: (c: { fete: number }) => c.fete > 0, dehors: true, probabilite: 0.75, etat: 'admirer', saufOccupe: true },
]
