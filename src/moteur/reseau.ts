import { SOL, type TypeChemin } from './types'

/** Un point du réseau : une arête, et la distance parcourue depuis son début. */
export interface Lieu { arete: number; d: number }
export interface Etape { arete: number; de: number; vers: number }

interface Noeud { x: number; y: number; types: Set<TypeChemin>; aretes: number[] }
interface Arete { type: TypeChemin; a: number; b: number; dx: number; dy: number; long: number; profondeur?: number; piece?: string }
export interface Segment { type: TypeChemin; x1: number; y1: number; x2: number; y2: number; profondeur?: number; piece?: string }

const TOLERANCE = 1.5
const SAUT_MAX = 34
/** Un chemin pénible « coûte » plus que sa longueur : on ne grimpe pas pour rien. */
const PEINE: Record<TypeChemin, number> = { trottoir: 1, escalier: 1.2, balcon: 1, toit: 1, auvent: 1, facade: 1.6, ascenseur: 0.4, saut: 1.6, interieur: 1, couloir: 1 }
/** Un chemin qui appartient à une pièce n'est ouvert qu'à ceux qui y vivent. */
const ouvert = (a: Arete, types: readonly TypeChemin[], piece?: string) => types.includes(a.type) && (!a.piece || a.piece === piece)
const SAUTABLES: TypeChemin[] = ['balcon', 'toit', 'facade', 'auvent']

/** Graphe de tous les chemins de la ville, qui boucle horizontalement. */
export class Reseau {
  noeuds: Noeud[] = []
  aretes: Arete[] = []
  /** Arêtes déjà triées par types de chemin : le réseau ne change plus une fois tracé. */
  private tirages = new Map<string, { possibles: (readonly [Arete, number])[]; total: number }>()

  constructor(readonly largeur: number, segments: Segment[]) {
    const n = Math.ceil(largeur / 100)
    const tous: Segment[] = [...segments]
    for (let i = 0; i < n; i++) tous.push({ type: 'trottoir', x1: (i * largeur) / n, y1: SOL, x2: ((i + 1) * largeur) / n, y2: SOL })
    const bouts = tous.flatMap((s) => [[s.x1, s.y1], [s.x2, s.y2]] as [number, number][])
    for (const s of tous) {
      const dx = s.x2 - s.x1, dy = s.y2 - s.y1, long = Math.hypot(dx, dy)
      if (long < 0.01) continue
      // Coupe le segment là où un autre chemin le touche.
      const coupes = [0, 1]
      for (const [px, py] of bouts) {
        const ex = this.ecart(s.x1, px), ey = py - s.y1
        const t = (ex * dx + ey * dy) / (long * long)
        if (t > 0.001 && t < 0.999 && Math.hypot(ex - t * dx, ey - t * dy) < TOLERANCE) coupes.push(t)
      }
      coupes.sort((a, b) => a - b)
      let avant = this.noeud(s.x1, s.y1)
      for (const t of coupes.slice(1)) {
        const ici = this.noeud(s.x1 + t * dx, s.y1 + t * dy)
        if (ici !== avant) this.relier(avant, ici, s.type, s.profondeur, s.piece)
        avant = ici
      }
    }
    this.ajouterSauts()
  }

  private noeud(x: number, y: number): number {
    const i = this.noeuds.findIndex((n) => Math.hypot(this.ecart(n.x, x), n.y - y) < TOLERANCE)
    if (i >= 0) return i
    return this.noeuds.push({ x: this.boucler(x), y, types: new Set(), aretes: [] }) - 1
  }

  private relier(a: number, b: number, type: TypeChemin, profondeur?: number, piece?: string) {
    const na = this.noeuds[a]!, nb = this.noeuds[b]!
    const dx = this.ecart(na.x, nb.x), dy = nb.y - na.y
    const i = this.aretes.push({ type, a, b, dx, dy, long: Math.hypot(dx, dy), profondeur, piece }) - 1
    for (const n of [na, nb]) { n.types.add(type); n.aretes.push(i) }
  }

  /** Relie d'un bond les surfaces proches : gouttière et balcon, toit et toit voisin... */
  private ajouterSauts() {
    const candidats = this.noeuds.map((_, i) => i).filter((i) => SAUTABLES.some((t) => this.noeuds[i]!.types.has(t)))
    const paires: [number, number][] = []
    candidats.forEach((a, k) => {
      const na = this.noeuds[a]!
      for (const b of candidats.slice(k + 1)) {
        const nb = this.noeuds[b]!
        if (Math.hypot(this.ecart(na.x, nb.x), nb.y - na.y) > SAUT_MAX) continue
        if (!na.aretes.some((i) => this.aretes[i]!.a === b || this.aretes[i]!.b === b)) paires.push([a, b])
      }
    })
    for (const [a, b] of paires) this.relier(a, b, 'saut')
  }

  boucler(x: number): number {
    return ((x % this.largeur) + this.largeur) % this.largeur
  }
  /** Plus court décalage horizontal de a vers b, en tenant compte de la boucle. */
  ecart(a: number, b: number): number {
    // Appelé sans cesse : presque toujours, les deux points sont du même côté de la boucle.
    const direct = b - a
    if (Math.abs(direct) <= this.largeur / 2) return direct
    const d = this.boucler(direct)
    return d > this.largeur / 2 ? d - this.largeur : d
  }

  position(l: Lieu): { x: number; y: number } {
    const e = this.aretes[l.arete]!, n = this.noeuds[e.a]!, t = l.d / e.long
    return { x: this.boucler(n.x + e.dx * t), y: n.y + e.dy * t }
  }

  /** `piece` : celle où vit celui qui demande. */
  plusProche(x: number, y: number, types: readonly TypeChemin[], piece?: string): Lieu | null {
    let mieux: Lieu | null = null, min = Infinity
    this.aretes.forEach((e, arete) => {
      if (e.type === 'saut' || !ouvert(e, types, piece)) return
      const n = this.noeuds[e.a]!
      const ex = this.ecart(n.x, x), ey = y - n.y
      const t = Math.max(0, Math.min(1, (ex * e.dx + ey * e.dy) / (e.long * e.long)))
      const dist = Math.hypot(ex - t * e.dx, ey - t * e.dy)
      if (dist < min) { min = dist; mieux = { arete, d: t * e.long } }
    })
    return mieux
  }

  /** Lieu au hasard sur ces chemins, r dans [0, 1[. `piece` : celle où vit celui qui demande. */
  auHasard(types: readonly TypeChemin[], r: number, piece?: string): Lieu | null {
    const cle = `${types.join()}|${piece ?? ''}`
    let choix = this.tirages.get(cle)
    if (!choix) {
      const possibles = this.aretes.map((e, i) => [e, i] as const).filter(([e]) => ouvert(e, types, piece))
      this.tirages.set(cle, (choix = { possibles, total: possibles.reduce((s, [e]) => s + e.long, 0) }))
    }
    let reste = r * choix.total
    for (const [e, arete] of choix.possibles) {
      if (reste < e.long) return { arete, d: reste }
      reste -= e.long
    }
    return null
  }

  /** Calcule tous les trajets possibles depuis un lieu. */
  explorer(depart: Lieu, types: readonly TypeChemin[], piece?: string): Trajets {
    const cout = new Array<number>(this.noeuds.length).fill(Infinity)
    const via = new Array<number>(this.noeuds.length).fill(-1)
    const afaire = new Set<number>()
    const e0 = this.aretes[depart.arete]!
    cout[e0.a] = depart.d * PEINE[e0.type]
    cout[e0.b] = (e0.long - depart.d) * PEINE[e0.type]
    afaire.add(e0.a).add(e0.b)
    while (afaire.size) {
      let ici = -1
      for (const n of afaire) if (ici < 0 || cout[n]! < cout[ici]!) ici = n
      afaire.delete(ici)
      for (const i of this.noeuds[ici]!.aretes) {
        const e = this.aretes[i]!
        if (!ouvert(e, types, piece)) continue
        const la = e.a === ici ? e.b : e.a
        const c = cout[ici]! + e.long * PEINE[e.type]
        if (c < cout[la]!) { cout[la] = c; via[la] = i; afaire.add(la) }
      }
    }
    return new Trajets(this, depart, cout, via)
  }
}

export class Trajets {
  constructor(private r: Reseau, private depart: Lieu, private cout: number[], private via: number[]) {}

  private fin(cible: Lieu): { cout: number; noeud: number } {
    const e = this.r.aretes[cible.arete]!, p = PEINE[e.type]
    if (cible.arete === this.depart.arete) return { cout: Math.abs(cible.d - this.depart.d) * p, noeud: -1 }
    const parA = this.cout[e.a]! + cible.d * p, parB = this.cout[e.b]! + (e.long - cible.d) * p
    return parA <= parB ? { cout: parA, noeud: e.a } : { cout: parB, noeud: e.b }
  }

  coutVers(cible: Lieu): number {
    return this.fin(cible).cout
  }

  routeVers(cible: Lieu): Etape[] {
    let { cout, noeud } = this.fin(cible)
    if (cout === Infinity) return []
    if (noeud < 0) return [{ arete: cible.arete, de: this.depart.d, vers: cible.d }]
    const debut = (arete: number, n: number) => (this.r.aretes[arete]!.a === n ? 0 : this.r.aretes[arete]!.long)
    const route: Etape[] = [{ arete: cible.arete, de: debut(cible.arete, noeud), vers: cible.d }]
    while (this.via[noeud]! >= 0) {
      const i = this.via[noeud]!, e = this.r.aretes[i]!
      const avant = e.a === noeud ? e.b : e.a
      route.unshift({ arete: i, de: debut(i, avant), vers: debut(i, noeud) })
      noeud = avant
    }
    route.unshift({ arete: this.depart.arete, de: this.depart.d, vers: debut(this.depart.arete, noeud) })
    return route
  }
}
