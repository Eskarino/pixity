import type { Pinceau } from '@/rendu/pinceau'
import type { Alea } from './hasard'

/** Hauteur de vue de référence, en pixels, et ligne du sol. */
export const HAUTEUR = 300
export const SOL = 250
/** Hauteur des galeries au-dessus de la rue : un rez-de-chaussée et un étage. */
export const GALERIE = 90
/** La ville boucle : ce qui sort de l'écran à gauche de plus que cela réapparaît à droite. Rien de posé ne doit être plus large. */
export const LARGEUR_MAX = 280
/** Hauteur de la voie aérienne qui traverse le quartier du fond (dessus du rail). */
export const VOIE = 80

export type Categorie = 'batiment' | 'habitant' | 'vehicule' | 'decor'

/** Surfaces sur lesquelles on se déplace. Un bâtiment les déclare, un habitant dit lesquelles il emprunte. « interieur » : le sol d'une pièce, derrière une vitrine. « couloir » : derrière un mur, on n'y voit personne. */
export const TYPES_CHEMIN = ['trottoir', 'escalier', 'balcon', 'toit', 'facade', 'auvent', 'ascenseur', 'saut', 'interieur', 'couloir'] as const
export type TypeChemin = (typeof TYPES_CHEMIN)[number]

/**
 * Endroits où un truc peut apparaître.
 * - rue : une parcelle (bâtiments)
 * - trottoir, escalier, balcon, toit... : sur ce type de chemin
 * - ciel : au-dessus de la rue ; ciel-moyen : juste derrière ; ciel-lointain : entre deux rangées d'immeubles du fond
 * - voie : sur le rail aérien, dans le quartier du fond
 * - horizon : si loin qu'il ne défile pas ; on le voit de partout
 * - galerie : la passerelle elle-même, devant les façades
 * - liaison : parcelle libre qui relie la rue à une galerie
 * - toit-libre : seul sur le toit d'un bâtiment, qui lui laisse la place et l'accès
 * - aerien : suspendu devant les façades (câbles, lanternes)
 */
export const ZONES = ['rue', 'galerie', 'liaison', 'toit-libre', 'ciel', 'ciel-moyen', 'ciel-lointain', 'voie', 'horizon', 'aerien', ...TYPES_CHEMIN] as const
export type Zone = (typeof ZONES)[number]
/** Profondeur à laquelle vit un truc : la rue, ou un plan du ciel derrière elle. */
export type PlanVille = 'rue' | 'ciel-moyen' | 'ciel-lointain' | 'horizon'

export type Intervalle = [min: number, max: number]
export interface Taille { l: number; h: number }

/** Ce que tout truc peut savoir du monde qui l'entoure. Valeurs entre 0 et 1. */
export interface Contexte {
  moment: string
  meteo: string
  /** De 0 à 24 */
  heure: number
  /** 0 en plein jour, 1 en pleine nuit */
  nuit: number
  pluie: number
  brume: number
  vent: number
  orage: number
  mouille: number
  /** 1 tant qu'un truc qui déclare `fete` est là */
  fete: number
}

export interface Apparition {
  ou: Zone[]
  /** Bâtiment : poids face aux autres bâtiments. Autres : nombre moyen par écran (500 px) de ville. */
  frequence: number
  /** Nombre garanti et nombre maximal, dans toute la ville. Un bâtiment garanti prend la place d'un autre. */
  min?: number
  max?: number
  /** Bâtiment : largeurs de parcelle acceptées. Décor posé : place à garder libre, tirée au sort et transmise dans `place.largeur`. */
  largeur?: Intervalle
  /** Bâtiment : peut servir de socle à une galerie, ou être posé dessus (il respecte place.socle et place.etagesMax). */
  superposable?: boolean
  /** Bâtiment : rien ne se pose devant lui sur le trottoir, sauf au bord de la chaussée. */
  degage?: boolean
  /** Ciel et aérien : distance au haut de l'écran, en pixels. */
  altitude?: Intervalle
  /** Aérien : tendu entre les `accroches` de deux bâtiments, distants de tant de pixels. Remplace `altitude`. */
  tendu?: Intervalle
  /** Trottoir : distance à la façade, en pixels (0 à 40). À partir de 25, c'est le bord de la chaussée : il ne gêne plus les boutiques. */
  profondeur?: Intervalle
  /** Trottoir : distance minimale entre deux exemplaires, pour ne pas les voir côte à côte. */
  ecart?: number
  /** Trottoir : un exemplaire tous les tant de pixels, à intervalles réguliers. Remplace `frequence`. */
  espacement?: number
  /** Visiteur de passage : surgit de temps en temps (secondes entre deux) au lieu d'être là au départ. */
  toutesLes?: Intervalle
  /** Visiteur de passage : n'arrive que dans ces conditions. */
  quand?(c: Contexte): boolean
  /** Avec `ou: ['interieur']` : la pièce où il vit. */
  piece?: string
  /** Décor : posé là où un autre truc offre ce service, un exemplaire par offre. Remplace `ou` et `frequence`. */
  installe?: string
  /** Arrive avec quelqu'un qui porte cette étiquette, et le suit partout. Il l'attend dehors, sans prendre de place. Ceux qui ont un chez-soi n'acceptent qu'un compagnon de la même `piece`. */
  avec?: string
}

/** Ce que l'on regarde en ce moment : à dessiner. */
export interface Vue {
  pose: string
  image: number
  /** Signes donnés par les réactions, ex. 'parapluie' */
  marques: ReadonlySet<string>
  /** Côté vers lequel il est tourné : ne change que si `apparence.asymetrique` est vrai, sinon toujours 1. */
  sens?: 1 | -1
  /** Style de dessin choisi dans le menu, parmi `apparence.styles`. Vide si le truc n'en propose pas. */
  style: string
  /** Change à chaque ouverture de la page, même pour une ville déjà vue. Pour le dessin seulement : la simulation n'en sait rien. */
  visite: number
}

export interface Style { id: string; nom: string }
export interface Pose {
  images?: number
  ips?: number
  /** Pose réservée à certains exemplaires : les autres en prennent une autre. */
  si?(moi: any): boolean
}

export interface ApparenceDessinee<D> {
  dessiner(p: Pinceau, moi: D, vue: Vue): void
  poses?: Record<string, Pose>
  /** false : ne pas retourner l'image quand le truc va à gauche (utile s'il porte du texte) */
  miroir?: boolean
  /** Ses deux profils sont différents : `dessiner` reçoit `vue.sens`, et l'image reste retournée quand il va à gauche. */
  asymetrique?: boolean
  /** Plusieurs façons de le dessiner, au choix dans le menu. La première sert par défaut. */
  styles?: Style[]
}
export interface ApparencePng {
  /** Fichier posé à côté du truc. Une ligne par pose, une colonne par image, cases de la taille du truc. */
  png: string
  /** Même planche, seulement les pixels qui brillent la nuit. */
  pngLumineux?: string
  poses?: Record<string, Pose & { ligne?: number }>
  miroir?: boolean
}

export interface Offre {
  /** Ce qui est proposé : 'repas', 'perchoir', 'logement'... Vocabulaire libre. */
  service: string
  /** Pièce où se trouve ce qui s'installe ici : il porte la marque « occupe » tant que celui dont c'est le chez-soi y est. */
  piece?: string
  /** Position dans le repère du truc : (0,0) en haut à gauche, y = h au sol. */
  x: number
  y: number
  places?: number
  etiquettes?: string[]
  /** Réservé à ceux qui ont une de ces étiquettes. */
  pour?: string[]
  /** Pose conseillée à celui qui l'utilise, ou poids de chaque pose possible : { debout: 3, fumer: 1 }. */
  pose?: Suite
  /** Côté vers lequel on se tourne : -1 à gauche, 1 à droite. */
  vers?: 1 | -1
  /** Offre valable dans ces conditions seulement. */
  quand?(c: Contexte): boolean
  /** Au-dessus de 1, on accepte de venir de plus loin. */
  attrait?: number
  /** Deux voisins qui en profitent font parfois ce geste l'un vers l'autre. */
  geste?: Geste
  /** Celui qui l'utilise disparaît à l'intérieur (porte). */
  cache?: boolean
}

export interface Geste {
  pose: string
  /** Durée du geste, en secondes */
  duree: number
  /** Temps moyen entre deux gestes, quand deux voisins sont là */
  toutesLes: number
}

/** Lumière jetée sur les passants la nuit. (x, y) : centre de la zone éclairée, au sol. */
export interface Lampe {
  x: number
  y: number
  rayon: number
  couleur: string
  /** De 0 à 1 */
  force: number
}

export interface Recherche {
  service: string
  /** L'offre doit porter toutes ces étiquettes. */
  etiquettes?: string[]
  /** Distance maximale à parcourir. */
  rayon?: number
}

/** Ligne brisée empruntable, dans le repère du truc. Les chemins qui se touchent sont reliés. */
export interface Chemin {
  type: TypeChemin
  points: [x: number, y: number][]
  /** Chemin privé : nom de la pièce, un mot libre (« couture »...). N'y passent que ceux qui demandent la même dans `apparition.piece`. */
  piece?: string
  /** Trottoir étroit : place disponible devant la ligne, en pixels. */
  profondeur?: number
}

export type Suite = string | Record<string, number>

export interface Etat {
  action: string
  duree?: Intervalle
  /** État suivant, ou poids de chaque état possible. 'partir' fait quitter la ville. */
  puis?: Suite
  /** État suivant en cas d'échec (rien de libre). Par défaut : l'état de départ. */
  sinon?: string
  /** Pour « utiliser » : une clé de `recherche`. */
  besoin?: string
  /** Pour « marcher » : chemins où flâner. */
  sur?: TypeChemin[]
  pose?: string
}

export interface Comportement { depart: string; etats: Record<string, Etat> }

export interface Reaction {
  quand(c: Contexte): boolean
  /** Tirée au sort une fois par individu à chaque épisode. */
  probabilite?: number
  /** Seulement hors de chez lui (voir `chezSoi`) : pas de parapluie au salon. */
  dehors?: boolean
  /** N'agit pas si l'individu porte déjà cette marque. */
  saufSi?: string
  marque?: string
  vitesse?: number
  /** Interrompt l'état en cours pour passer à celui-ci. */
  etat?: string
  /** Laisse tranquille celui qui est déjà en train d'utiliser une offre, ou en chemin pour. */
  saufOccupe?: boolean
}

export interface Toucher {
  /** Ce qu'il dit dans une bulle : une phrase à chaque fois, à tour de rôle. Anglais ou japonais, comme tout texte de la ville. */
  dit?: string[]
  /** État de son `comportement` qu'il prend aussitôt. */
  etat?: string
  /** Signe transmis au dessin tant que sa bulle est affichée (demande `dit`). */
  marque?: string
}

export type Deplacement =
  | { mode: 'chemins'; vitesse: Intervalle; emprunte: TypeChemin[] }
  | { mode: 'vol'; vitesse: Intervalle | ((moi: any) => Intervalle) }

export interface Place {
  largeur: number
  /** Où l'exemplaire apparaît : permet d'adapter sa taille à la profondeur. */
  zone: Zone
  /** Liaison : hauteur à franchir, un ou deux niveaux de GALERIE pixels. */
  hauteur: number
  /** Bâtiment surmonté d'une galerie : s'arrêter net à GALERIE pixels, sans toit. */
  socle: boolean
  /** Bâtiment : garder un toit plat, vide et accessible depuis le sol, et le déclarer dans `toitLibre`. */
  toitLibre: boolean
  /** Bâtiment : nombre d'étages à ne pas dépasser. */
  etagesMax: number
  /** Galerie : positions des piliers. */
  piliers: number[]
  /** Galerie : bords où elle se prolonge par un autre tronçon. */
  jonctions: { gauche: boolean; droite: boolean }
  /** Galerie : nombre commun à tous les tronçons d'une même passerelle, pour qu'ils se ressemblent. */
  serie: number
  /** Tendu : de combien l'accroche de droite est plus basse que celle de gauche (négatif si plus haute). */
  denivele: number
  /** Tendu : place libre sous l'accroche la plus basse, avant de gêner les vitrines. */
  degagement: number
}

export interface DefTruc<D = any> {
  id: string
  nom: string
  categorie: Categorie
  etiquettes?: string[]
  apparition: Apparition
  /** Tire au sort ce qui rend chaque exemplaire unique. À écrire avant les champs qui utilisent `moi`. */
  creer?(alea: Alea, place: Place): D
  taille: Taille | ((moi: D) => Taille)
  apparence: ApparenceDessinee<D> | ApparencePng
  offre?: Offre[] | ((moi: D) => Offre[])
  chemins?: (moi: D) => Chemin[]
  /** Points solides de la façade où l'on peut tendre quelque chose (câble, banderole). */
  accroches?: (moi: D) => { x: number; y: number }[]
  /** Bâtiment : surface libre sur le toit quand `place.toitLibre` la demande. (x, y) : son bord gauche. */
  toitLibre?: (moi: D) => { x: number; y: number; l: number } | null
  /** Ceux qui bougent retrouvent leurs couleurs dans cette lumière. Pour un truc qui ne bouge pas. */
  eclaire?: (moi: D) => Lampe[]
  recherche?: Record<string, string | Recherche>
  deplacement?: Deplacement
  comportement?: Comportement
  reactions?: Reaction[]
  /** Ce qu'il fait quand le visiteur clique dessus ou le touche du doigt. */
  auToucher?: Toucher
  /** Tant qu'il est là, `contexte.fete` vaut 1 : chacun y réagit à sa façon. */
  fete?: boolean
  /** Avec `apparition.avec` : lien tendu jusqu'à la main de son maître, depuis ce point de son dessin. */
  laisse?: { x: number; y: number; couleur: string }
  /** Avec `apparition.avec` et `piece` : clé de `recherche` qui dit où il s'installe tant que celui qu'il suit est occupé à la maison. */
  auRepos?: string
  /** Chance d'arriver accompagné (0 à 1) : les deux ont les mêmes envies et ne se quittent pas. */
  enDuo?: number
  /** La pièce `apparition.piece` est sa maison : il en sort quand son comportement l'emmène dehors, et y revient toujours. */
  chezSoi?: {
    /** Au bout de tant de secondes dehors, il finit ce qu'il faisait, puis rentre. */
    absence: Intervalle
    /** État de son comportement qui le ramène, d'action « rentrer ». */
    retour: string
  }
  /** S'arrête discuter quand il croise une connaissance. Prend la pose « parler » s'il en a une. */
  rencontre?: {
    /** Étiquette de ceux qu'il peut connaître */
    avec: string
    /** Part d'entre eux qu'il connaît (0 à 1) : toujours les mêmes dans une ville donnée */
    connait: number
    /** S'arrête à tous les coups, même pressé, même s'ils vont dans le même sens. Sinon, seulement en flânant sur un trottoir. */
    toujours?: boolean
    duree: Intervalle
  }
}

export function definirTruc<D>(def: DefTruc<D>): DefTruc {
  return def
}

export interface DefMoment {
  id: string
  nom: string
  ordre: number
  /** Heure (0 à 24) où ce moment bat son plein. Entre deux moments, l'ambiance se mélange. */
  heure: number
  /** Couleurs du ciel, de haut en bas. */
  ciel: string[]
  /** Lumière qui baigne la rue (multiplie les couleurs). */
  ambiante: string
  /** Teinte des immeubles du fond. */
  lointain: string
  moyen: string
  nuages: string
  /** Intensité des néons et fenêtres. */
  lumieres: number
  etoiles: number
}
export const definirMoment = (d: DefMoment) => d

export interface DefMeteo {
  /** Poids face aux autres temps quand la météo est en cycle : 0.7 revient bien plus souvent que 0.05. */
  chance: number
  id: string
  nom: string
  ordre: number
  pluie: number
  brume: number
  /** Éclairs par minute */
  eclairs: number
  vent: number
  nuages: number
  assombrit: number
}
export const definirMeteo = (d: DefMeteo) => d
