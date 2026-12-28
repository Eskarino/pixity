import { positionOffre } from '@/moteur/comportement'
import type { Entite } from '@/moteur/entite'
import type { Monde } from '@/moteur/monde'
import type { TypeChemin } from '@/moteur/types'
import type { Scene } from './scene'

const COULEURS: Record<TypeChemin, string> = { trottoir: '#5cff9d', escalier: '#ffcf4a', balcon: '#4de8ff', toit: '#ff5ce1', auvent: '#b79cff', facade: '#ff8a4a', ascenseur: '#7affff', saut: '#ffffff55', interieur: '#ffcf6e', couloir: '#8a88b2' }

export interface OptionsDebug { etats: boolean; chemins: boolean; offres: boolean }

/** Calque net, par-dessus les pixels : états, chemins et offres. */
export class Debug {
  readonly canvas = document.createElement('canvas')
  options: OptionsDebug = { etats: false, chemins: false, offres: false }
  private vide = true

  constructor(private scene: Scene, private parent: HTMLElement) {
    this.canvas.className = 'debug'
    parent.append(this.canvas)
  }

  dessiner(m: Monde) {
    const { etats, chemins, offres } = this.options
    if (!etats && !chemins && !offres) {
      if (!this.vide) this.canvas.width = 0
      this.vide = true
      return
    }
    this.vide = false
    const dpr = devicePixelRatio, l = this.parent.clientWidth, h = this.parent.clientHeight
    this.canvas.width = l * dpr
    this.canvas.height = h * dpr
    const g = this.canvas.getContext('2d')!, k = h / this.scene.hauteur, kx = l / this.scene.largeur
    g.scale(dpr, dpr)
    if (chemins) this.chemins(g, m, kx, k)
    if (offres) this.offres(g, m, kx, k)
    if (etats) this.etats(g, m, kx, k)
  }

  private chemins(g: CanvasRenderingContext2D, m: Monde, kx: number, k: number) {
    g.lineWidth = 2
    for (const a of m.reseau.aretes) {
      const n = m.reseau.noeuds[a.a]!, x = this.scene.versEcran(n.x)
      g.strokeStyle = COULEURS[a.type]
      g.beginPath()
      const y = this.scene.versEcranY(n.y)
      g.moveTo(x * kx, y * k)
      if (a.type === 'saut') g.quadraticCurveTo((x + a.dx / 2) * kx, (y + a.dy / 2 - 2 * (4 + a.long * 0.25)) * k, (x + a.dx) * kx, (y + a.dy) * k)
      else g.lineTo((x + a.dx) * kx, (y + a.dy) * k)
      g.stroke()
    }
  }

  private offres(g: CanvasRenderingContext2D, m: Monde, kx: number, k: number) {
    g.font = '10px ui-monospace, monospace'
    for (const o of m.offres) {
      const p = positionOffre(o), x = this.scene.versEcran(p.x, o.proprio.plan) * kx, y = this.scene.versEcranY(p.y, o.proprio.plan) * k
      g.fillStyle = o.occupants.size >= (o.def.places ?? 1) ? '#ff4d6d' : o.occupants.size ? '#ffcf4a' : '#5cff9d'
      g.fillRect(x - 3, y - 3, 6, 6)
      if (o.proprio.fixe) {
        g.save()
        g.translate(x + 3, y - 6)
        g.rotate(-0.8)
        g.fillText(o.def.service, 0, 0)
        g.restore()
      }
    }
  }

  private etats(g: CanvasRenderingContext2D, m: Monde, kx: number, k: number) {
    g.font = '11px ui-monospace, monospace'
    g.textAlign = 'center'
    const pris: { x: number; y: number; l: number }[] = []
    for (const e of m.entites) {
      if (!e.truc.comportement) continue
      const x = this.scene.versEcran(e.x, e.plan) * kx
      if (x < -60 || x > this.parent.clientWidth + 60) continue
      if (e.cible && !e.utilise && e.plan === 'rue') {
        const p = positionOffre(e.cible)
        g.strokeStyle = '#ffffff66'
        g.setLineDash([3, 4])
        g.beginPath()
        g.moveTo(x, this.scene.versEcranY(e.y - e.taille.h / 2) * k)
        g.lineTo(x + m.reseau.ecart(e.x, p.x) * kx, this.scene.versEcranY(p.y) * k)
        g.stroke()
        g.setLineDash([])
      }
      const texte = libelle(e), l = g.measureText(texte).width + 8
      let y = this.scene.versEcranY(e.y - e.taille.h, e.plan) * k - 8
      if (y < -20 || y > this.parent.clientHeight + 60) continue
      // Les étiquettes s'empilent au lieu de se recouvrir.
      while (pris.some((q) => Math.abs(q.x - x) < (q.l + l) / 2 && Math.abs(q.y - y) < 15)) y -= 15
      pris.push({ x, y, l })
      g.fillStyle = '#0b0b24d9'
      g.fillRect(x - l / 2, y - 11, l, 15)
      g.fillStyle = e.attente > 0 ? '#ff8a8a' : e.utilise ? '#5cff9d' : e.cible ? '#ffcf4a' : '#e8e6ff'
      g.fillText(texte, x, y)
    }
  }
}

/** Ex. « passant 12 · manger → repas (ramen) » */
export function libelle(e: Entite): string {
  const bouts = [`${e.truc.id} ${e.id} · ${e.etat}`]
  if (e.attente > 0) bouts.push('(rien trouvé)')
  else if (e.cible) bouts.push(`${e.utilise ? '✓' : '→'} ${e.cible.def.service} (${e.cible.proprio.truc.id})`)
  if (e.marques.size) bouts.push(`[${[...e.marques].join(', ')}]`)
  return bouts.join(' ')
}
