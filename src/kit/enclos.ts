import type { Alea } from '@/moteur/hasard'
import type { Chemin, Lampe, Offre, Place } from '@/moteur/types'
import type { Pinceau } from '@/rendu/pinceau'
import { cheminsImmeuble, dessinerImmeuble, offresImmeuble, planImmeuble, type PlanImmeuble } from './immeuble'

/**
 * Un lieu sans immeuble : jardin, temple... À l'air libre, il a la parcelle entière et le ciel au-dessus.
 * Sous une galerie, il se niche dans une alcôve, à côté de l'escalier qui monte.
 */
export interface Enclos {
  l: number
  h: number
  /** Immeuble qui porte la galerie. Absent à l'air libre. */
  plan: PlanImmeuble | null
  /** Espace à dessiner : bord gauche, largeur, et hauteur disponible au-dessus du sol. */
  lieu: { x: number; l: number; h: number }
}

/** `hauteur` : ce que le lieu occupe à l'air libre. */
export function planEnclos(alea: Alea, place: Place, hauteur: number): Enclos {
  if (!place.socle) return { l: place.largeur, h: hauteur, plan: null, lieu: { x: 0, l: place.largeur, h: hauteur } }
  const plan = planImmeuble(alea, place), { x, l } = plan.boutique
  return { l: plan.l, h: plan.h, plan, lieu: { x, l, h: 44 } }
}
export const cheminsEnclos = ({ plan }: Enclos): Chemin[] => (plan ? cheminsImmeuble(plan) : [])
export const offresEnclos = ({ plan }: Enclos): Offre[] => (plan ? offresImmeuble(plan) : [])
export const eclaireEnclos = ({ h, lieu: { x, l } }: Enclos, couleur: string): Lampe[] => [{ x: x + l / 2, y: h, rayon: l * 0.6, couleur, force: 0.6 }]

/** Le fond : rien à l'air libre, un mur en retrait sous une galerie. */
export function dessinerEnclos(p: Pinceau, { h, plan, lieu }: Enclos, fond: string, lueur: string) {
  if (!plan) return
  dessinerImmeuble(p, plan)
  const { x, l } = lieu, y = h - lieu.h
  p.rect(x, y, l, lieu.h, fond)
  p.lueur(x, y, l, lieu.h, lueur)
  p.ombre(x, y, l, 5, 0.4)
  p.ombre(x, y, 2, lieu.h, 0.35)
  p.ombre(x + l - 2, y, 2, lieu.h, 0.2)
}

/** Lanterne de pierre, allumée le soir. (cx, sol) : milieu de son pied. */
export function lanternePierre(p: Pinceau, cx: number, sol: number) {
  p.rect(cx - 4, sol - 2, 9, 2, '#8a8a9c')
  p.rect(cx - 1, sol - 9, 3, 7, '#a2a2b4'); p.rect(cx + 1, sol - 9, 1, 7, '#7c7c90')
  p.rect(cx - 4, sol - 11, 9, 2, '#b4b4c4')
  p.rect(cx - 3, sol - 16, 7, 5, '#8a8a9c')
  p.brille(cx - 1, sol - 15, 3, 4, '#ffd98a')
  p.rect(cx - 5, sol - 18, 11, 2, '#a2a2b4'); p.rect(cx - 3, sol - 19, 7, 1, '#c4c4d2'); p.rect(cx, sol - 21, 1, 2, '#c4c4d2')
  p.halo(cx, sol - 13, 20, '#ffc060', 0.4)
}

/** Banc de bois, de face. */
export function banc(p: Pinceau, x: number, sol: number, l: number, bois = '#a8744a') {
  p.rect(x, sol - 14, l, 3, bois); p.rect(x, sol - 14, l, 1, '#d8a878')
  p.rect(x, sol - 7, l, 2, bois); p.rect(x, sol - 7, l, 1, '#d8a878')
  for (const dx of [2, l - 4]) { p.rect(x + dx, sol - 11, 2, 4, '#5a4038'); p.rect(x + dx, sol - 5, 2, 5, '#5a4038') }
  p.ombre(x + 1, sol - 1, l, 1, 0.35)
}

/** Un feuillage en touffes : ombre dessous, lumière au-dessus. */
export function feuillage(p: Pinceau, cx: number, cy: number, r: number, [clair, base, sombre]: readonly [string, string, string]) {
  const touffes = [[-0.62, 0.2, 0.52], [0.62, 0.22, 0.5], [0, 0.3, 0.62], [-0.3, -0.25, 0.55], [0.36, -0.2, 0.5]] as const
  for (const [dx, dy, t] of touffes) p.ellipse(cx + Math.round(dx * r), cy + Math.round(dy * r) + 2, Math.round(t * r) + 1, Math.round(t * r * 0.8), sombre)
  for (const [dx, dy, t] of touffes) p.ellipse(cx + Math.round(dx * r), cy + Math.round(dy * r), Math.round(t * r), Math.round(t * r * 0.72), base)
  for (const [dx, dy, t] of touffes) p.ellipse(cx + Math.round(dx * r) - 1, cy + Math.round((dy - t * 0.35) * r), Math.round(t * r * 0.6), Math.max(1, Math.round(t * r * 0.28)), clair)
  for (let i = 0; i < r * 2; i++) {
    const a = i * 2.4, d = Math.sqrt((i + 0.5) / (r * 2)) * r * 0.85
    p.rect(cx + Math.round(Math.cos(a) * d), cy + Math.round(Math.sin(a) * d * 0.7), i % 3 ? 2 : 1, 1, i % 2 ? clair : sombre)
  }
}
