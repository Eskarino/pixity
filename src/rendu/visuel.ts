import { Container, Sprite, Texture } from 'pixi.js'
import type { Entite } from '@/moteur/entite'
import { hacher } from '@/moteur/hasard'
import type { ApparencePng, DefTruc, Style } from '@/moteur/types'
import { Pinceau, type Dessin, type Gerbe, type Halo, type Plan, type Vie } from './pinceau'
import { HALO_R, texture, textureHalo } from './textures'

/** Lumière du moment appliquée aux dessins. */
export interface Eclairage { teinte: number; lumieres: number; t: number }

const planches = new Map<string, HTMLImageElement>()
export async function chargerPlanches(trucs: DefTruc[]) {
  const urls = trucs.flatMap((t) => ('png' in t.apparence ? [t.apparence.png, t.apparence.pngLumineux] : [])).filter((u): u is string => !!u)
  await Promise.all(urls.map(async (u) => {
    const img = new Image()
    img.src = u
    await img.decode()
    planches.set(u, img)
  }))
}

/** Tous les styles proposés par ces trucs, sans doublon. */
export const stylesDe = (trucs: DefTruc[]): Style[] =>
  [...new Map(trucs.flatMap((t) => ('styles' in t.apparence && t.apparence.styles) || []).reverse().map((s) => [s.id, s])).values()].reverse()

export function dessiner(e: Entite, pose = e.pose, image = 0, style = '', visite = 0): Dessin {
  const { l, h } = e.taille, a = e.truc.apparence
  const p = new Pinceau(l, h)
  if ('png' in a) dessinerPng(p, a, pose, image, l, h)
  else a.dessiner(p, e.moi, { pose, image, marques: e.marques, sens: a.asymetrique ? e.dir : 1, style: a.styles?.find((s) => s.id === style)?.id ?? a.styles?.[0]?.id ?? '', visite })
  return p.finir()
}
function dessinerPng(p: Pinceau, a: ApparencePng, pose: string, image: number, l: number, h: number) {
  const ligne = a.poses?.[pose]?.ligne ?? Math.max(0, Object.keys(a.poses ?? {}).indexOf(pose))
  p.image(planches.get(a.png)!, image * l, ligne * h, l, h)
  if (a.pngLumineux) p.image(planches.get(a.pngLumineux)!, image * l, ligne * h, l, h, 0, 0, true)
}

interface PieceVue { fond: Sprite; lumiere: Sprite | null; halos: Sprite[]; vues: { c: Texture; l: Texture | null }[]; forces: number[]; ips: number; vie: Vie; phase: number }

/** Étincelles par gerbe */
const ETINCELLES = 30

/** Une fusée : tout se calcule depuis l'heure, rien n'est retenu d'une image à l'autre. */
class GerbeVue {
  private grains: Sprite[]
  private eclat: Sprite
  private debut: number | null = null
  private tir = -1

  constructor(parent: Container, private g: Gerbe, private graine: number) {
    const ajouter = (t: Texture) => { const s = parent.addChild(new Sprite(t)); s.blendMode = 'add'; return s }
    this.eclat = ajouter(textureHalo())
    this.eclat.anchor.set(0.5)
    this.eclat.position.set(g.x, g.y)
    this.grains = Array.from({ length: ETINCELLES }, () => ajouter(Texture.WHITE))
  }

  maj(t: number) {
    const { g, graine, grains, eclat } = this
    // Les fusées ne partent pas toutes en même temps.
    const age = t - (this.debut ??= t) - (hacher(graine, 'depart') / 2 ** 32) * g.periode
    const tir = Math.floor(age / g.periode), s = age - tir * g.periode, MONTEE = 0.9
    if (tir !== this.tir) {
      this.tir = tir
      const c = g.couleurs[hacher(graine, tir) % g.couleurs.length]!
      grains.forEach((p, i) => { p.tint = i % 5 ? c : '#ffffff'; p.setSize(i % 3 ? 1 : 2) })
      eclat.tint = c
    }
    const f = (s - MONTEE) / (g.periode - MONTEE), monte = f < 0
    eclat.alpha = tir < 0 || monte ? 0 : Math.max(0, 0.7 - f * 2.2)
    eclat.scale.set((g.r * 1.3) / HALO_R)
    grains.forEach((p, i) => {
      if (tir < 0 || (monte && i > 3)) { p.alpha = 0; return }
      if (monte) {
        // Une traînée qui ralentit en montant
        const k = Math.max(0, s / MONTEE - i * 0.05)
        p.position.set(Math.round(g.x), Math.round(g.y + g.r * 2 * (1 - k) ** 2))
        p.alpha = 0.8 - i * 0.2
        return
      }
      const h = hacher(graine, tir, i), a = ((i + (h % 100) / 130) / ETINCELLES) * Math.PI * 2
      const loin = g.r * (i % 2 ? 1 : 0.6) * (0.85 + ((h >>> 8) % 30) / 100) * (1 - Math.exp(-f * 6))
      p.position.set(Math.round(g.x + Math.cos(a) * loin), Math.round(g.y + Math.sin(a) * loin + f * f * g.r * 0.7))
      // Elles scintillent avant de s'éteindre.
      p.alpha = f > 0.45 && (Math.floor(t * 12) + i) % 3 === 0 ? 0 : Math.max(0, 1 - f * 1.15)
    })
  }
}

/** Un plan de dessin : couleurs teintées par l'ambiance, puis lumières par-dessus. */
class PlanVue extends Container {
  private couleurs: Sprite
  private lumiere: Sprite | null = null
  private halos: { s: Sprite; force: number }[] = []
  private pieces: PieceVue[] = []
  private textures: Texture[] = []
  private gerbes: GerbeVue[]

  constructor(plan: Plan, graine: number) {
    super()
    const tex = (c: HTMLCanvasElement) => { const t = texture(c); this.textures.push(t); return t }
    this.couleurs = this.addChild(new Sprite(tex(plan.couleurs)))
    this.couleurs.position.set(plan.x, plan.y)
    if (plan.lumiere) {
      this.lumiere = this.addChild(new Sprite(tex(plan.lumiere)))
      this.lumiere.position.set(plan.x, plan.y)
    }
    plan.pieces.forEach((p, i) => {
      const vues = p.vues.map((v) => ({ c: tex(v.couleurs), l: v.lumiere && tex(v.lumiere) }))
      const fond = this.addChild(new Sprite(vues[0]!.c))
      const lumiere = vues.some((v) => v.l) ? this.addChild(new Sprite(vues.find((v) => v.l)!.l!)) : null
      fond.position.set(p.x, p.y)
      lumiere?.position.set(p.x, p.y)
      const halos = p.halos.map((h) => this.halo(h, p.x, p.y))
      this.pieces.push({ fond, lumiere, halos, vues, forces: p.halos.map((h) => h.force), ips: p.ips, vie: p.vie, phase: hacher(graine, i) / 2 ** 32 })
    })
    for (const h of plan.halos) this.halos.push({ s: this.halo(h, 0, 0), force: h.force })
    this.gerbes = plan.gerbes.map((g, i) => new GerbeVue(this, g, hacher(graine, 'gerbe', i)))
  }

  private halo(h: Halo, ox: number, oy: number): Sprite {
    const s = this.addChild(new Sprite(textureHalo()))
    s.anchor.set(0.5)
    s.position.set(ox + h.x, oy + h.y)
    s.scale.set(h.r / HALO_R)
    s.tint = h.couleur
    s.blendMode = 'add'
    return s
  }

  maj({ teinte, lumieres, t }: Eclairage) {
    this.couleurs.tint = teinte
    if (this.lumiere) this.lumiere.alpha = lumieres
    for (const h of this.halos) h.s.alpha = h.force * lumieres
    for (const g of this.gerbes) g.maj(t)
    for (const p of this.pieces) {
      const i = Math.floor(t * p.ips + p.phase * 50) % p.vues.length, v = p.vues[i]!
      const a = lumieres * allume(p.vie, p.phase, t, lumieres)
      if (p.fond.texture !== v.c) p.fond.texture = v.c
      p.fond.tint = teinte
      if (p.lumiere) {
        p.lumiere.visible = !!v.l
        if (v.l && p.lumiere.texture !== v.l) p.lumiere.texture = v.l
        p.lumiere.alpha = a
      }
      p.halos.forEach((h, k) => { h.alpha = p.forces[k]! * a })
    }
  }

  liberer() {
    for (const t of this.textures) t.destroy(true)
    this.destroy({ children: true })
  }
}

function allume(vie: Vie, phase: number, t: number, lumieres: number): number {
  if (vie === 'neon') return Math.sin(t * 31 + phase * 90) * Math.sin(t * 1.7 + phase * 40) > 0.97 ? 0.5 : 1
  if (vie === 'casse') return Math.sin(t * 23 + phase * 99) * Math.sin(t * 3.1 + phase * 99) > 0.4 ? 0.12 : 1
  if (vie === 'fenetre') {
    // Chaque fenêtre change d'avis toutes les une à deux minutes.
    const tour = Math.floor(t / (60 + phase * 60) + phase * 10)
    return hacher(tour, phase) / 2 ** 32 < 0.15 + 0.45 * lumieres ? 1 : 0
  }
  return 1
}

/** Secondes hors de l'écran avant d'oublier les images d'un truc qui bouge. */
const OUBLI = 10

/** L'image d'une entité : une version par pose, image et marques, gardée tant qu'on la voit. */
export class Visuel {
  readonly fond = new Container()
  readonly devant = new Container()
  readonly vapeurs: { x: number; y: number }[]
  private vues = new Map<string, { fond: PlanVue; devant: PlanVue | null }>()
  private active = ''
  /** Dernière fois à l'écran */
  private vu: number | null = null

  constructor(readonly e: Entite, private style = '', private visite = 0) {
    this.vapeurs = this.afficher()
  }

  private afficher(): Dessin['vapeurs'] {
    const { e } = this, a = e.truc.apparence, pose = a.poses?.[e.pose] ?? {}
    const image = Math.floor(e.tPose * (pose.ips ?? 6)) % (pose.images ?? 1)
    const cle = `${e.pose}|${image}|${[...e.marques].sort().join()}|${'asymetrique' in a && a.asymetrique ? e.dir : ''}`
    if (cle === this.active) return []
    const avant = this.vues.get(this.active)
    if (avant) { avant.fond.visible = false; if (avant.devant) avant.devant.visible = false }
    let v = this.vues.get(cle), vapeurs: Dessin['vapeurs'] = []
    if (!v) {
      const d = dessiner(e, e.pose, image, this.style, this.visite)
      vapeurs = d.vapeurs
      v = { fond: this.fond.addChild(new PlanVue(d.fond, e.id)), devant: d.devant && this.devant.addChild(new PlanVue(d.devant, e.id + 5000)) }
      this.vues.set(cle, v)
    }
    v.fond.visible = true
    if (v.devant) v.devant.visible = true
    this.active = cle
    return vapeurs
  }

  /** Change de style : les images de l'ancien quittent la mémoire, les nouvelles se dessinent au besoin. */
  restyler(style: string) {
    this.style = style
    const a = this.e.truc.apparence
    if (!('styles' in a) || !a.styles) return
    this.oublier()
  }

  private oublier() {
    for (const v of this.vues.values()) { v.fond.liberer(); v.devant?.liberer() }
    this.vues.clear()
    this.active = ''
  }

  /** Place le visuel à l'écran. x = position de l'entité à l'écran. Rend faux s'il est hors de vue : inutile alors de l'éclairer. */
  placer(x: number, ecran: { largeur: number; hauteur: number }, decalageY: number, t: number): boolean {
    const { e } = this, { l, h } = e.taille
    const gauche = Math.round(x - (e.fixe ? 0 : l / 2))
    const visible = e.opacite > 0 && gauche < ecran.largeur + 50 && gauche + l > -50 && e.y + decalageY > -50 && e.y - h + decalageY < ecran.hauteur + 50
    this.fond.visible = this.devant.visible = visible
    if (!visible) {
      // Sans cela, chaque passant garde toutes ses images pour toujours. Elles se redessinent s'il revient.
      if (!e.fixe && this.vues.size && t - (this.vu ??= t) > OUBLI) this.oublier()
      return false
    }
    this.vu = t
    this.afficher()
    const retourne = e.dir < 0 && !e.fixe && e.truc.apparence.miroir !== false
    for (const c of [this.fond, this.devant]) {
      c.position.set(retourne ? gauche + l : gauche, Math.round(e.y) - h)
      c.scale.x = retourne ? -1 : 1
      c.alpha = e.opacite
    }
    this.fond.zIndex = e.z
    this.devant.zIndex = e.z + 2
    return true
  }

  eclairer(ecl: Eclairage) {
    const v = this.vues.get(this.active)!
    v.fond.maj(ecl)
    v.devant?.maj(ecl)
  }

  liberer() {
    this.oublier()
    this.fond.destroy()
    this.devant.destroy()
  }
}
