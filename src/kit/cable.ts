import type { Alea } from '@/moteur/hasard'
import type { Place } from '@/moteur/types'
import type { Pinceau } from '@/rendu/pinceau'

/** Câble tendu entre deux accroches. `y1` et `y2` : hauteurs de ses bouts ; `fleche` : creux sous la ligne droite. */
export interface Cable { l: number; y1: number; y2: number; fleche: number; longueur: number }

/**
 * Choisit une longueur de câble : de 1,5 à 9 % de plus que la distance à couvrir, jamais davantage.
 * Le creux en découle (parabole : longueur ≈ distance + 8 creux² / 3 distance).
 * `pend` : hauteur de ce qu'on y suspend, qui doit tenir au-dessus des vitrines.
 */
export function tendreCable(alea: Alea, { largeur: l, denivele, degagement }: Place, pend = 0): Cable {
  const d = Math.hypot(l, denivele), mou = alea.entre(0.015, 0.09)
  const fleche = Math.round(Math.min(d * Math.sqrt((3 * mou) / 8), degagement - pend))
  return { l, y1: Math.max(0, -denivele), y2: Math.max(0, denivele), fleche, longueur: d + (8 * fleche ** 2) / (3 * d) }
}

export const yCable = ({ l, y1, y2, fleche }: Cable, x: number) => y1 + ((y2 - y1) * x) / l + 4 * fleche * (x / l) * (1 - x / l)

/** Platine vissée au mur, et son anneau. */
export function crochet(p: Pinceau, x: number, y: number) {
  p.ombre(x - 1, y - 2, 5, 7, 0.35)
  p.rect(x - 2, y - 4, 5, 6, '#767c9c')
  p.rect(x - 2, y - 4, 5, 1, '#c3c8de')
  p.rect(x - 1, y - 1, 3, 3, '#2a2440')
  p.rect(x, y, 1, 1, '#e6e9f6')
}
