import { BufferImageSource, Texture } from 'pixi.js'
import { imageTexte, LISIBLE } from './pinceau'

/**
 * Copie les pixels au lieu de garder la toile : un immeuble peut attendre des minutes avant d'être vu, et un téléphone
 * à court de mémoire vide les grandes toiles sans prévenir. Il ne restait alors que les fenêtres et les enseignes.
 */
export function texture(c: HTMLCanvasElement, repete = false): Texture {
  const { data, width, height } = c.getContext('2d', LISIBLE)!.getImageData(0, 0, c.width, c.height)
  return new Texture({ source: new BufferImageSource({ resource: new Uint8Array(data.buffer), width, height, format: 'rgba8unorm', alphaMode: 'premultiply-alpha-on-upload', scaleMode: 'nearest', addressMode: repete ? 'repeat' : 'clamp-to-edge' }) })
}

export function peindre(l: number, h: number, dessiner: (g: CanvasRenderingContext2D) => void, repete = false): Texture {
  const c = document.createElement('canvas')
  c.width = l
  c.height = h
  dessiner(c.getContext('2d', LISIBLE)!)
  return texture(c, repete)
}

/** Au-delà, on passe à la ligne : une bulle doit tenir sur un écran de téléphone. */
const LETTRES_PAR_LIGNE = 14
const enLignes = (texte: string) => texte.split(' ').reduce<string[]>((l, mot) => {
  const suite = l.length ? `${l.at(-1)} ${mot}` : mot
  return l.length && suite.length <= LETTRES_PAR_LIGNE ? [...l.slice(0, -1), suite] : [...l, mot]
}, [])

const bulles = new Map<string, Texture>()
/** Bulle de parole, sa pointe en bas au milieu. */
export function textureBulle(texte: string): Texture {
  const connue = bulles.get(texte)
  if (connue) return connue
  const lignes = enLignes(texte).map((t) => imageTexte(t, '#3a2f78')), l = Math.max(...lignes.map((i) => i.width)) + 8, h = 4 + lignes.length * 9
  const t = peindre(l, h + 3, (g) => {
    const m = l >> 1, r = (c: string, x: number, y: number, a: number, b: number) => { g.fillStyle = c; g.fillRect(x, y, a, b) }
    r('#3a2f78', 1, 0, l - 2, h); r('#3a2f78', 0, 1, l, h - 2); r('#3a2f78', m - 2, h, 4, 1); r('#3a2f78', m - 1, h + 1, 2, 2)
    r('#ffffff', 1, 1, l - 2, h - 2); r('#ffffff', m - 1, h - 1, 2, 2)
    lignes.forEach((img, i) => g.drawImage(img, (l - img.width) >> 1, i * 9))
  })
  bulles.set(texte, t)
  return t
}

let rond: Texture | null = null
/** Halo blanc en paliers, à teinter. Rayon 32. */
export const HALO_R = 32
export function textureHalo(): Texture {
  return (rond ??= peindre(HALO_R * 2, HALO_R * 2, (g) => {
    const d = g.createImageData(HALO_R * 2, HALO_R * 2)
    for (let y = 0; y < HALO_R * 2; y++)
      for (let x = 0; x < HALO_R * 2; x++) {
        const r = Math.hypot(x - HALO_R + 0.5, y - HALO_R + 0.5) / HALO_R
        const a = Math.round(Math.max(0, 1 - r) ** 1.6 * 14) / 14
        d.data.set([255, 255, 255, a * 255], (y * HALO_R * 2 + x) * 4)
      }
    g.putImageData(d, 0, 0)
  }))
}
