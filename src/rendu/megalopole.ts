import type { Texture } from 'pixi.js'
import { Alea } from '@/moteur/hasard'
import { HAUTEUR } from '@/moteur/types'
import { imageTexte } from './pinceau'
import { peindre } from './textures'

/** Place gardée au-dessus de la vue pour les plus hautes flèches. */
export const SURPLUS_MEGA = 200
const L = 1600, H = HAUTEUR + SURPLUS_MEGA, BASE = 262 + SURPLUS_MEGA

export interface ReglageMega {
  /** Hauteur des quartiers bas, et ce que les centres-villes y ajoutent */
  bas: number
  pic: number
  centres: number
  /** Rangées de tours, de la plus lointaine à la plus proche */
  rangs: number
  densite: number
  viaducs: number
}
export interface Mega { murs: Texture; feux: Texture; balises: Texture }

type Forme = 'dalle' | 'gradins' | 'fleche' | 'jumelles' | 'arcologie'
interface Tour { x: number; l: number; h: number; forme: Forme; teinte: number }

/**
 * La ville tentaculaire de l'horizon : plusieurs centres-villes géants reliés par une nappe de tours.
 * `murs` est clair, à teinter selon l'heure ; `feux` et `balises` s'allument la nuit.
 */
export function megalopole(graine: number, nom: string, r: ReglageMega): Mega {
  const alea = new Alea(graine, 'megalopole', nom)
  const centres = Array.from({ length: r.centres }, (_, i) => ({ x: ((i + alea.entre(0.2, 0.8)) * L) / r.centres, large: alea.entre(60, 140), haut: alea.entre(0.55, 1) }))
  const relief = (x: number) => centres.reduce((m, c) => {
    const d = Math.min(Math.abs(x - c.x), L - Math.abs(x - c.x)) / c.large
    return Math.max(m, c.haut * Math.exp(-d * d))
  }, 0)

  const tours: Tour[] = []
  for (let k = 0; k < r.rangs; k++) {
    for (let x = alea.entier(-10, 0); x < L - 6; ) {
      const f = relief(x), l = alea.entier(7, 16) + Math.round(f * alea.entre(0, 16))
      const h = Math.round((r.bas * alea.entre(0.55, 1.15) + r.pic * f * alea.entre(0.45, 1)) * (1 - k * 0.2))
      const forme: Forme = f > 0.45 && l > 14 ? alea.choisir(['gradins', 'fleche', 'jumelles', 'dalle', 'arcologie']) : alea.choisir(['dalle', 'dalle', 'gradins', 'fleche'])
      tours.push({ x, l, h, forme, teinte: k / Math.max(1, r.rangs - 1) })
      x += Math.round(l * alea.entre(0.7, 1.3))
    }
  }
  const viaducs = Array.from({ length: r.viaducs }, (_, i) => ({ y: BASE - Math.round(r.bas * (0.55 + i * 0.5)), apres: Math.floor((tours.length * (i + 1)) / (r.viaducs + 1)) }))

  const feux: [x: number, y: number, l: number, h: number, c: string][] = []
  const balises: [number, number][] = []
  const textes: { x: number; y: number; img: HTMLCanvasElement; c: string }[] = []

  const murs = peindre(L, H, (g) => {
    /** Peint en bouclant d'un bord à l'autre, et éteint ce qui passe derrière. */
    const mur = (x: number, y: number, l: number, h: number, gris: number) => {
      const v = Math.round(gris)
      g.fillStyle = `rgb(${v},${v},${Math.min(255, v + 6)})`
      for (const d of [0, L, -L]) if (x + d < L && x + l + d > 0) g.fillRect(x + d, y, l, h)
    }
    const occulte = (x: number, y: number, l: number) => {
      for (let i = feux.length - 1; i >= 0; i--) { const f = feux[i]!; if (f[0] >= x - 1 && f[0] < x + l && f[1] >= y) feux.splice(i, 1) }
      for (let i = balises.length - 1; i >= 0; i--) { const b = balises[i]!; if (b[0] >= x && b[0] < x + l && b[1] >= y) balises.splice(i, 1) }
      for (let i = textes.length - 1; i >= 0; i--) { const t = textes[i]!; if (t.x + t.img.width > x && t.x < x + l && t.y + t.img.height > y) textes.splice(i, 1) }
    }
    const corps = (x: number, y: number, l: number, h: number, gris: number) => {
      occulte(x, y, l)
      mur(x, y, l, h, gris)
      mur(x, y, 1, h, Math.min(255, gris + 14))
      mur(x + l - Math.max(1, l >> 2), y, Math.max(1, l >> 2), h, gris - 18)
      const couleur = alea.choisir(['#ffd89a', '#ffe8c0', '#a8dcff', '#ffd89a', '#ffb0d8'])
      for (let wy = y + 3; wy < BASE; wy += 3) for (let wx = x + 1; wx < x + l - 1; wx += 2)
        if (alea.chance(r.densite)) feux.push([wx, wy, 1, 1, couleur])
    }
    tours.forEach((t, i) => {
      const { x, l, h } = t, y = BASE - h, gris = 246 - t.teinte * 44, cx = x + (l >> 1)
      if (t.forme === 'gradins') {
        corps(x, y + Math.round(h * 0.4), l, H, gris)
        corps(x + (l >> 3) + 1, y + Math.round(h * 0.16), l - 2 * ((l >> 3) + 1), Math.round(h * 0.24), gris)
        corps(x + (l >> 2) + 1, y, Math.max(2, l - 2 * ((l >> 2) + 1)), Math.round(h * 0.16), gris)
      } else if (t.forme === 'jumelles') {
        const lt = Math.floor(l * 0.4)
        corps(x, y, lt, H, gris)
        corps(x + l - lt, y + Math.round(h * 0.07), lt, H, gris)
        for (const f of [0.22, 0.5]) { mur(x + lt, y + Math.round(h * f), l - 2 * lt, 3, gris - 14); feux.push([x + lt, y + Math.round(h * f) + 1, l - 2 * lt, 1, '#a8f4ff']) }
      } else if (t.forme === 'arcologie') {
        // Pyramide habitée, striée de terrasses
        const large = l * 2, haut = Math.round(h * 0.7)
        occulte(cx - l, BASE - haut, large)
        for (let k = 0; k < haut; k++) {
          const demi = Math.round((l * (0.25 + 0.75 * (k / haut)))), ly = BASE - haut + k
          mur(cx - demi, ly, demi * 2, 1, k % 7 === 0 ? gris + 8 : gris - 8)
          if (k % 7 === 3) for (let wx = cx - demi + 2; wx < cx + demi - 2; wx += 2) if (alea.chance(r.densite * 2.2)) feux.push([wx, ly, 1, 1, '#ffe2a0'])
        }
        mur(cx - l, BASE, large, H - BASE, gris - 8)
        feux.push([cx - Math.round(l * 0.25), BASE - haut, Math.round(l * 0.5), 1, '#ff9ad5'])
      } else corps(x, y, l, H, gris)
      if (t.forme === 'fleche') {
        const pointe = Math.round(h * 0.16)
        for (let k = 0; k < pointe; k++) { const lp = Math.max(1, Math.round((l * 0.7 * k) / pointe)); mur(cx - (lp >> 1), y - pointe + k, lp, 1, gris - 4) }
        mur(cx, y - pointe - 8, 1, 8, gris - 10)
        if (h > r.bas * 1.3) balises.push([cx, y - pointe - 9])
      } else if (h > r.bas * 1.5 && t.forme !== 'arcologie') { mur(x + 2, y - 7, 1, 7, gris - 10); balises.push([x + 2, y - 8]) }
      // Écrans géants et enseignes hautes de dix étages
      if (h > r.bas * 1.4 && l > 13 && t.forme === 'dalle' && alea.chance(0.55)) {
        const c = alea.choisir(['#ff5ce1', '#4de8ff', '#ff6a5a', '#9d7bff', '#ffb03a'])
        if (alea.chance(0.5)) textes.push({ x: x + 2, y: y + 8, img: imageTexte(alea.choisir(['東京', '未来', '電気', '夢']), c, 10, true), c })
        else for (let k = 0; k < 14; k += 2) feux.push([x + 3, y + 8 + k, l - 7 - ((k * 3) % 5), 1, c])
      } else if (h > r.bas * 1.3 && alea.chance(0.2)) feux.push([x + l - 2, y + 4, 1, Math.round(h * 0.4), alea.choisir(['#ff5ce1', '#4de8ff', '#9d7bff'])])
      // Viaducs : ils serpentent entre deux rangées de tours
      for (const v of viaducs) if (v.apres === i) {
        mur(0, v.y, L, 3, 196)
        mur(0, v.y, L, 1, 236)
        for (let px = 0; px < L; px += 32) mur(px, v.y + 3, 2, H - v.y, 200)
        for (let px = 0; px < L; px += 5) feux.push([px, v.y - 1, 1, 1, px % 3 ? '#ffb86a' : '#fff0c8'])
      }
    })
  }, true)
  return {
    murs,
    feux: peindre(L, H, (g) => {
      for (const [x, y, l, h, c] of feux) { g.fillStyle = c; for (const d of [0, L]) g.fillRect(x + d, y, l, h) }
      for (const t of textes) g.drawImage(t.img, t.x, t.y)
    }, true),
    balises: peindre(L, H, (g) => { g.fillStyle = '#ff4d5d'; for (const [x, y] of balises) g.fillRect(x, y, 2, 2) }, true),
  }
}

/** Files de véhicules vus de très loin : phares dans un sens, feux arrière dans l'autre. */
export const trafic = (sens: number) =>
  peindre(512, 5, (g) => {
    const alea = new Alea('trafic', sens)
    for (let x = 0; x < 510; x += alea.entier(5, 22)) {
      g.fillStyle = sens > 0 ? '#fff2c8' : '#ff6a6a'
      g.fillRect(x, alea.entier(0, 4), alea.chance(0.2) ? 2 : 1, 1)
    }
  }, true)
