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

  vitesse: number
  allure: number
  marques: Set<string>
  reactions: { delai: number; tire: boolean; active: boolean }[]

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
}

export interface OffreActive {
  proprio: Entite
  def: Offre
  occupants: Set<Entite>
  /** Point d'accès sur le réseau, selon les chemins empruntés */
  acces: Map<string, Lieu | null>
}
