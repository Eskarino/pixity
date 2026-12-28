import { Application, Container, Graphics, RenderTexture, Sprite, Texture, TilingSprite } from 'pixi.js'
import { BANDES_CIEL, melangerRvb, rvb, versNombre, type Rvb } from '@/moteur/ambiance'
import type { Entite } from '@/moteur/entite'
import { LONGUEUR } from '@/moteur/generateur'
import { Alea } from '@/moteur/hasard'
import { PARALLAXE, type Monde } from '@/moteur/monde'
import { HAUTEUR, LARGEUR_MAX, SOL, VOIE, type PlanVille } from '@/moteur/types'
import * as decor from './decor'
import { megalopole, SURPLUS_MEGA, trafic, type ReglageMega } from './megalopole'
import { textureBulle, textureHalo } from './textures'
import { Visuel, type Eclairage } from './visuel'

/** Gouttes pour un écran de 533 × 300 pixels ; il en faut plus quand la vue recule. */
const GOUTTES = 420, GOUTTES_MAX = 2000
const ETOILES = 400, L_ETOILES = 2560
export const VUE_MIN = 160
/** Vue normale : assez reculée pour voir les immeubles posés sur les galeries. */
const VUE = 430
/** Sur téléphone : plus loin en portrait, où l'image est étroite ; plus près en paysage, où elle est basse. */
const VUE_PORTRAIT = 500, VUE_BASSE = 320
const VUE_MAX = 520
/** Hauteur ajoutée aux tours du fond */
const SURPLUS = 30
/** La mégalopole de l'horizon, du plan le plus lointain au plus proche. `air` : part de la couleur du ciel. */
const MEGA: { reglage: ReglageMega; x: number; y: number; air: number; feux: number }[] = [
  { reglage: { bas: 185, pic: 165, centres: 7, rangs: 4, densite: 0.2, viaducs: 0 }, x: 0.04, y: 0.35, air: 0.66, feux: 0.6 },
  { reglage: { bas: 135, pic: 135, centres: 8, rangs: 3, densite: 0.17, viaducs: 2 }, x: 0.1, y: 0.45, air: 0.36, feux: 0.8 },
]
/** Files de véhicules entre les tours géantes : hauteur, vitesse, plan */
const FILES = [{ y: 34, v: 5, plan: 0 }, { y: 66, v: -7, plan: 0 }, { y: 98, v: 9, plan: 1 }, { y: 136, v: -12, plan: 1 }]
const BLANC: Rvb = [255, 255, 255]
/** Rangées d'immeubles du fond */
const FOND = { lointain: { x: 0.2, y: 0.6 }, moyen: { x: 0.45, y: 0.75 } }

interface Fond { murs: TilingSprite; feux: TilingSprite }
interface FondMega extends Fond { balises: TilingSprite; files: { s: TilingSprite; y: number; v: number }[] }

/** Affiche un monde. Lit la simulation, n'y touche jamais. */
export class Scene {
  readonly app = new Application()
  /** Position de la caméra, en pixels de la rue */
  camera = 0
  /** Hauteur de la caméra : 0 quand le bas de l'image est au niveau de la rue */
  cameraY = 0
  /** Taille de la vue, en pixels de la ville : plus elle est grande, plus on est loin. */
  largeur = 400
  hauteur = VUE
  /** Haut de la page caché par le menu, en points d'écran : les bulles restent dessous. */
  couvert = 0
  private parent!: HTMLElement
  private normale = 0
  /** Image de la ville, un pixel pour un pixel, agrandie ensuite vers l'écran */
  private image = RenderTexture.create({ width: 400, height: HAUTEUR, scaleMode: 'nearest', dynamic: true })
  private sortie = new Container()
  private agrandi = this.sortie.addChild(new Sprite(this.image))
  private monde!: Monde
  private styleActuel = ''
  /** Transmis au dessin : voir `Vue.visite`. À donner avant de montrer la ville. */
  visite = 0
  private visuels = new Map<Entite, Visuel>()
  /** Tout ce qui éclaire les passants, en coordonnées du monde */
  private lampes: { x: number; y: number; rayon: number; force: number; couleur: Rvb }[] = []
  private vapeurs: { e: Entite; x: number; y: number; bulles: Sprite[] }[] = []
  private racine = new Container()
  private rue = new Container({ sortableChildren: true })
  private horizon = new Container({ sortableChildren: true })
  private cielLointain = new Container({ sortableChildren: true })
  private cielMoyen = new Container({ sortableChildren: true })
  private cVapeur = new Container({ zIndex: 3 })
  private cReflets = new Container({ zIndex: 6 })
  private reflets: { e: Entite; s: Sprite }[] = []
  /** Liens entre un truc et celui qu'il suit */
  private laisses = new Map<Entite, Sprite>()

  /** Bulles de ceux que l'on vient de toucher */
  private bulles = new Map<Entite, Sprite>()

  private bandes: Sprite[] = []
  private etoiles: { s: Sprite; x: number; y: number; ph: number }[] = []
  private astres!: { soleil: Sprite; lueurSoleil: Sprite; lune: Sprite; lueurLune: Sprite }
  private nuages!: TilingSprite[]
  private megas: FondMega[] = []
  private lointain!: Fond
  private moyen!: Fond
  private brumes!: TilingSprite[]
  private voie!: TilingSprite
  private sol!: TilingSprite
  private pluie = new Container()
  private gouttes: { s: Sprite; x: number; y: number; v: number }[] = []
  private eclats: { s: Sprite; t: number }[] = []
  private flash!: Sprite
  private foudre = new Graphics()
  private dernierEclair = 0
  private hasard = new Alea('rendu')

  async demarrer(parent: HTMLElement) {
    await this.app.init({ width: 400, height: HAUTEUR, antialias: false, resolution: 1, autoDensity: false, autoStart: false, preference: 'webgl', background: '#0a0a26' })
    parent.prepend(this.app.canvas)
    this.parent = parent
    this.construire()
    new ResizeObserver(() => this.dimensionner()).observe(parent)
    this.dimensionner()
  }

  /** Vue de départ, selon la forme de l'écran. */
  get vueNormale() {
    const { clientWidth: l, clientHeight: h } = this.parent
    return Math.min(this.vueMax, l < h * 0.8 ? VUE_PORTRAIT : h < 500 ? VUE_BASSE : VUE)
  }

  /** Vue la plus reculée, sans dépasser la longueur de la ville. */
  get vueMax() {
    const { clientWidth: l, clientHeight: h } = this.parent
    const longueur = ((this.monde?.largeur ?? LONGUEUR) - LARGEUR_MAX - 10) * (h / Math.max(1, l))
    return Math.max(VUE_MIN, Math.floor(Math.min(VUE_MAX, longueur)))
  }

  /** Change la hauteur de vue en gardant en place le point (fx, fy) de l'écran, en fractions. */
  zoomer(vue: number, fx = 0.5, fy = 0.5) {
    const { largeur, hauteur } = this
    const y = fy * hauteur - this.versEcranY(0)
    this.hauteur = Math.round(Math.max(VUE_MIN, Math.min(this.vueMax, vue)))
    this.dimensionner()
    this.camera += (largeur - this.largeur) * fx
    this.monter(fy * this.hauteur - y - this.hauteur + HAUTEUR)
  }
  monter(y: number) { this.cameraY = Math.max(0, Math.min(this.hautMax, y)) }

  private dimensionner() {
    const { clientWidth: l, clientHeight: h } = this.parent
    if (!l || !h) return
    if (this.monde) {
      // Le téléphone a pivoté : on reprend la vue de départ, sauf si on avait zoomé.
      const normale = this.vueNormale
      if (normale !== this.normale && this.hauteur === this.normale) this.hauteur = normale
      this.normale = normale
      this.hauteur = Math.min(this.hauteur, this.vueMax)
    }
    this.largeur = Math.max(40, Math.round((this.hauteur * l) / h))
    // Agrandissement entier, puis ajustement doux par le navigateur : tous les pixels gardent la même taille.
    // Au-delà de 2 points par pixel, l'œil ne voit plus la différence mais la batterie, si.
    const k = Math.max(1, Math.min(6, Math.ceil((h * Math.min(2, devicePixelRatio)) / this.hauteur - 0.01)))
    this.image.resize(this.largeur, this.hauteur)
    this.agrandi.scale.set(k)
    this.app.renderer.resize(this.largeur * k, this.hauteur * k)
    for (const b of this.brumes) { b.height = this.hauteur; b.tileScale.y = this.hauteur / HAUTEUR }
    this.flash.height = this.hauteur
    const hBande = Math.ceil((this.hauteur - 50) / BANDES_CIEL)
    this.bandes.forEach((s, i) => { s.y = i * hBande; s.height = i === BANDES_CIEL - 1 ? this.hauteur : hBande })
    for (const t of [...this.megas.flatMap((g) => [g.murs, g.feux, g.balises, ...g.files.map((f) => f.s)]), ...this.nuages, ...this.brumes, this.sol, this.voie, this.lointain.murs, this.lointain.feux, this.moyen.murs, this.moyen.feux]) t.width = this.largeur
    for (const s of [...this.bandes, this.flash]) s.width = this.largeur
  }

  private construire() {
    const r = this.racine
    this.app.stage.addChild(r)
    for (let i = 0; i < BANDES_CIEL; i++) this.bandes.push(r.addChild(new Sprite(Texture.WHITE)))
    const alea = new Alea('etoiles')
    for (let i = 0; i < ETOILES; i++) {
      const s = r.addChild(new Sprite(Texture.WHITE))
      s.setSize(1, 1)
      s.tint = '#cfd6ff'
      this.etoiles.push({ s, x: alea.entier(0, L_ETOILES - 1), y: alea.entier(0, 150), ph: alea.entre(0, 30) })
    }
    const astre = (t: Texture, teinte: string, additif = false) => {
      const s = r.addChild(new Sprite(t))
      s.anchor.set(0.5)
      s.tint = teinte
      if (additif) s.blendMode = 'add'
      return s
    }
    this.astres = {
      lueurSoleil: astre(textureHalo(), '#ffc070', true), soleil: astre(decor.soleil(), '#fff0b8'),
      lueurLune: astre(textureHalo(), '#8fa8ff', true), lune: astre(decor.lune(), '#f1f3ff'),
    }
    const tuile = (texture: Texture, y = 0) => {
      const t = r.addChild(new TilingSprite({ texture, width: this.largeur, height: texture.height }))
      t.y = y
      return t
    }
    const tn = decor.nuages(), tb = decor.brume()
    const vide = Texture.EMPTY
    this.nuages = [tuile(tn, -6)]
    this.foudre = r.addChild(new Graphics())
    MEGA.forEach((_, plan) => {
      this.megas.push({
        murs: tuile(vide), feux: tuile(vide), balises: tuile(vide),
        files: FILES.filter((f) => f.plan === plan).map((f) => ({ s: tuile(trafic(f.v)), y: f.y, v: f.v })),
      })
      // Des nuages passent devant les tours les plus lointaines : c'est ce qui donne l'échelle.
      if (plan === 0) this.nuages.push(tuile(tn, 26))
    })
    r.addChild(this.horizon)
    this.brumes = []
    this.lointain = { murs: tuile(vide), feux: tuile(vide) }
    this.brumes.push(tuile(tb))
    this.voie = tuile(decor.viaduc())
    r.addChild(this.cielLointain)
    this.moyen = { murs: tuile(vide), feux: tuile(vide) }
    this.brumes.push(tuile(tb))
    r.addChild(this.cielMoyen, this.rue)
    this.sol = new TilingSprite({ texture: decor.sol(), width: this.largeur, height: HAUTEUR - SOL })
    this.sol.y = SOL
    this.sol.zIndex = 5
    this.rue.addChild(this.sol, this.cReflets, this.cVapeur)
    this.brumes.push(tuile(tb))
    r.addChild(this.pluie)
    for (let i = 0; i < GOUTTES_MAX; i++) {
      const s = this.pluie.addChild(new Sprite(Texture.WHITE))
      s.setSize(1, i % 3 ? 5 : 8)
      s.tint = '#b4d0ff'
      this.gouttes.push({ s, x: this.hasard.entre(0, 1), y: this.hasard.entre(0, HAUTEUR), v: this.hasard.entre(260, 400) })
    }
    for (let i = 0; i < 120; i++) {
      const s = this.pluie.addChild(new Sprite(Texture.WHITE))
      s.setSize(3, 1)
      s.tint = '#dbe8ff'
      this.eclats.push({ s, t: 0 })
    }
    this.flash = r.addChild(new Sprite(Texture.WHITE))
    this.flash.tint = '#c8d4ff'
    this.flash.blendMode = 'add'
  }

  montrer(monde: Monde) {
    for (const e of [...this.visuels.keys()]) this.retirer(e)
    this.monde = monde
    this.dernierEclair = monde.ambiance.numeroEclair
    this.lampes = monde.entites.filter((e) => e.fixe && e.truc.eclaire).flatMap((e) =>
      e.truc.eclaire!(e.moi).map((l) => ({ x: e.x + l.x, y: e.y - e.taille.h + l.y, rayon: l.rayon, force: l.force, couleur: rvb(l.couleur) })))
    this.dimensionner()
    this.monter(this.cameraY)
    const poser = (f: object, t: object) => {
      const sprites = f as Record<string, TilingSprite>
      for (const [cle, neuve] of Object.entries(t) as [string, Texture][]) {
        const s = sprites[cle]!, vieille = s.texture
        s.texture = neuve
        s.height = neuve.height
        s.width = this.largeur
        if (vieille !== Texture.EMPTY) vieille.destroy(true)
      }
    }
    MEGA.forEach((g, i) => poser(this.megas[i]!, megalopole(monde.graine, String(i), g.reglage)))
    poser(this.lointain, decor.skyline(monde.graine, 'lointain', 215, 45, 125, 0.14, SURPLUS))
    poser(this.moyen, decor.skyline(monde.graine, 'moyen', 232, 35, 110, 0.11, SURPLUS))
  }

  /** Style de dessin, pour les trucs qui en proposent plusieurs. */
  get style() { return this.styleActuel }
  set style(style: string) {
    if (style === this.styleActuel) return
    this.styleActuel = style
    for (const v of this.visuels.values()) v.restyler(style)
  }

  private ajouter(e: Entite): Visuel {
    const v = new Visuel(e, this.style, this.visite)
    const parent = { rue: this.rue, 'ciel-moyen': this.cielMoyen, 'ciel-lointain': this.cielLointain, horizon: this.horizon }[e.plan]
    parent.addChild(v.fond, v.devant)
    this.visuels.set(e, v)
    for (const p of v.vapeurs) {
      const bulles = Array.from({ length: 7 }, () => this.cVapeur.addChild(new Sprite(Texture.WHITE)))
      this.vapeurs.push({ e, x: p.x, y: p.y, bulles })
    }
    if (e.truc.categorie === 'batiment' && e.y === SOL) this.refleter(e)
    if (e.truc.laisse) {
      const s = this.rue.addChild(new Sprite(Texture.WHITE))
      this.laisses.set(e, s)
    }
    return v
  }

  /** Reflets sur le sol mouillé : les lumières du bâtiment, étirées vers le bas. */
  private refleter(e: Entite) {
    const l = Math.floor(e.taille.l / 9)
    for (let i = 0; i < l; i++) {
      const alea = new Alea(e.id, i)
      if (!alea.chance(0.62)) continue
      const s = this.cReflets.addChild(new Sprite(Texture.WHITE))
      s.setSize(alea.entier(2, 6), alea.entier(9, 34))
      s.tint = alea.choisir(['#ffb060', '#ff5ce1', '#4de8ff', '#ffd98a', '#9d7bff', '#ff6a6a'])
      s.blendMode = 'add'
      s.label = String(i * 9 + 2)
      this.reflets.push({ e, s })
    }
  }

  private retirer(e: Entite) {
    this.visuels.get(e)?.liberer()
    this.visuels.delete(e)
    this.laisses.get(e)?.destroy()
    this.laisses.delete(e)
    this.bulles.get(e)?.destroy()
    this.bulles.delete(e)
    this.vapeurs = this.vapeurs.filter((v) => { if (v.e === e) v.bulles.forEach((b) => b.destroy()); return v.e !== e })
    this.reflets = this.reflets.filter((v) => { if (v.e === e) v.s.destroy(); return v.e !== e })
  }

  /** Teinte d'un passant : celle de la rue, réchauffée par les lampes proches. */
  private eclairer(e: Entite, teinte: Rvb, lumieres: number): number {
    let somme = 0
    const c: Rvb = [0, 0, 0]
    for (const l of this.lampes) {
      if (Math.abs(e.y - l.y) > 40) continue
      const d = this.monde.reseau.ecart(l.x, e.x) / l.rayon
      if (Math.abs(d) >= 1) continue
      const f = l.force * (1 - d * d)
      somme += f
      l.couleur.forEach((v, i) => { c[i]! += v * f })
    }
    if (!somme) return versNombre(teinte)
    return versNombre(melangerRvb(teinte, c.map((v, i) => Math.max(teinte[i]!, v / somme)) as Rvb, Math.min(0.85, somme * 0.8) * lumieres))
  }

  /** Position à l'écran d'un x du monde, en tenant compte de la boucle. */
  versEcran(x: number, plan: PlanVille = 'rue'): number {
    // L'horizon est si loin qu'il ne défile pas : la ville entière y tient dans la largeur de l'écran.
    if (plan === 'horizon') return (x / this.monde.largeur) * this.largeur
    const L = this.monde.largeur, s = this.monde.reseau.boucler(x - this.camera * PARALLAXE[plan].x)
    return s > L - LARGEUR_MAX ? s - L : s
  }

  versEcranY(y: number, plan: PlanVille = 'rue'): number {
    // Le ciel s'étire avec la vue : l'horizon remonte moins vite que la rue ne descend.
    return y + Math.round((this.hauteur - HAUTEUR) * (plan === 'horizon' ? 0.45 : 1)) + Math.round(this.cameraY * PARALLAXE[plan].y)
  }
  /** Jusqu'où lever la caméra : assez pour voir le haut des galeries, même sur un écran bas. */
  get hautMax() { return Math.max(0, Math.max(this.vueNormale, VUE) - this.hauteur) }

  dessiner(dt: number) {
    this.rue.y = this.versEcranY(0)
    this.cielMoyen.y = this.versEcranY(0, 'ciel-moyen')
    this.cielLointain.y = this.versEcranY(0, 'ciel-lointain')
    this.horizon.y = this.versEcranY(0, 'horizon')
    const m = this.monde, a = m.ambiance, { lumiere: lu, temps: te } = a, t = m.temps, L = this.largeur
    const gris = te.nuages * 0.55, sombre = 1 - te.assombrit * (0.55 - 0.4 * lu.lumieres) // la nuit est déjà sombre
    const voile = (c: Rvb): Rvb => {
      const g = (c[0] * 0.3 + c[1] * 0.55 + c[2] * 0.15)
      return melangerRvb(c, [g * 0.92, g * 0.96, g * 1.08], gris).map((v) => v * sombre) as Rvb
    }
    const eclair = a.eclair ** 2
    const cielBas = voile(lu.ciel[BANDES_CIEL - 4]!)
    this.bandes.forEach((s, i) => { s.tint = versNombre(melangerRvb(voile(lu.ciel[i]!), BLANC, eclair * 0.25)) })
    // Astres et étoiles : le ciel s'étire avec la vue
    const etire = (this.hauteur - 50) / SOL
    const degage = 1 - te.nuages * 0.95
    for (const e of this.etoiles) {
      e.s.position.set((((e.x - this.camera * 0.02) % L_ETOILES) + L_ETOILES) % L_ETOILES | 0, Math.round(e.y * etire))
      e.s.alpha = Math.sin(t * 1.5 + e.ph) > -0.6 ? lu.etoiles * degage : 0
    }
    const placer = (s: Sprite, halo: Sprite, [x, y, o]: [number, number, number], r: number, f: number) => {
      for (const q of [s, halo]) q.position.set(Math.round(x * L), Math.round(y * etire))
      s.alpha = o * Math.max(0, degage)
      halo.alpha = o * f * (0.3 + 0.7 * degage)
      halo.scale.set(r)
    }
    // Près de l'horizon, le soleil rougit.
    const bas = Math.max(0, Math.min(1, (lu.soleil[1] - 60) / 110))
    this.astres.soleil.tint = versNombre(melangerRvb([255, 240, 184], [255, 150, 96], bas))
    this.astres.lueurSoleil.tint = versNombre(melangerRvb([255, 200, 120], [255, 110, 80], bas))
    placer(this.astres.soleil, this.astres.lueurSoleil, lu.soleil, 2.6, 0.55)
    placer(this.astres.lune, this.astres.lueurLune, lu.lune, 1.6, 0.35)
    this.nuages.forEach((n, i) => {
      n.y = i ? Math.round(26 + (this.hauteur - HAUTEUR) * 0.3) : -6
      n.tint = versNombre(melangerRvb(voile(melangerRvb(lu.nuages, cielBas, te.nuages * 0.45)), BLANC, eclair * 0.6))
      n.alpha = Math.min(1, te.nuages * (i ? 0.75 : 1))
      n.tilePosition.x = Math.round(-this.camera * (0.05 + i * 0.05) - t * (3 + te.vent * 16) * (1 + i * 0.6) + i * 200)
    })
    // La mégalopole : noyée dans l'air du ciel, d'autant plus qu'elle est loin
    const horizon = voile(lu.ciel[BANDES_CIEL - 5]!)
    MEGA.forEach((r, i) => {
      const g = this.megas[i]!, x = -this.camera * r.x, y = this.hauteur - HAUTEUR + Math.round(this.cameraY * r.y)
      g.murs.tint = versNombre(melangerRvb(melangerRvb(voile(lu.lointain), horizon, r.air), BLANC, eclair * 0.2))
      const allume = lu.lumieres * r.feux * (1 - te.brume * 0.6)
      g.feux.alpha = allume
      g.balises.alpha = Math.sin(t * 2.2 + i * 2) > 0.2 ? 0.25 + allume : 0.08
      for (const s of [g.murs, g.feux, g.balises]) { s.tilePosition.x = Math.round(x); s.y = y - SURPLUS_MEGA }
      for (const f of g.files) {
        f.s.tilePosition.x = Math.round(x + t * f.v)
        f.s.y = y + f.y
        f.s.alpha = 0.12 + allume * 0.9
      }
    })
    // Rangées d'immeubles du fond
    const fond = (f: Fond, c: Rvb, par: { x: number; y: number }) => {
      f.murs.tint = versNombre(melangerRvb(voile(c), BLANC, eclair * 0.12))
      f.feux.alpha = lu.lumieres * 0.85
      f.murs.tilePosition.x = f.feux.tilePosition.x = Math.round(-this.camera * par.x)
      f.murs.y = f.feux.y = this.hauteur - HAUTEUR - SURPLUS + Math.round(this.cameraY * par.y)
    }
    fond(this.lointain, lu.lointain, FOND.lointain)
    fond(this.moyen, lu.moyen, FOND.moyen)
    const cBrume = versNombre(melangerRvb(cielBas, voile(melangerRvb(lu.ambiante, BLANC, 0.25)), 0.55))
    this.brumes.forEach((b, i) => {
      b.tint = cBrume
      b.alpha = te.brume * [0.95, 0.85, 0.55][i]!
      b.tilePosition.x = Math.round(-this.camera * [0.25, 0.5, 1.1][i]! - t * (3 + i * 4 + te.vent * 20) + i * 170)
    })

    // La rue
    const teinte = melangerRvb(voile(lu.ambiante), BLANC, eclair * 0.55)
    const ecl: Eclairage = { teinte: versNombre(teinte), lumieres: Math.min(1, lu.lumieres + te.assombrit * 0.6), t }
    this.sol.tint = versNombre(teinte.map((v) => v * (1 - a.mouille * 0.3)) as Rvb)
    this.sol.tilePosition.x = -Math.round(this.camera)
    const la = new Set(m.entites)
    for (const e of this.visuels.keys()) if (!la.has(e)) this.retirer(e)
    // Plus c'est loin, plus la teinte se fond dans l'air.
    const airs = Object.fromEntries((['rue', 'ciel-moyen', 'ciel-lointain', 'horizon'] as const).map((p, i) => [p, { ...ecl, teinte: versNombre(melangerRvb(teinte, voile(lu.moyen), i * 0.15)) }])) as Record<PlanVille, Eclairage>
    this.voie.tint = airs['ciel-lointain'].teinte
    this.voie.y = this.versEcranY(VOIE, 'ciel-lointain')
    this.voie.tilePosition.x = Math.round(-this.camera * PARALLAXE['ciel-lointain'].x)
    for (const e of m.entites) {
      const v = this.visuels.get(e) ?? this.ajouter(e)
      if (!v.placer(this.versEcran(e.x, e.plan), this, this.versEcranY(0, e.plan), t)) continue
      const lum = e.fixe || e.plan !== 'rue' || ecl.lumieres < 0.02 ? airs[e.plan] : { ...ecl, teinte: this.eclairer(e, teinte, ecl.lumieres) }
      v.eclairer(lum)
    }
    for (const [e, s] of this.laisses) this.tendre(e, s, ecl.teinte)
    for (const e of m.entites) if (e.parole || this.bulles.has(e)) this.faireParler(e)
    for (const v of this.vapeurs) {
      const ox = Math.round(this.versEcran(v.e.x) + v.x), oy = v.e.y - v.e.taille.h + v.y
      v.bulles.forEach((b, i) => {
        const p = (t * 0.45 + i / 7) % 1
        b.visible = ox > -20 && ox < L + 20
        b.setSize(2 + Math.floor(p * 3))
        b.alpha = (1 - p) * 0.42
        b.position.set(Math.round(ox + Math.sin(p * 6 + i) * 4 + p * te.vent * 18), Math.round(oy - p * 30))
      })
    }
    this.cReflets.visible = a.mouille > 0.02
    if (this.cReflets.visible) for (const { e, s } of this.reflets) {
      const dx = Number(s.label), tremble = Math.sin(t * 2.4 + dx + e.id)
      s.position.set(Math.round(this.versEcran(e.x) + dx + tremble * 0.8), e.y + 2)
      s.alpha = a.mouille * ecl.lumieres * (0.17 + 0.05 * tremble)
    }

    this.majPluie(dt, te.pluie, te.vent)
    this.majFoudre(a.numeroEclair, a.eclair)
    this.app.renderer.render({ container: this.app.stage, target: this.image })
    this.app.renderer.render(this.sortie)
  }

  /** Bulle au-dessus de la tête. Elle ne dépend ni de l'heure ni du côté où il se tourne : on doit pouvoir la lire. */
  private faireParler(e: Entite) {
    let s = this.bulles.get(e)
    if (!e.parole) { s?.destroy(); this.bulles.delete(e); return }
    if (!s) {
      s = this.rue.addChild(new Sprite())
      this.bulles.set(e, s)
    }
    // Le dernier qui parle passe devant.
    s.zIndex = 101 + Math.round((this.monde.temps + e.parole.reste) * 10) / 10
    s.texture = textureBulle(e.parole.texte)
    s.visible = this.visuels.get(e)!.fond.visible
    const milieu = this.versEcran(e.x) + (e.fixe ? e.taille.l / 2 : 0)
    // Près d'un bord, ou sous le menu, elle se décale pour rester lisible.
    const bord = Math.ceil((this.couvert * this.hauteur) / Math.max(1, this.parent.clientHeight)) - this.rue.y + 1
    const y = Math.round(e.y) - e.taille.h - s.texture.height - 3
    const x = Math.max(1, Math.min(this.largeur - s.texture.width - 1, milieu - s.texture.width / 2))
    s.position.set(Math.round(x), e.y > bord ? Math.max(bord, y) : y)
  }

  /** Qui réagit au toucher, au point (fx, fy) de l'écran, en fractions ? `marge` : tolérance autour de lui, en fraction de la hauteur. */
  viser(fx: number, fy: number, marge: number): Entite | null {
    const x = fx * this.largeur, y = fy * this.hauteur - this.versEcranY(0)
    let choix: Entite | null = null, min = Math.max(2, marge * this.hauteur)
    for (const e of this.monde.entites) {
      if (!e.truc.auToucher || e.plan !== 'rue' || e.cache || e.opacite < 0.5) continue
      const { l, h } = e.taille, gauche = this.versEcran(e.x) - (e.fixe ? 0 : l / 2)
      const d = Math.hypot(Math.max(gauche - x, 0, x - gauche - l), Math.max(e.y - h - y, 0, y - e.y))
      if (d <= min) { min = d; choix = e }
    }
    return choix
  }

  /** La laisse va du collier à la main du maître. */
  private tendre(e: Entite, s: Sprite, teinte: number) {
    const { meneur: c } = e, lien = e.truc.laisse!
    s.visible = !!c && this.visuels.get(e)!.fond.visible && !e.cache && !c.cache && c.opacite > 0.5
    if (!c || !s.visible) return
    const x = Math.round(this.versEcran(e.x) + e.dir * (lien.x - e.taille.l / 2)), y = Math.round(e.y - e.taille.h + lien.y)
    const dx = this.monde.reseau.ecart(e.x, c.x) + this.versEcran(e.x) + c.dir * 3 - x, dy = c.y - 9 - y, long = Math.hypot(dx, dy)
    if (long > 45) { s.visible = false; return }
    s.position.set(x, y)
    s.setSize(long, 1)
    s.rotation = Math.atan2(dy, dx)
    s.tint = versNombre(rvb(lien.couleur).map((v, i) => (v * ((teinte >> (16 - 8 * i)) & 255)) / 255) as Rvb)
    s.zIndex = Math.min(e.z, c.z) + 0.1
  }

  private majPluie(dt: number, pluie: number, vent: number) {
    this.pluie.visible = pluie > 0.01
    if (!this.pluie.visible) return
    const H = this.hauteur, n = pluie * GOUTTES * ((this.largeur * H) / (533 * HAUTEUR))
    this.gouttes.forEach((g, i) => {
      g.s.visible = i < n
      if (!g.s.visible) return
      g.y += g.v * dt
      g.x -= (vent * 130 * dt) / this.largeur
      if (g.x < 0) g.x += 1
      if (g.y > H) {
        g.y = -8
        g.x = this.hasard.suivant()
        const libre = this.eclats.find((e) => e.t <= 0)
        if (libre) { libre.t = 0.16; libre.s.position.set(this.hasard.entier(0, this.largeur), Math.round(this.versEcranY(SOL + this.hasard.entier(2, 46)))) }
      }
      g.s.position.set(Math.round(g.x * this.largeur), Math.round(g.y))
      g.s.rotation = vent * 0.33
      g.s.alpha = 0.5
    })
    for (const e of this.eclats) { e.t -= dt; e.s.alpha = e.t > 0 ? 0.6 : 0 }
  }

  private majFoudre(numero: number, eclair: number) {
    if (numero !== this.dernierEclair) {
      this.dernierEclair = numero
      const g = this.foudre.clear(), alea = this.hasard
      const branche = (x: number, y: number, fin: number, epais: number) => {
        while (y < fin) {
          const nx = x + alea.entier(-7, 7), ny = y + alea.entier(4, 10), n = Math.max(Math.abs(nx - x), ny - y)
          for (let i = 0; i <= n; i++) g.rect(Math.round(x + ((nx - x) * i) / n), Math.round(y + ((ny - y) * i) / n), epais, 1)
          if (epais > 1 && alea.chance(0.18)) branche(nx, ny, ny + alea.entier(20, 50), 1)
          x = nx
          y = ny
        }
      }
      branche(alea.entier(20, this.largeur - 20), 14, this.hauteur * 0.66, 2)
      g.fill('#f4f0ff')
    }
    this.foudre.alpha = eclair > 0.35 ? eclair : 0
    this.flash.alpha = eclair ** 2 * 0.22
  }
}
