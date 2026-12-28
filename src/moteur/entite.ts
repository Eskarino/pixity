import type { Alea } from './hasard'
import type { Etape, Lieu } from './reseau'
import type { DefTruc, Offre, PlanVille, Taille } from './types'

/** Un exemplaire d'un truc, vivant dans la ville. */
export interface Entite {
  id: number
  truc: DefTruc
  moi: any
  taille: Taille
  /** Fixe : coin bas gauche. Mobile : milieu bas. */
  x: number
  y: number
  z: number
  plan: PlanVille
  fixe: boolean
  alea: Alea
  dir: 1 | -1
  opacite: number
  cache: boolean
  partant: boolean

  etat: string
  tEtat: number
  duree: number
  attente: number
  pose: string
  tPose: number
  /** Secondes passées sans bouger d’un pixel */
  tImmobile: number

  vitesse: number
  allure: number
  marques: Set<string>
  reactions: { delai: number; tire: boolean; active: boolean }[]

  /** Ce qu'il est en train de dire au visiteur, et combien de fois on l'a touché */
  parole: { texte: string; reste: number } | null
  touches: number

  /** Déplacement sur les chemins */
  lieu: Lieu | null
  route: Etape[]
  dx: number
  dy: number
  profondeur: number
  altitude: number

  /** Offre visée ou utilisée */
  cible: OffreActive | null
  utilise: boolean
  tTrajet: number
  /** Pose prise pour profiter de l'offre */
  poseOffre: string | undefined
  /** Geste en cours avec un voisin, et moment à partir duquel il peut en refaire un */
  geste: { avec: Entite; pose: string; reste: number } | null
  gesteApres: number

  /** Pièce où il est installé (décor), et s'il est chez lui (habitant ; null : pas encore regardé) */
  piece: string | undefined
  chezLui: boolean | null
  /** Moment à partir duquel il est temps de rentrer */
  rentreApres: number

  /** Duo : le meneur décide, son compagnon le suit. */
  meneur: Entite | null
  compagnon: Entite | null
  /** Discussion en cours */
  bavarde: { avec: Entite; reste: number; dx: number } | null
  /** Moment à partir duquel il peut de nouveau s'arrêter discuter */
  bavardeApres: number
}

export interface OffreActive {
  proprio: Entite
  def: Offre
  occupants: Set<Entite>
  /** Point d'accès sur le réseau, selon les chemins empruntés */
  acces: Map<string, Lieu | null>
}
