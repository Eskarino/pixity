import { Alea } from './hasard'
import type { Contexte, DefMeteo, DefMoment } from './types'

export type Rvb = [number, number, number]
export const rvb = (c: string): Rvb => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as Rvb
export const melanger = (a: number, b: number, t: number) => a + (b - a) * t
export const melangerRvb = (a: Rvb, b: Rvb, t: number) => a.map((v, i) => melanger(v, b[i]!, t)) as Rvb
export const versNombre = (c: Rvb) => c.reduce((n, v) => (n << 8) | Math.max(0, Math.min(255, Math.round(v))), 0)

/** Mélange deux valeurs de même forme. */
const mix = (a: any, b: any, t: number): any =>
  typeof a === 'number' ? melanger(a, b, t) : Array.isArray(a) ? a.map((v, i) => mix(v, b[i], t)) : Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k], b[k], t)]))
const borner = (v: number) => Math.max(0, Math.min(1, v))
const doux = (t: number) => t * t * (3 - 2 * t)

/** Durée d'une journée complète en cycle automatique, en secondes. */
export const DUREE_JOUR = 240
/** En cycle, un temps est retiré au sort toutes les 40 à 80 secondes. Il peut retomber sur le même. */
export const DUREE_TEMPS = [40, 80] as const

/** Course d'un astre dans le ciel. p : 0 au lever, 1 au coucher. */
function course(p: number): [number, number, number] {
  const y = 195 - 160 * Math.sin(Math.PI * p)
  return [0.1 + 0.8 * p, y, borner((222 - y) / 20)]
}
export const courseSoleil = (heure: number) => course((heure - 6) / 14)
export function courseLune(heure: number) {
  const h = (heure - 19.5 + 24) % 24
  return course((h > 17 ? h - 24 : h) / 11)
}

/** Un mélange en cours entre deux définitions de même forme (nombres, couleurs, listes). */
class Fondu<T extends object> {
  private de: any
  private t = 1
  private duree = 1
  valeur: any
  constructor(public cible: T, private lire: (d: T) => any) {
    this.valeur = this.de = lire(cible)
  }
  vers(cible: T, duree: number) {
    this.cible = cible
    this.de = this.valeur
    this.t = duree > 0 ? 0 : 1
    this.duree = duree
    if (this.t === 1) this.valeur = this.lire(cible)
  }
  avancer(dt: number) {
    if (this.t >= 1) return
    this.t = Math.min(1, this.t + dt / this.duree)
    this.valeur = mix(this.de, this.lire(this.cible), this.t)
  }
}

export const BANDES_CIEL = 16
/** Étale les quelques couleurs d'un ciel sur toutes les bandes. */
const etaler = (ciel: string[]): Rvb[] =>
  Array.from({ length: BANDES_CIEL }, (_, i) => {
    const p = (i / (BANDES_CIEL - 1)) * (ciel.length - 1), k = Math.min(ciel.length - 2, Math.floor(p))
    return melangerRvb(rvb(ciel[k]!), rvb(ciel[k + 1]!), p - k)
  })

export interface Lumiere {
  ciel: Rvb[]
  ambiante: Rvb
  lointain: Rvb
  moyen: Rvb
  nuages: Rvb
  lumieres: number
  etoiles: number
  /** [x en fraction de l'écran, y en pixels, opacité] */
  soleil: [number, number, number]
  lune: [number, number, number]
}
export interface Temps { pluie: number; brume: number; eclairs: number; vent: number; nuages: number; assombrit: number }

/** Moment de la journée et météo : deux réglages indépendants qui changent en douceur. */
export class Ambiance {
  /** L'heure qu'il est, de 0 à 24 : toute la lumière en découle. */
  heure: number
  lumiere!: Lumiere
  private horloge: { def: DefMoment; valeur: any }[]
  private dominant!: DefMoment
  /** Trajet rapide vers un moment choisi à la main */
  private voyage: { vers: DefMoment; de: number; ecart: number; t: number; duree: number } | null = null
  private fMeteo: Fondu<DefMeteo>
  private alea = new Alea('ambiance')
  private attenteEclair = 2
  cycle = false
  cycleMeteo = false
  /** Hasard du ciel : la page le remplace pour que chaque visite ait sa propre météo. */
  sort = new Alea('meteo')
  private attenteMeteo: number = DUREE_TEMPS[0]
  mouille = 0
  /** Intensité de l'éclair en cours, et numéro du dernier éclair */
  eclair = 0
  numeroEclair = 0
  /** Dits de l'extérieur : la page sait si la musique joue, le monde sait s'il y a fête. */
  musique = false
  fete = false

  constructor(readonly moments: DefMoment[], readonly meteos: DefMeteo[], moment = 'nuit', meteo = 'beau') {
    this.horloge = [...moments].sort((a, b) => a.heure - b.heure).map((d) => ({ def: d, valeur: {
      ciel: etaler(d.ciel), ambiante: rvb(d.ambiante), lointain: rvb(d.lointain), moyen: rvb(d.moyen), nuages: rvb(d.nuages),
      lumieres: d.lumieres, etoiles: d.etoiles,
    } }))
    this.heure = this.trouver(moments, moment).heure
    this.eclairer()
    this.fMeteo = new Fondu(this.trouver(meteos, meteo), (d) => ({ pluie: d.pluie, brume: d.brume, eclairs: d.eclairs, vent: d.vent, nuages: d.nuages, assombrit: d.assombrit }))
    this.mouille = this.temps.pluie > 0.2 ? 1 : 0
  }
  private trouver<T extends { id: string }>(liste: T[], id: string): T {
    return liste.find((d) => d.id === id) ?? liste[0]!
  }

  get moment() { return this.voyage?.vers ?? this.dominant }
  get meteo() { return this.fMeteo.cible }
  get temps(): Temps { return this.fMeteo.valeur }

  /** Rejoint un moment par le chemin le plus court : le ciel défile en accéléré. */
  choisirMoment(id: string, duree = 5) {
    const vers = this.trouver(this.moments, id)
    let ecart = (vers.heure - this.heure + 24) % 24
    if (ecart > 12) ecart -= 24
    this.voyage = { vers, de: this.heure, ecart, t: 0, duree }
    if (duree <= 0) this.avancerHeure(0)
  }

  private avancerHeure(dt: number) {
    const v = this.voyage
    if (v) {
      v.t = v.duree > 0 ? Math.min(1, v.t + dt / v.duree) : 1
      this.heure = v.t >= 1 ? v.vers.heure : (v.de + v.ecart * doux(v.t) + 24) % 24
      if (v.t >= 1) this.voyage = null
    } else if (this.cycle) this.heure = (this.heure + (dt * 24) / DUREE_JOUR) % 24
    else return
    this.eclairer()
  }

  private eclairer() {
    const n = this.horloge.length
    let i = this.horloge.findIndex((m) => m.def.heure > this.heure) - 1
    if (i < 0) i = n - 1 // avant le premier moment du jour, ou après le dernier
    const a = this.horloge[i]!, b = this.horloge[(i + 1) % n]!
    // Un moment garde sa lumière, puis cède la place dans les trois heures qui précèdent le suivant.
    const reste = n > 1 ? (b.def.heure - this.heure + 24) % 24 : 24
    const t = doux(borner(1 - reste / 3))
    this.dominant = t < 0.5 ? a.def : b.def
    const lune = courseLune(this.heure), valeur = mix(a.valeur, b.valeur, t)
    lune[2] *= borner(valeur.lumieres * 1.6 - 0.6)
    this.lumiere = { ...valeur, soleil: courseSoleil(this.heure), lune }
  }
  choisirMeteo(id: string, duree = 4) { this.fMeteo.vers(this.trouver(this.meteos, id), duree) }

  /** Tire le temps qu'il va faire, selon la `chance` de chacun. */
  tirerMeteo() {
    this.attenteMeteo = this.sort.entre(...DUREE_TEMPS)
    const id = this.sort.selonPoids(Object.fromEntries(this.meteos.map((m) => [m.id, m.chance])))
    if (id !== this.meteo.id) this.choisirMeteo(id, 10)
  }

  avancer(dt: number) {
    this.avancerHeure(dt)
    if (this.cycleMeteo && (this.attenteMeteo -= dt) <= 0) this.tirerMeteo()
    this.fMeteo.avancer(dt)
    const { pluie, eclairs } = this.temps
    this.mouille = Math.max(0, Math.min(1, this.mouille + (pluie > 0.05 ? (pluie * dt) / 8 : -dt / 40)))
    this.eclair = Math.max(0, this.eclair - dt * 2.5)
    if (eclairs > 0.5 && (this.attenteEclair -= dt) <= 0) {
      this.eclair = 1
      this.numeroEclair++
      // Souvent un doublé, puis une longue accalmie.
      this.attenteEclair = this.alea.chance(0.35) ? 0.18 : (60 / eclairs) * this.alea.entre(0.4, 1.6)
    }
  }

  get contexte(): Contexte {
    const t = this.temps
    return {
      moment: this.moment.id, meteo: this.meteo.id, heure: this.heure, nuit: this.lumiere.lumieres,
      pluie: t.pluie, brume: t.brume, vent: t.vent, orage: Math.min(1, t.eclairs / 10), mouille: this.mouille,
      musique: Number(this.musique), fete: Number(this.fete),
    }
  }
}
