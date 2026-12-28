import type { Alea } from '@/moteur/hasard'
import { GALERIE, type Chemin, type Lampe, type Offre, type Place } from '@/moteur/types'
import type { Pinceau } from '@/rendu/pinceau'
import { HABITS, MURS, NEONS, type Mur } from './couleurs'
import { enseigneVerticale, hauteurVerticale, type Enseigne } from './enseignes'

/**
 * Pièces d'immeuble réutilisables : étages, balcons, avancées, escalier extérieur, toits.
 * Un bâtiment appelle `planImmeuble` dans creer(), puis `dessinerImmeuble`, `offresImmeuble`
 * et `cheminsImmeuble`. Il lui reste à remplir `plan.boutique`, le rez-de-chaussée.
 * Le toit « dalle » est celui d'un immeuble qui porte une galerie : rien au-dessus, et un escalier pour y monter.
 * Le toit « libre » est vide, bordé de verre, et toujours desservi par un ascenseur : un décor s'y installe.
 */
export type Toit = 'terrasse' | 'tuiles' | 'gradin' | 'piste' | 'dalle' | 'libre'

export const ETAGE = 40
export const REZ = GALERIE - ETAGE
const HAUT = 38 // place réservée au toit
const CAGE = 36 // largeur de l'escalier extérieur, ou de l'ascenseur
const HALL = 18
const BAIE = 24

type Baie = 'fenetre' | 'avancee' | 'balcon'
interface Etage { baies: { type: Baie; couleur: string; rideau: boolean; occupant: string | null; clim: boolean }[]; balcons: { x: number; l: number; linge: string[]; plante: boolean }[] }

export interface PlanImmeuble {
  l: number
  h: number
  mur: Mur
  accent: string
  etages: Etage[]
  toit: Toit
  /** Côté de l'entrée des logements (cage d'escalier ou hall) */
  entree: 'gauche' | 'droite'
  escalier: boolean
  ascenseur: boolean
  baiesX: number
  gouttiere: number
  /** Espace libre du rez-de-chaussée : à dessiner par le bâtiment. */
  boutique: { x: number; y: number; l: number; h: number }
  enseigne: (Enseigne & { x: number; y: number }) | null
  equipement: { type: 'citerne' | 'clim' | 'antenne' | 'plantes'; x: number }[]
  grain: number
}

export function planImmeuble(alea: Alea, place: Place, o: { toits?: Toit[]; etages?: [number, number]; enseignes?: string[] } = {}): PlanImmeuble {
  const l = place.largeur, [min, max] = o.etages ?? [2, 4]
  const n = place.socle ? 1 : Math.min(place.etagesMax, alea.entier(min, max))
  const toit = place.socle ? 'dalle' : place.toitLibre ? 'libre' : alea.choisir<Toit>(o.toits ?? ['terrasse', 'tuiles', 'gradin'])
  const ascenseur = place.toitLibre && !place.socle
  const escalier = !ascenseur && (place.socle || (toit !== 'tuiles' && l >= 104 && alea.chance(0.6)))
  const entree = alea.chance(0.5) ? 'gauche' : 'droite'
  const h = (place.socle ? 0 : HAUT) + n * ETAGE + REZ
  const cage = escalier || ascenseur, cote = cage ? CAGE : 0
  const nBaies = Math.floor((l - cote - 14) / BAIE)
  const baiesX = (entree === 'gauche' ? cote : 0) + Math.round((l - cote - nBaies * BAIE) / 2)
  const avancee = alea.chance(0.45) ? alea.entier(0, nBaies - 1) : -1
  const etages: Etage[] = Array.from({ length: n }, () => {
    if (place.socle) return { baies: [], balcons: [] } // caché par la galerie
    const baies: Etage['baies'] = Array.from({ length: nBaies }, (_, i) => ({
      type: i === avancee ? 'avancee' : 'fenetre',
      couleur: alea.choisir(['#ffcf6e', '#ffb95a', '#ffe2a0', '#ffcf6e', '#8fd8ff', '#ff9ad5']),
      rideau: alea.chance(0.35),
      occupant: alea.chance(0.3) ? alea.choisir(HABITS) : null,
      clim: alea.chance(0.2),
    }))
    const balcons: Etage['balcons'] = []
    if (alea.chance(0.75)) {
      // Un balcon court sur plusieurs baies, sans traverser l'avancée.
      const libres = avancee < 0 ? [[0, nBaies]] : [[0, avancee], [avancee + 1, nBaies]].filter(([a, b]) => b! > a!)
      const [a, b] = libres.length ? alea.choisir(libres) as [number, number] : [0, 0]
      const lb = alea.entier(1, Math.max(1, b - a)), i = a + alea.entier(0, Math.max(0, b - a - lb))
      if (b > a) {
        for (let k = i; k < i + lb; k++) baies[k]!.type = 'balcon'
        balcons.push({
          x: baiesX + i * BAIE - 1, l: lb * BAIE + 1, plante: alea.chance(0.5),
          linge: alea.chance(0.45) ? Array.from({ length: alea.entier(2, 4) }, () => alea.choisir(HABITS)) : [],
        })
      }
    }
    return { baies, balcons }
  })
  const large = cage ? CAGE : HALL
  const texte = alea.choisir(o.enseignes ?? ['ホテル', '薬局', '酒場', '喫茶店', '電脳堂'])
  const he = hauteurVerticale(texte), placeE = h - REZ - 8 - HAUT - he
  const gauche = entree === 'droite'
  return {
    l, h, mur: alea.choisir(MURS), accent: alea.choisir(NEONS), etages, toit, entree, escalier, ascenseur, baiesX,
    gouttiere: gauche ? 3 : l - 4,
    boutique: { x: gauche ? 3 : large, y: h - REZ, l: l - large - 3, h: REZ },
    enseigne: alea.chance(0.8) && placeE > 4
      ? { texte, couleur: alea.choisir(NEONS), casse: alea.chance(0.15), x: gauche ? 0 : l - 14, y: HAUT + alea.entier(4, placeE) } : null,
    equipement: [
      { type: alea.choisir(['citerne', 'clim', 'plantes'] as const), x: Math.round(l * alea.entre(0.12, 0.25)) },
      { type: alea.choisir(['antenne', 'clim', 'antenne'] as const), x: Math.round(l * alea.entre(0.62, 0.72)) },
    ],
    grain: alea.entier(0, 1e9),
  }
}

/** Hauteur du plancher de l'étage i (0 = premier). i = nombre d'étages donne le toit. */
export const plancher = (b: PlanImmeuble, i: number) => b.h - REZ - i * ETAGE

function volees(b: PlanImmeuble): [number, number][] {
  const [xa, xb] = b.entree === 'gauche' ? [9, 28] : [b.l - 10, b.l - 29]
  const pts: [number, number][] = [[xa, b.h]]
  for (let i = 1; i <= 3; i++) pts.push([i % 2 ? xb : xa, Math.round(b.h - (REZ * i) / 3)])
  for (let i = 1; i <= b.etages.length * 2; i++) pts.push([i % 2 ? xa : xb, b.h - REZ - (ETAGE * i) / 2])
  return pts
}

const centreAscenseur = (b: PlanImmeuble) => (b.entree === 'gauche' ? 11 : b.l - 12)

const xPalier = (b: PlanImmeuble) => (b.entree === 'gauche' ? 28 : b.l - 29)

const centreGradin = (b: PlanImmeuble) => ({ x: Math.round(b.l * 0.3), l: Math.round(b.l * 0.42) })

export function cheminsImmeuble(b: PlanImmeuble): Chemin[] {
  const n = b.etages.length, yT = plancher(b, n)
  const c: Chemin[] = [{
    type: 'facade',
    points: [[b.gouttiere, b.h], ...Array.from({ length: n + 1 }, (_, i) => [b.gouttiere, plancher(b, i)] as [number, number])],
  }]
  b.etages.forEach((e, i) => e.balcons.forEach((k) => c.push({ type: 'balcon', points: [[k.x + 3, plancher(b, i)], [k.x + k.l - 3, plancher(b, i)]] })))
  if (b.toit === 'dalle') { /* la galerie tient lieu de toit */ }
  else if (b.toit === 'tuiles') c.push({ type: 'toit', points: [[b.gouttiere, yT], [b.gouttiere < b.l / 2 ? 14 : b.l - 14, yT - 16], [b.gouttiere < b.l / 2 ? b.l - 14 : 14, yT - 16]] })
  else c.push({ type: 'toit', points: [[3, yT], [b.l - 4, yT]] })
  if (b.escalier) c.push({ type: 'escalier', points: volees(b) })
  if (b.ascenseur) c.push({ type: 'ascenseur', points: [[centreAscenseur(b), b.h], ...Array.from({ length: n + 1 }, (_, i) => [centreAscenseur(b), plancher(b, i)] as [number, number])] })
  return c
}

/**
 * Relie à la rue une pièce de l'étage i : par l'escalier ou l'ascenseur jusqu'au palier, sinon par la porte du hall
 * et un escalier intérieur. On disparaît en passant une porte, et on ressort de l'autre côté du mur.
 * Le sol de la pièce doit aller jusqu'à `seuil(b)`.
 */
export function accesPiece(b: PlanImmeuble, i: number, piece: string): Chemin[] {
  const sol = plancher(b, i), xp = xPalier(b), dedans = seuil(b)
  if (!b.escalier && !b.ascenseur) {
    const cx = b.entree === 'gauche' ? 10 : b.l - 10
    return [{ type: 'couloir', piece, points: [[cx, b.h], [cx, sol], [dedans, sol]] }]
  }
  const palier: Chemin[] = b.ascenseur ? [{ type: 'escalier', piece, points: [[centreAscenseur(b), sol], [xp, sol]] }] : []
  return [...palier, { type: 'couloir', piece, points: [[xp, sol], [dedans, sol]] }]
}
/** Là où l'on arrive dans une pièce en venant de l'entrée. */
export const seuil = ({ entree, boutique: { x, l } }: PlanImmeuble) => (entree === 'gauche' ? x + 4 : x + l - 4)

/** La porte d'une pièce, ouverte dans le mur du côté de l'entrée et vue par la tranche. */
export function portePiece(p: Pinceau, b: PlanImmeuble, sol: number) {
  const g = b.entree === 'gauche', x = g ? b.boutique.x : b.boutique.x + b.boutique.l - 4
  p.brille(x, sol - 28, 4, 28, '#2a1c2c')
  p.brille(g ? x + 1 : x, sol - 27, 3, 27, '#8a5a44')
  p.brille(g ? x + 3 : x, sol - 27, 1, 27, '#c08a64')
  p.brille(g ? x + 2 : x + 1, sol - 13, 1, 2, '#ffe08a')
}

/** Entre les fenêtres, sous chaque bandeau à partir du premier étage : de quoi tendre des câbles. */
export function accrochesImmeuble(b: PlanImmeuble): { x: number; y: number }[] {
  if (b.toit === 'dalle') return []
  const n = Math.max(...b.etages.map((e) => e.baies.length)), e = b.enseigne
  return b.etages.flatMap((_, i) => [...new Set([0, n >> 1, n])].map((k) => ({ x: b.baiesX + k * BAIE - 1, y: plancher(b, i + 1) + 6 })))
    .filter(({ x, y }) => !e || x < e.x - 3 || x > e.x + 17 || y < e.y - 4 || y > e.y + hauteurVerticale(e.texte) + 4)
}

/** Surface où poser un décor sur le toit, à côté de l'arrivée de l'ascenseur. */
export const toitLibreImmeuble = (b: PlanImmeuble) =>
  b.toit === 'libre' ? { x: b.entree === 'gauche' ? CAGE + 2 : 4, y: plancher(b, b.etages.length), l: b.l - CAGE - 6 } : null

/** La vitrine éclaire ceux qui passent devant. */
export const eclaireBoutique = ({ boutique: { x, l }, h }: PlanImmeuble): Lampe[] => [{ x: x + l / 2, y: h, rayon: l * 0.7, couleur: '#ffe6cc', force: 0.75 }]

export function offresImmeuble(b: PlanImmeuble): Offre[] {
  const n = b.etages.length, yT = plancher(b, n)
  const o: Offre[] = []
  if (b.toit === 'dalle') return o
  if (b.escalier || b.ascenseur) for (let i = 0; i < n; i++) o.push({ service: 'logement', x: xPalier(b), y: plancher(b, i), places: 3, pour: ['humain'], cache: true })
  else o.push({ service: 'logement', x: b.entree === 'gauche' ? 10 : b.l - 10, y: b.h, places: 4, pour: ['humain'], cache: true })
  b.etages.forEach((e, i) => e.balcons.forEach((k) => o.push({ service: 'perchoir', x: Math.round(k.x + k.l / 2), y: plancher(b, i) - 9, etiquettes: ['hauteur'], pour: ['petit'] })))
  if (b.toit === 'libre') return o // à celui qui s'y installe d'offrir ses services
  const yP = b.toit === 'tuiles' ? yT - 17 : yT - (b.toit === 'terrasse' ? 6 : 0)
  for (const f of [0.45, 0.85]) o.push({ service: 'perchoir', x: Math.round(b.l * f), y: yP, etiquettes: ['hauteur', 'toit'], pour: ['petit'] })
  if (b.toit === 'piste') o.push({ service: 'stationnement', x: Math.round(b.l / 2), y: yT - 4, pour: ['volant'] })
  else if (b.toit !== 'tuiles') for (const f of [0.35, 0.55]) o.push({ service: 'point-de-vue', x: Math.round(b.l * f), y: yT, pour: ['humain'], pose: { debout: 3, fumer: 2 } })
  return o
}

export function dessinerImmeuble(p: Pinceau, b: PlanImmeuble) {
  const { l, h, mur } = b, n = b.etages.length, yT = plancher(b, n)
  // Mur, avec arête éclairée à gauche et tranche dans l'ombre à droite
  p.rect(0, yT, l, h - yT, mur.base)
  const bruit = (x: number, y: number) => ((Math.imul(x * 73856093 ^ y * 19349663 ^ b.grain, 0x5bd1e995) >>> 8) % 100) / 100
  for (let y = yT + 6; y < h - REZ; y += 5) for (let x = 4 + (y % 10 ? 0 : 5); x < l - 10; x += 11) if (bruit(x, y) < 0.3) p.rect(x, y, 6, 1, mur.sombre)
  p.rect(0, yT, 2, h - yT, mur.clair)
  p.rect(l - 4, yT, 4, h - yT, mur.sombre)
  // Bandeau entre étages
  for (let i = 0; i <= n; i++) {
    const y = plancher(b, i)
    p.rect(-1, y, l + 2, 3, mur.clair)
    p.rect(-1, y + 2, l + 2, 1, mur.sombre)
    p.ombre(0, y + 3, l, 3, 0.25)
  }
  b.etages.forEach((e, i) => e.baies.forEach((baie, k) => dessinerBaie(p, b, baie, b.baiesX + k * BAIE, plancher(b, i))))
  dessinerEntree(p, b)
  // Gouttière : la voie des chats
  p.ombre(b.gouttiere + 2, yT, 2, h - yT, 0.25)
  p.rect(b.gouttiere - 1, yT, 2, h - yT, '#a9afc8')
  p.rect(b.gouttiere, yT, 1, h - yT, '#767c9c')
  for (let y = yT + 9; y < h; y += 26) p.rect(b.gouttiere - 2, y, 4, 2, '#5c6282')
  b.etages.forEach((e, i) => e.balcons.forEach((k) => dessinerBalcon(p, b, k, plancher(b, i))))
  dessinerToit(p, b, yT)
  if (b.enseigne) {
    const e = b.enseigne
    p.ombre(e.x + 3, e.y + 3, 16, hauteurVerticale(e.texte), 0.35)
    p.devant(() => {
      enseigneVerticale(p, e.x, e.y, e)
    })
  }
}

function dessinerBaie(p: Pinceau, b: PlanImmeuble, baie: Etage['baies'][number], x: number, sol: number) {
  const { mur } = b
  const porte = baie.type === 'balcon', avance = baie.type === 'avancee'
  const y = sol - 34, h = porte ? 33 : 24
  if (avance) {
    // Volume en saillie : il porte une ombre sur le mur, à droite et dessous
    p.ombre(x + 23, sol - 37, 4, 36, 0.35)
    p.ombre(x + 1, sol - 3, 25, 4, 0.35)
    p.rect(x - 1, sol - 38, 24, 35, mur.clair)
    p.rect(x + 20, sol - 38, 3, 35, mur.sombre)
    p.rect(x - 2, sol - 39, 26, 2, mur.sombre)
    p.rect(x - 1, sol - 5, 24, 2, mur.sombre)
  }
  p.rect(x + 1, y - 1, 20, h + 2, mur.sombre)
  p.piece({ x: x + 2, y, l: 18, h, vie: 'fenetre' }, (q) => {
    q.rect(0, 0, 18, h, '#5a6a98')
    q.rect(0, 0, 18, 3, '#3d4870')
    for (let i = 0; i < 8; i++) q.rect(3 + (i >> 1), 18 - i, 2, 1, '#a9c4e6')
    q.lueur(0, 0, 18, h, baie.couleur)
    q.lueur(0, h - 4, 18, 4, '#00000022')
    if (baie.occupant) { q.lueur(5, 9, 5, 5, '#3a2430'); q.lueur(3, 14, 9, h - 14, baie.occupant) }
    if (baie.rideau) for (const cx of [0, 13]) { q.rect(cx, 0, 5, h, '#b8a6c8'); q.lueur(cx, 0, 5, h, '#d98a4a'); q.lueur(cx + 2, 0, 1, h, '#b86a3a') }
    for (const [cx, cy, cl, ch] of [[8, 0, 1, h], [0, 0, 18, 1], [0, 6, 18, 1]] as const) q.rect(cx, cy, cl, ch, '#2c2444')
    q.halo(9, h / 2, 17, baie.couleur, 0.13)
  })
  if (!porte) {
    p.rect(x, y + h + 1, 22, 2, mur.clair)
    p.ombre(x + 1, y + h + 3, 21, 1, 0.35)
  }
  if (baie.clim && !porte && !avance) {
    p.ombre(x + 6, sol - 2, 14, 3, 0.35)
    p.rect(x + 4, sol - 8, 14, 8, '#c3c8de')
    p.rect(x + 4, sol - 8, 14, 1, '#e6e9f6')
    p.rect(x + 6, sol - 6, 6, 5, '#6a7092')
    p.rect(x + 8, sol - 5, 2, 3, '#444a6e')
  }
}

function dessinerBalcon(p: Pinceau, b: PlanImmeuble, k: Etage['balcons'][number], sol: number) {
  const { mur } = b
  // Dalle vue par en dessous, et son ombre sur le mur
  p.ombre(k.x + 2, sol + 5, k.l + 2, 6, 0.4)
  p.devant(() => {
    p.rect(k.x - 2, sol, k.l + 4, 3, mur.clair)
    p.rect(k.x - 2, sol + 3, k.l + 4, 2, mur.sombre)
    for (let x = k.x - 1; x < k.x + k.l; x += 4) p.rect(x, sol - 9, 1, 9, '#59557c')
    p.rect(k.x - 2, sol - 10, k.l + 4, 2, '#8d89b4')
    p.rect(k.x - 2, sol - 10, k.l + 4, 1, '#b9b6d8')
    if (k.plante) {
      p.rect(k.x + 1, sol - 5, 8, 5, '#a5583c')
      p.rect(k.x, sol - 9, 10, 4, '#3f8a5a')
      p.rect(k.x + 2, sol - 12, 5, 3, '#5cae72')
    }
    k.linge.forEach((c, i) => {
      const x = k.x + k.l - 8 - i * 9
      if (x < k.x + 10) return
      p.rect(x, sol - 9, 6, 7, c)
      p.ombre(x + 4, sol - 9, 2, 7, 0.25)
    })
  })
}

function porteLogement(p: Pinceau, cx: number, sol: number, accent: string) {
  p.rect(cx - 6, sol - 27, 12, 27, '#3a3154')
  p.rect(cx - 5, sol - 26, 10, 26, '#7c5a4c')
  p.rect(cx - 3, sol - 23, 6, 8, '#5a6a98')
  p.lueur(cx - 3, sol - 23, 6, 8, '#ffcf6e')
  p.rect(cx + 3, sol - 9, 1, 2, '#ffe08a')
  p.brille(cx - 2, sol - 30, 4, 2, accent)
  p.halo(cx, sol - 27, 15, accent, 0.25)
}

function dessinerEntree(p: Pinceau, b: PlanImmeuble) {
  const { h } = b, yT = plancher(b, b.etages.length)
  if (!b.escalier && !b.ascenseur) {
    const cx = b.entree === 'gauche' ? 10 : b.l - 10
    porteLogement(p, cx, h, b.accent)
    return
  }
  // Cage ouverte : un retrait sombre, puis des volées en zigzag devant
  const x0 = b.entree === 'gauche' ? 2 : b.l - CAGE + 1, l = CAGE - 4
  p.ombre(x0, yT + 3, l, h - yT - 3, 0.28)
  p.ombre(x0, yT + 3, 2, h - yT - 3, 0.35)
  const xp = xPalier(b)
  b.etages.forEach((_, i) => {
    const sol = plancher(b, i)
    if (b.toit !== 'dalle') porteLogement(p, xp, sol, b.accent)
    p.rect(xp - 8, sol, 16, 3, '#8d89b4')
  })
  if (b.ascenseur) return dessinerAscenseur(p, b, yT)
  const pts = volees(b)
  const marche = (i: number) => {
    const [x1, y1] = pts[i - 1]!, [x2, y2] = pts[i]!
    const s = Math.sign(x2 - x1), long = Math.abs(x2 - x1)
    for (let k = 0; k <= long; k++) {
      const y = Math.round((y1 + ((y2 - y1) * k) / long) / 2) * 2, x = x1 + s * k
      p.rect(x, y, 1, 2, '#e4e2f6')
      p.rect(x, y + 2, 1, 2, '#77739c')
      p.rect(x, y + 4, 1, 1, '#38325a')
    }
    p.rect(x2 - 6, y2, 12, 1, '#d8d6ee')
    p.rect(x2 - 6, y2 + 1, 12, 2, '#77739c')
  }
  for (let i = 1; i < pts.length; i++) marche(i)
  p.devant(() => {
    for (let i = 1; i < pts.length; i++) {
      const [x1, y1] = pts[i - 1]!, [x2, y2] = pts[i]!
      p.ligne(x1, y1 - 9, x2, y2 - 9, '#8d89b4')
      for (let k = 1; k <= 3; k += 2) {
        const x = Math.round(x1 + ((x2 - x1) * k) / 4), y = Math.round(y1 + ((y2 - y1) * k) / 4)
        p.rect(x, y - 9, 1, 9, '#59557c')
      }
    }
  })
}

/** Tube vitré, de la rue au toit : des anneaux de lumière y montent sans fin. */
function dessinerAscenseur(p: Pinceau, b: PlanImmeuble, yT: number) {
  const { h, accent } = b, cx = centreAscenseur(b), haut = yT - 24
  p.rect(cx - 8, haut, 17, h - haut, '#3a4a7c')
  p.lueur(cx - 8, haut, 17, h - haut, '#1c3a78')
  p.lueur(cx - 3, haut, 7, h - haut, '#2c5aa0')
  for (let y = h - ETAGE; y > haut; y -= ETAGE)
    p.piece({ x: cx - 8, y, l: 17, h: ETAGE, images: ETAGE / 4, ips: 9 }, (q, i) => {
      q.brille(0, ETAGE - 1 - i * 4, 17, 1, '#7affff')
      q.lueur(2, ETAGE - i * 4, 13, 1, '#3a9ad0')
    })
  // Portes : dans la rue et sur le toit
  for (const sol of [h, yT]) {
    for (const x of [cx - 10, cx + 9]) { p.rect(x, sol - 25, 2, 25, '#8a88b2'); p.brille(x, sol - 22, 1, 19, accent) }
    p.rect(cx - 11, sol - 29, 23, 5, '#55527c')
    p.rect(cx - 11, sol - 29, 23, 1, '#b4b2d6')
    // Flèche : on monte
    for (let k = 0; k < 3; k++) p.brille(cx - k, sol - 28 + k, 1 + 2 * k, 1, accent)
    p.halo(cx, sol - 8, 26, '#4de8ff', 0.3)
  }
  p.devant(() => {
    p.rect(cx - 9, haut, 1, h - haut, '#a8d8f0')
    p.rect(cx + 9, haut, 1, h - haut, '#6a9ac8')
    p.rect(cx - 6, haut, 1, h - haut, '#ffffff30')
    for (let i = 0; i < b.etages.length; i++) p.rect(cx - 10, plancher(b, i), 21, 2, '#8a88b2')
  })
}

function dessinerToit(p: Pinceau, b: PlanImmeuble, yT: number) {
  const { l, mur } = b
  if (b.toit === 'dalle') return
  if (b.toit === 'libre') {
    // Garde-corps vitré : on voit ce qui se passe derrière
    p.devant(() => {
      p.rect(-3, yT, l + 6, 3, mur.clair)
      p.rect(-3, yT + 3, l + 6, 1, mur.sombre)
      p.rect(-1, yT - 9, l + 2, 9, '#a8d8f026')
      for (let x = -1; x <= l; x += 14) p.rect(x, yT - 10, 1, 10, '#8a88b2')
      p.rect(l, yT - 10, 1, 10, '#8a88b2')
      p.rect(-1, yT - 10, l + 2, 1, '#d8d6ee')
    })
    return
  }
  if (b.toit === 'tuiles') {
    // Toit japonais : pente courbe, rangs de tuiles, coins relevés
    const [tuile, clair, sombre] = ['#4f6a8f', '#7391b8', '#33466a']
    for (let i = 0; i <= 18; i++) {
      const t = i / 18, retrait = Math.round(12 * (1 - t) ** 0.6 * 1.2 - 7 * t ** 2)
      const y = yT - 18 + i
      p.rect(retrait, y, l - 2 * retrait, 1, i % 4 === 3 ? sombre : tuile)
      for (let x = retrait + 2 + ((i >> 2) % 2) * 3; x < l - retrait - 1; x += 6) p.rect(x, y, 1, 1, i % 4 === 0 ? clair : sombre)
    }
    p.rect(12, yT - 20, l - 24, 3, clair)
    p.rect(12, yT - 18, l - 24, 1, sombre)
    p.rect(-8, yT, l + 16, 2, sombre)
    for (const [x, s] of [[-8, -1], [l + 7, 1]] as const) { p.rect(x + (s < 0 ? 0 : -3), yT - 2, 4, 2, clair); p.rect(x + (s < 0 ? -1 : 0), yT - 4, 2, 3, clair) }
    for (const x of [11, l - 14]) p.rect(x, yT - 23, 3, 5, clair)
    p.ombre(0, yT + 2, l, 7, 0.4)
    return
  }
  const poser = (e: PlanImmeuble['equipement'][number]) => {
    const x = e.x
    if (e.type === 'citerne') {
      for (const dx of [2, 9, 16]) p.rect(x + dx, yT - 8, 2, 8, '#5a5678')
      p.rect(x, yT - 25, 20, 18, '#b07a58')
      p.rect(x, yT - 25, 4, 18, '#cc9670')
      p.rect(x + 15, yT - 25, 5, 18, '#835640')
      for (const y of [21, 13]) p.rect(x, yT - y, 20, 1, '#5e3d30')
      p.rect(x - 1, yT - 27, 22, 2, '#6e6a90')
      p.rect(x + 4, yT - 30, 12, 3, '#8d89b4')
    } else if (e.type === 'clim') {
      p.rect(x, yT - 12, 19, 12, '#c3c8de')
      p.rect(x, yT - 12, 19, 1, '#eceefa')
      p.rect(x + 16, yT - 12, 3, 12, '#8a90b0')
      p.piece({ x: x + 3, y: yT - 10, l: 9, h: 9, images: 2, ips: 9 }, (q, i) => {
        q.rect(0, 0, 9, 9, '#4c5274')
        if (i) { q.rect(4, 1, 1, 7, '#9aa0c0'); q.rect(1, 4, 7, 1, '#9aa0c0') } else for (let k = 1; k < 8; k++) { q.rect(k, k, 1, 1, '#9aa0c0'); q.rect(8 - k, k, 1, 1, '#9aa0c0') }
      })
    } else if (e.type === 'antenne') {
      p.rect(x, yT - 33, 1, 33, '#a9afc8')
      p.rect(x - 5, yT - 28, 11, 1, '#a9afc8')
      p.rect(x - 4, yT - 23, 9, 1, '#a9afc8')
      p.piece({ x: x - 1, y: yT - 35, l: 3, h: 3, images: 2, ips: 1 }, (q, i) => {
        q.rect(0, 0, 3, 3, '#8a3048')
        if (i) { q.lueur(0, 0, 3, 3, '#ff4d6d'); q.halo(1, 1, 8, '#ff4d6d', 0.4) }
      })
    } else {
      p.rect(x, yT - 6, 22, 6, '#a5583c')
      p.rect(x, yT - 6, 22, 1, '#cc7a58')
      for (const [dx, hh, c] of [[1, 8, '#3f8a5a'], [7, 12, '#5cae72'], [13, 7, '#3f8a5a'], [17, 10, '#4b9c66']] as const) p.rect(x + dx, yT - 6 - hh, 5, hh, c)
    }
  }
  if (b.toit === 'gradin') {
    // Dernier étage en retrait, avec verrière
    const g = centreGradin(b), y = yT - 27
    p.rect(g.x, y, g.l, 27, mur.base)
    p.rect(g.x, y, 2, 27, mur.clair)
    p.rect(g.x + g.l - 3, y, 3, 27, mur.sombre)
    p.rect(g.x - 3, y - 3, g.l + 6, 3, mur.clair)
    p.rect(g.x - 3, y, g.l + 6, 1, mur.sombre)
    p.ombre(g.x, y + 1, g.l, 3, 0.35)
    p.piece({ x: g.x + 5, y: y + 6, l: g.l - 11, h: 16, vie: 'fenetre' }, (q) => {
      q.rect(0, 0, g.l, 16, '#6a86b0')
      q.rect(0, 0, g.l, 3, '#48608a')
      q.lueur(0, 0, g.l, 16, '#ffd98a')
      q.lueur(0, 12, g.l, 4, '#e0a050')
      for (let x = 9; x < g.l - 11; x += 10) q.rect(x, 0, 1, 16, '#2c2444')
      q.halo(g.l / 2, 8, 28, '#ffcf6e', 0.18)
    })
    poser({ type: 'antenne', x: g.x + g.l + 8 })
  } else if (b.toit === 'terrasse') b.equipement.forEach(poser)
  if (b.toit === 'piste') {
    const cx = Math.round(b.l / 2), lp = Math.min(64, l - 20)
    p.rect(cx - lp / 2 + 4, yT - 2, lp - 8, 2, '#454066')
    p.rect(cx - lp / 2, yT - 4, lp, 2, '#d8d6ee')
    p.rect(cx - lp / 2, yT - 2, lp, 1, '#77739c')
    for (const x of [cx - lp / 2, cx + lp / 2 - 3])
      p.piece({ x, y: yT - 7, l: 3, h: 3, images: 2, ips: 1.5 }, (q, i) => {
        q.rect(0, 0, 3, 3, '#7a6a30')
        if (i) { q.lueur(0, 0, 3, 3, '#ffe27a'); q.halo(1, 1, 12, '#ffb03a', 0.45) }
      })
    poser({ type: 'clim', x: 4 })
    p.devant(() => { p.rect(-3, yT, l + 6, 3, mur.clair); p.rect(-3, yT + 3, l + 6, 1, mur.sombre) })
    return
  }
  // Acrotère : ceux qui marchent sur le toit passent derrière
  p.devant(() => {
    p.rect(-3, yT - 6, l + 6, 8, mur.base)
    p.rect(-3, yT - 6, l + 6, 2, mur.clair)
    p.rect(l - 1, yT - 4, 4, 6, mur.sombre)
    p.rect(-3, yT + 1, l + 6, 1, mur.sombre)
  })
}

/** Auvent rayé au-dessus d'une vitrine. */
export function auvent(p: Pinceau, x: number, y: number, l: number, couleur: string) {
  p.ombre(x + 2, y + 9, l, 6, 0.4)
  p.devant(() => {
    for (let i = 0; i < 7; i++) p.rect(x - Math.floor(i / 2), y + i, l + 2 * Math.floor(i / 2), 1, couleur)
    for (let i = 6; i < l; i += 12) for (let k = 0; k < 7; k++) p.rect(x + i, y + k, 6, 1, '#efe6f4')
    p.rect(x, y, l, 1, '#ffffff')
    for (let i = -3; i < l + 3; i += 6) p.rect(x + i, y + 7, 4, 2, (i + 3) % 12 ? couleur : '#efe6f4')
  })
}
