import { expect, it } from 'vitest'
import { cadence } from '@/pages/commandes'
import { cadrer } from '@/rendu/pinceau'

it('dessine 60 images par seconde au plus, quel que soit l’écran', () => {
  for (const [hz, voulu] of [[30, 30], [60, 60], [90, 60], [120, 60], [144, 60]] as const) {
    const dessiner = cadence()
    let n = 0
    // Les images n'arrivent jamais pile à l'heure : un écart d'une milliseconde ne doit rien changer.
    for (let i = 0; i < hz * 10; i++) if (dessiner((i * 1000) / hz + (i % 3) - 1)) n++
    expect(Math.abs(n / 10 - voulu), `${hz} Hz`).toBeLessThan(1)
  }
})

it('ne garde d’un dessin que la partie peinte', () => {
  expect(cadrer({ x1: 30, y1: 31, x2: 44, y2: 52 }, 74, 82)).toEqual({ x: 30, y: 31, l: 14, h: 21 })
  // Ce qui dépasse de la toile n'existe pas.
  expect(cadrer({ x1: -5, y1: 10, x2: 200, y2: 20 }, 74, 82)).toEqual({ x: 0, y: 10, l: 74, h: 10 })
  // Rien de peint : une image vide, mais valable.
  expect(cadrer({ x1: Infinity, y1: Infinity, x2: -Infinity, y2: -Infinity }, 74, 82)).toEqual({ x: 0, y: 0, l: 1, h: 1 })
})
