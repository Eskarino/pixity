import type { Pinceau } from '@/rendu/pinceau'

export interface Enseigne { texte: string; couleur: string; casse?: boolean }

/** Enseigne au néon horizontale, centrée sur cx. */
export function enseigne(p: Pinceau, cx: number, y: number, e: Enseigne) {
  const t = p.tailleTexte(e.texte), l = t.l + 9
  boitier(p, cx - l / 2, y, l, 15, e, false)
}

/** Enseigne japonaise verticale. */
export function enseigneVerticale(p: Pinceau, x: number, y: number, e: Enseigne) {
  boitier(p, x, y, 16, hauteurVerticale(e.texte), e, true)
}
export const hauteurVerticale = (texte: string) => [...texte].length * 12 + 6

function boitier(p: Pinceau, x: number, y: number, l: number, h: number, e: Enseigne, vertical: boolean) {
  p.piece({ x, y, l, h, vie: e.casse ? 'casse' : 'neon' }, (q) => {
    q.rect(0, 0, l, h, '#2a2244')
    q.brille(1, 1, l - 2, h - 2, e.couleur)
    q.rect(2, 2, l - 4, h - 4, '#30275a')
    q.lueur(2, 2, l - 4, h - 4, '#1a1134')
    q.texte(e.texte, vertical ? 3 : 5, vertical ? 3 : 1, '#fff6ff', { taille: vertical ? 11 : 10, vertical, brille: true })
    q.halo(l / 2, h / 2, Math.max(20, Math.min(40, Math.max(l, h) * 0.6)), e.couleur, 0.3)
  })
}
