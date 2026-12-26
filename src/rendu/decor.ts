import type { Texture } from 'pixi.js'
import { Alea } from '@/moteur/hasard'
import { HAUTEUR, SOL } from '@/moteur/types'
import { peindre } from './textures'

/**
 * Immeubles du fond : silhouettes claires à teinter, et leurs fenêtres allumées.
 * `surplus` : hauteur ajoutée en haut de l'image, pour que les tours dépassent des toits.
 */
export function skyline(graine: number, nom: string, base: number, min: number, max: number, densite: number, surplus = 0): { murs: Texture; feux: Texture } {
  const L = 1024, H = HAUTEUR + surplus
  base += surplus
  const alea = new Alea(graine, 'skyline', nom)
  const blocs: { x: number; l: number; h: number; toit: number }[] = []
  for (let x = 0; x < L; ) {
    const l = Math.min(alea.entier(18, 48), L - x)
    blocs.push({ x, l, h: alea.entier(min, max) + (surplus ? Math.round((0.3 + 0.7 * alea.suivant()) * surplus) : 0), toit: alea.entier(0, 3) })
    x += l + alea.entier(0, 3)
  }
  const murs = peindre(L, H, (g) => {
    const r = (x: number, y: number, l: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, l | 0, h | 0) }
    for (const b of blocs) {
      const y = base - b.h
      r(b.x, y, b.l, H - y, '#e2e2e8')
      r(b.x, y, 1, H - y, '#ffffff')
      r(b.x + b.l - 4, y, 4, H - y, '#c6c6d2')
      r(b.x, y, b.l, 1, '#ffffff')
      if (b.toit === 1) { r(b.x + 4, y - 6, b.l - 8, 6, '#d6d6e0'); r(b.x + b.l / 2, y - 18, 1, 12, '#d6d6e0') }
      if (b.toit === 2) r(b.x + 5, y - 9, 9, 9, '#cacad6')
      if (b.toit === 3) for (let i = 1; i < 8; i++) r(b.x + i, y - i, b.l - 2 * i, 1, '#d6d6e0')
      for (let wy = y + 5; wy < base; wy += 5) for (let wx = b.x + 3; wx < b.x + b.l - 5; wx += 4) r(wx, wy, 2, 2, '#ccccda')
    }
  }, true)
  const feux = peindre(L, H, (g) => {
    const couleurs = ['#ffd07a', '#ffe2a0', '#7ad8ff', '#ff8ad0']
    for (const b of blocs) {
      for (let wy = base - b.h + 5; wy < base; wy += 5) for (let wx = b.x + 3; wx < b.x + b.l - 5; wx += 4)
        if (alea.chance(densite)) { g.fillStyle = alea.choisir(couleurs); g.fillRect(wx, wy, 2, 2) }
      if (b.toit === 1) { g.fillStyle = '#ff4d6d'; g.fillRect((b.x + b.l / 2) | 0, base - b.h - 19, 1, 1) }
      if (b.l > 26 && alea.chance(0.22)) { g.fillStyle = alea.choisir(['#ff5ce1', '#4de8ff', '#ffb03a']); g.fillRect(b.x + 6, base - b.h + 12, 3, alea.entier(16, 30)) }
    }
  }, true)
  return { murs, feux }
}

/** Le rail aérien du quartier du fond, sur ses piliers. Le dessus du rail est en haut de l'image. */
export const viaduc = () =>
  peindre(72, 190, (g) => {
    const r = (x: number, y: number, l: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, l, h) }
    r(33, 5, 6, 185, '#9a96bc')
    r(33, 5, 1, 185, '#c4c0de')
    r(37, 5, 2, 185, '#726e98')
    for (let i = 0; i < 5; i++) r(28 + i, 5 + i, 16 - 2 * i, 1, '#86829f')
    r(0, 0, 72, 5, '#a8a4c8')
    r(0, 0, 72, 1, '#dcdaf0')
    r(0, 4, 72, 1, '#726e98')
    for (let x = 0; x < 72; x += 12) r(x, 2, 1, 2, '#86829f')
  }, true)

/** Trottoir pavé, bordure et caniveau. */
export const sol = () =>
  peindre(240, HAUTEUR - SOL, (g) => {
    const alea = new Alea('sol')
    const r = (x: number, y: number, l: number, h: number, c: string) => { g.fillStyle = c; g.fillRect(x, y, l, h) }
    r(0, 0, 240, 50, '#6d6794')
    r(0, 0, 240, 2, '#aaa4cc')
    for (let y = 4, k = 0; y < 38; y += 6, k++) for (let x = (k % 2) * 6 - 6; x < 240; x += 12) {
      r(x + 1, y, 11, 5, alea.choisir(['#7a749f', '#827cab', '#746e98']))
      r(x + 1, y, 11, 1, '#9690bc')
    }
    r(0, 38, 240, 3, '#b4aed2')
    r(0, 41, 240, 2, '#55507a')
    r(0, 43, 240, 7, '#4a4668')
    for (let x = 0; x < 240; x += 48) r(x, 46, 24, 1, '#d8c878')
  }, true)

/** Bandes de nuages. */
export const nuages = () =>
  peindre(512, 110, (g) => {
    const alea = new Alea('nuages')
    for (let i = 0; i < 16; i++) {
      const cx = alea.entier(0, 512), cy = alea.entier(12, 90), n = alea.entier(3, 6)
      for (let k = 0; k < n; k++) {
        const l = alea.entier(24, 74), x = cx + alea.entier(-32, 32), y = cy + k * 3
        g.fillStyle = `rgba(255,255,255,${0.75 - k * 0.09})`
        for (const d of [0, 512, -512]) g.fillRect(x + d, y, l, 4)
      }
    }
  }, true)

/** Nappes de brume, plus denses vers le bas. */
export const brume = () =>
  peindre(512, HAUTEUR, (g) => {
    for (let y = 0; y < HAUTEUR; y += 3) for (let x = 0; x < 512; x += 4) {
      const a = (x / 512) * Math.PI * 2
      const v = 0.5 + 0.22 * Math.sin(a * 2 + y * 0.045) + 0.16 * Math.sin(a * 5 - y * 0.08) + 0.12 * Math.sin(a * 3 + y * 0.13)
      g.fillStyle = `rgba(255,255,255,${(Math.round(Math.max(0, v) * (0.35 + (0.65 * y) / HAUTEUR) * 12) / 12).toFixed(2)})`
      g.fillRect(x, y, 4, 3)
    }
  }, true)

const disque = (r: number, creux: boolean) =>
  peindre(r * 2, r * 2, (g) => {
    for (let y = 0; y < r * 2; y++) for (let x = 0; x < r * 2; x++) {
      if (Math.hypot(x - r + 0.5, y - r + 0.5) > r) continue
      if (creux && Math.hypot(x - r * 1.55, y - r * 0.72) < r * 0.88) continue
      g.fillStyle = '#ffffff'
      g.fillRect(x, y, 1, 1)
    }
  })
export const lune = () => disque(14, true)
export const soleil = () => disque(17, false)
