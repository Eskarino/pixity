import { CanvasSource, Texture } from 'pixi.js'

export const texture = (c: HTMLCanvasElement, repete = false) =>
  new Texture({ source: new CanvasSource({ resource: c, scaleMode: 'nearest', addressMode: repete ? 'repeat' : 'clamp-to-edge' }) })

export function peindre(l: number, h: number, dessiner: (g: CanvasRenderingContext2D) => void, repete = false): Texture {
  const c = document.createElement('canvas')
  c.width = l
  c.height = h
  dessiner(c.getContext('2d')!)
  return texture(c, repete)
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
