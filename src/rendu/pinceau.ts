import { connaitTexte, ecrirePixels, largeurPixels } from './police'

/** Outils de dessin en pixels. Coordonnées : (0,0) en haut à gauche du truc ; déborder est permis (marge). */

export interface Halo { x: number; y: number; r: number; couleur: string; force: number }

/** Fusée de feu d'artifice : elle monte, éclate en (x, y) sur un rayon r, retombe, et recommence toutes les `periode` secondes. */
export interface Gerbe { x: number; y: number; r: number; couleurs: string[]; periode: number }

/** Comment une pièce s'anime : néon stable, néon défectueux, fenêtre qui s'allume et s'éteint. */
export type Vie = 'fixe' | 'neon' | 'casse' | 'fenetre'
export interface OptionsPiece {
  x: number; y: number; l: number; h: number
  images?: number
  ips?: number
  vie?: Vie
}
export interface Piece extends Required<OptionsPiece> { vues: Calque[]; halos: Halo[] }
/** couleurs = éclairées par le moment de la journée ; lumiere = brille par elle-même. */
export interface Calque { couleurs: HTMLCanvasElement; lumiere: HTMLCanvasElement | null }
/** (x, y) : où poser l'image par rapport au coin du truc, une fois les bords vides coupés. */
export interface Plan extends Calque { x: number; y: number; pieces: Piece[]; halos: Halo[]; gerbes: Gerbe[] }
export interface Dessin { fond: Plan; devant: Plan | null; vapeurs: { x: number; y: number }[] }

export interface OptionsTexte { taille?: number; vertical?: boolean; brille?: boolean }

const POLICE = '"MS Gothic","Hiragino Sans","Noto Sans JP",monospace'
/** Toile gardée en mémoire ordinaire : on relit ses pixels une fois peinte (voir `texture`). */
export const LISIBLE: CanvasRenderingContext2DSettings = { willReadFrequently: true }
const toile = (l: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = Math.max(1, Math.ceil(l))
  c.height = Math.max(1, Math.ceil(h))
  return c
}

/** Partie d'une toile réellement peinte */
interface Bords { x1: number; y1: number; x2: number; y2: number }
/** Garde la partie peinte : autour d'un passant, la marge vide pèse vingt fois plus que lui. */
export function cadrer({ x1, y1, x2, y2 }: Bords, l: number, h: number) {
  const x = Math.max(0, Math.floor(x1)), y = Math.max(0, Math.floor(y1))
  const large = Math.min(l, Math.ceil(x2)) - x, haut = Math.min(h, Math.ceil(y2)) - y
  return large > 0 && haut > 0 ? { x, y, l: large, h: haut } : { x: 0, y: 0, l: 1, h: 1 }
}

const textes = new Map<string, HTMLCanvasElement>()
/** Texte sans lissage : chaque pixel est plein ou vide. */
export function imageTexte(texte: string, couleur: string, taille = 10, vertical = false): HTMLCanvasElement {
  const cle = [texte, couleur, taille, vertical].join('|')
  const connu = textes.get(cle)
  if (connu) return connu
  if (!vertical && connaitTexte(texte)) {
    const c = toile(largeurPixels(texte), 13), g = c.getContext('2d', LISIBLE)!
    g.fillStyle = couleur
    ecrirePixels(g, texte, 0, 3)
    textes.set(cle, c)
    return c
  }
  const police = `${taille}px ${POLICE}`
  const lettres = vertical ? [...texte] : [texte]
  const mesure = toile(1, 1).getContext('2d')!
  mesure.font = police
  const c = toile(vertical ? taille + 2 : Math.ceil(mesure.measureText(texte).width) + 1, vertical ? lettres.length * (taille + 1) + 1 : taille + 3)
  const g = c.getContext('2d', LISIBLE)!
  g.font = police
  g.textBaseline = 'top'
  g.fillStyle = couleur
  lettres.forEach((s, i) => g.fillText(s, 0, 1 + i * (taille + 1)))
  const d = g.getImageData(0, 0, c.width, c.height)
  const [r, v, b] = [1, 3, 5].map((i) => parseInt(couleur.slice(i, i + 2), 16))
  for (let i = 0; i < d.data.length; i += 4) {
    const plein = d.data[i + 3]! > 115
    d.data.set([r!, v!, b!, plein ? 255 : 0], i)
  }
  g.putImageData(d, 0, 0)
  textes.set(cle, c)
  return c
}

class PlanDessin {
  readonly c: HTMLCanvasElement
  readonly g: CanvasRenderingContext2D
  private lum: HTMLCanvasElement | null = null
  private lumG: CanvasRenderingContext2D | null = null
  pieces: Piece[] = []
  halos: Halo[] = []
  gerbes: Gerbe[] = []
  private bords: Bords = { x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }
  constructor(private l: number, private h: number, private marge: number) {
    this.c = toile(l + 2 * marge, h + 2 * marge)
    this.g = this.prep(this.c)
  }
  private prep(c: HTMLCanvasElement) {
    const g = c.getContext('2d', LISIBLE)!
    g.imageSmoothingEnabled = false
    g.translate(this.marge, this.marge)
    return g
  }
  get lumiereExistante() { return this.lumG }
  get lumiere() {
    if (!this.lumG) {
      this.lum = toile(this.l + 2 * this.marge, this.h + 2 * this.marge)
      this.lumG = this.prep(this.lum)
    }
    return this.lumG
  }
  /** À appeler pour tout ce qui est peint : le reste est coupé à la fin. */
  peint(x: number, y: number, l: number, h: number) {
    const b = this.bords
    b.x1 = Math.min(b.x1, x)
    b.y1 = Math.min(b.y1, y)
    b.x2 = Math.max(b.x2, x + l)
    b.y2 = Math.max(b.y2, y + h)
  }
  finir(): Plan {
    const { marge: m, bords: b } = this
    // Une pièce n'a pas de marge : rien à couper.
    if (!m) return { x: 0, y: 0, couleurs: this.c, lumiere: this.lum, pieces: this.pieces, halos: this.halos, gerbes: this.gerbes }
    const z = cadrer({ x1: b.x1 + m, y1: b.y1 + m, x2: b.x2 + m, y2: b.y2 + m }, this.c.width, this.c.height)
    const couper = (c: HTMLCanvasElement) => {
      const n = toile(z.l, z.h)
      n.getContext('2d', LISIBLE)!.drawImage(c, -z.x, -z.y)
      return n
    }
    return { x: z.x - m, y: z.y - m, couleurs: couper(this.c), lumiere: this.lum && couper(this.lum), pieces: this.pieces, halos: this.halos, gerbes: this.gerbes }
  }
}

export class Pinceau {
  private fond: PlanDessin
  private avant: PlanDessin | null = null
  private plan: PlanDessin
  private vapeurs: { x: number; y: number }[] = []

  constructor(readonly l: number, readonly h: number, private marge = 30) {
    this.fond = this.plan = new PlanDessin(l, h, marge)
  }

  /** Rectangle plein, éclairé par le moment de la journée. */
  rect(x: number, y: number, l: number, h: number, couleur: string) {
    if (l <= 0 || h <= 0) return
    const [a, b, c, d] = [Math.round(x), Math.round(y), Math.round(l), Math.round(h)]
    this.plan.g.fillStyle = couleur
    this.plan.g.fillRect(a, b, c, d)
    this.plan.peint(a, b, c, d)
    this.plan.lumiereExistante?.clearRect(a, b, c, d)
  }
  /** Rectangle qui brille la nuit (et reste visible le jour). */
  brille(x: number, y: number, l: number, h: number, couleur: string) {
    this.rect(x, y, l, h, couleur)
    this.lueur(x, y, l, h, couleur)
  }
  /** Ne se voit que la nuit, par-dessus ce qui est déjà peint. */
  lueur(x: number, y: number, l: number, h: number, couleur: string) {
    if (l <= 0 || h <= 0) return
    const [a, b, c, d] = [Math.round(x), Math.round(y), Math.round(l), Math.round(h)]
    this.plan.lumiere.fillStyle = couleur
    this.plan.lumiere.fillRect(a, b, c, d)
    this.plan.peint(a, b, c, d)
  }
  /** Assombrit ce qui est déjà peint : ombre portée. */
  ombre(x: number, y: number, l: number, h: number, force = 0.3) {
    for (const g of [this.plan.g, this.plan.lumiereExistante]) {
      if (!g || l <= 0 || h <= 0) continue
      g.save()
      g.globalCompositeOperation = 'source-atop'
      g.fillStyle = `rgba(12,6,40,${force})`
      g.fillRect(Math.round(x), Math.round(y), Math.round(l), Math.round(h))
      g.restore()
    }
  }
  /** Ligne d'un pixel d'épaisseur (ou plus). */
  ligne(x1: number, y1: number, x2: number, y2: number, couleur: string, epaisseur = 1) {
    const n = Math.max(1, Math.round(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1))))
    for (let i = 0; i <= n; i++) this.rect(Math.round(x1 + ((x2 - x1) * i) / n), Math.round(y1 + ((y2 - y1) * i) / n), 1, epaisseur, couleur)
  }
  /** Ellipse pleine en pixels. */
  ellipse(cx: number, cy: number, rx: number, ry: number, couleur: string, brille = false) {
    for (let y = -Math.floor(ry); y <= ry; y++) {
      const d = Math.round(rx * Math.sqrt(Math.max(0, 1 - (y / (ry + 0.01)) ** 2)))
      if (d > 0) (brille ? this.brille : this.rect).call(this, cx - d, cy + y, d * 2, 1, couleur)
    }
  }
  texte(texte: string, x: number, y: number, couleur: string, o: OptionsTexte = {}) {
    const img = imageTexte(texte, couleur, o.taille, o.vertical)
    this.plan.g.drawImage(img, Math.round(x), Math.round(y))
    this.plan.peint(Math.round(x), Math.round(y), img.width, img.height)
    if (o.brille) this.plan.lumiere.drawImage(img, Math.round(x), Math.round(y))
  }
  tailleTexte(texte: string, o: OptionsTexte = {}): { l: number; h: number } {
    const img = imageTexte(texte, '#ffffff', o.taille, o.vertical)
    return { l: img.width, h: img.height }
  }
  /** Copie un morceau d'image (planches PNG). */
  image(img: CanvasImageSource, sx: number, sy: number, l: number, h: number, x = 0, y = 0, lumineuse = false) {
    ;(lumineuse ? this.plan.lumiere : this.plan.g).drawImage(img, sx, sy, l, h, x, y, l, h)
    this.plan.peint(x, y, l, h)
  }
  /** Lueur douce autour d'une lampe. */
  halo(x: number, y: number, r: number, couleur: string, force = 0.3) {
    this.plan.halos.push({ x, y, r, couleur, force })
  }
  /** Feu d'artifice : chaque départ prend une couleur au hasard dans la liste. */
  gerbe(x: number, y: number, r: number, couleurs: string[], periode: number) {
    this.plan.gerbes.push({ x, y, r, couleurs, periode })
  }
  /** Élément animé, posé par-dessus le dessin. Dans `dessiner`, (0,0) est le coin de la pièce. */
  piece(o: OptionsPiece, dessiner: (p: Pinceau, image: number) => void) {
    const plein = { images: 1, ips: 4, vie: 'fixe' as Vie, ...o, x: Math.round(o.x), y: Math.round(o.y) }
    let halos: Halo[] = []
    const vues = Array.from({ length: plein.images }, (_, i) => {
      const q = new Pinceau(o.l, o.h, 0)
      dessiner(q, i)
      const f = q.fond.finir()
      halos = f.halos
      return { couleurs: f.couleurs, lumiere: f.lumiere }
    })
    this.plan.pieces.push({ ...plein, vues, halos })
  }
  /** Ce qui est peint ici passe devant les personnages : rambardes, rideaux... */
  devant(dessiner: () => void) {
    const avant = this.plan
    this.plan = this.avant ??= new PlanDessin(this.l, this.h, this.marge)
    dessiner()
    this.plan = avant
  }
  /** Source de vapeur. */
  vapeur(x: number, y: number) {
    this.vapeurs.push({ x, y })
  }

  finir(): Dessin {
    return { fond: this.fond.finir(), devant: this.avant?.finir() ?? null, vapeurs: this.vapeurs }
  }
}
