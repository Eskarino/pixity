import type { Alea } from '@/moteur/hasard'
import type { Geste, Pose, Vue } from '@/moteur/types'
import type { Pinceau } from '@/rendu/pinceau'
import { CHEVEUX, nuance, PEAUX } from './couleurs'

/** Proportions d'un style : tête (largeur, hauteur), cou, buste (largeur, hauteur), jambes. */
interface Proportions { tl: number; th: number; cou: number; bl: number; b: number; j: number }
const PROPORTIONS: Record<string, Proportions> = {
  elances: { tl: 5, th: 5, cou: 1, bl: 6, b: 8, j: 9 },
  detailles: { tl: 6, th: 6, cou: 0, bl: 6, b: 7, j: 7 },
  manga: { tl: 8, th: 7, cou: 0, bl: 6, b: 5, j: 5 },
}
/** Les styles proposés, à déclarer dans `apparence.styles`. Le premier est celui d'origine. */
export const STYLES_PERSONNE = [{ id: 'elances', nom: 'Élancés' }, { id: 'detailles', nom: 'Détaillés' }, { id: 'manga', nom: 'Manga' }]

/** Les poses que `dessinerPersonne` sait dessiner, à déclarer dans `apparence.poses`. */
export const POSES_PERSONNE: Record<string, Pose> = {
  debout: {}, marcher: { images: 4, ips: 6 }, courir: { images: 4, ips: 7 }, assis: { images: 2, ips: 1.5 }, jouer: { images: 2, ips: 5 }, dos: { images: 4, ips: 0.9 }, parler: { images: 8, ips: 2 },
  trinquer: { images: 6, ips: 3 }, fumer: { images: 8, ips: 1.3, si: (moi: Personne) => moi.fumeur }, ecouter: { images: 4, ips: 3 }, admirer: { images: 4, ips: 0.6 },
  banc: { images: 4, ips: 0.5 }, prier: { images: 4, ips: 0.35 },
}
/** Les gestes de l'artisan, tourné vers son ouvrage (`Details.ouvrage` en donne la couleur). */
export const POSES_ARTISAN: Record<string, Pose> = { coudre: { images: 4, ips: 5 }, epingler: { images: 4, ips: 1.6 }, couper: { images: 4, ips: 2.5 }, montrer: { images: 4, ips: 1.2 } }
/** Les gestes de qui vit devant ses écrans. */
export const POSES_BIDOUILLEUR: Record<string, Pose> = { taper: { images: 4, ips: 7 }, souder: { images: 6, ips: 9 }, affale: { images: 4, ips: 1.2 }, cafe: { images: 6, ips: 0.8 } }
/** Lire debout, danser, et dormir dans un lit dont l'oreiller est à gauche. */
export const POSES_CHAMBRE: Record<string, Pose> = { lire: { images: 4, ips: 0.7 }, danser: { images: 4, ips: 4 }, couche: { images: 2, ips: 0.8 } }
/** Entre voisins de comptoir : la durée correspond aux 6 images de la pose. */
export const TRINQUER: Geste = { pose: 'trinquer', duree: 2, toutesLes: 7 }

const HAUTS = ['#e0465f', '#3f7fe0', '#8a5ad6', '#2fae8a', '#e8a23a', '#e4e2ee', '#4a4f78', '#d87aa8', '#6fa8c8', '#7a8a4a']
const BAS = ['#3a4270', '#4a5a90', '#5a4a78', '#35354c', '#7a6a58', '#8890b0']
const NEON = ['#4de8ff', '#ff5ce1', '#5cff9d', '#ffb03a']

/** Tire au sort une personne : corps, tenue, coiffure, accessoires. */
export const tirerPersonne = (a: Alea) => ({
  peau: a.choisir(PEAUX), cheveux: a.choisir(CHEVEUX), haut: a.choisir(HAUTS), dessous: a.choisir(['#f4f2ff', '#35354c', '#ffcf4a', '#e8a0b8']), bas: a.choisir(BAS),
  coiffure: a.selonPoids({ court: 3, epi: 2, carre: 2, long: 2, queue: 2, chignon: 1, afro: 1, crete: 0.6, ras: 0.8 }),
  tenue: a.selonPoids({ tshirt: 2, raye: 1.5, capuche: 2.5, veste: 3, costume: 1.5, manteau: 2, robe: 1.8, yukata: 1.2 }),
  jambes: a.selonPoids({ pantalon: 4, jean: 3, short: 1.5, jupe: 1.5 }),
  tete: a.selonPoids({ rien: 6, casquette: 1.2, bonnet: 1, casque: 1.3, visiere: 0.7 }),
  visage: a.selonPoids({ rien: 5, lunettes: 1.2, masque: 1, barbe: 1 }),
  sac: a.selonPoids({ rien: 4, dos: 1.5, bandouliere: 1.3, courses: 1 }),
  chaussures: a.choisir(['#f4f2ff', '#e0465f', '#2a2436', '#6a4630', '#ffcf4a']), neon: a.choisir(NEON),
  taille: a.choisir([-1, 0, 0, 1]), parapluie: a.choisir(['#e0465f', '#4a8af0', '#ffcf4a', '#b0e0ff', '#5cbf8a', '#3a3a5a']),
  fumeur: a.chance(0.3),
})
export type Personne = ReturnType<typeof tirerPersonne> & Details
/** Ce qui ne se tire pas au sort : à ajouter à la main pour un personnage unique (voir `couturiere.ts`). */
export interface Details {
  /** Boucles d'oreilles, à l'oreille gauche seulement : visibles sur ce profil, et à gauche quand on est vu de dos (demande `apparence.asymetrique`). */
  boucles?: string[]
  /** Mètre ruban autour du cou */
  metre?: string
  /** Couleur du tissu en main dans les poses d'artisan */
  ouvrage?: string
  yeux?: string
  /** Silhouette fine et droite : buste étroit, longues jambes */
  fine?: boolean
  /** Bandes en travers du t-shirt, avec la tenue `large` */
  bandes?: string[]
  /** Semelle et bout des baskets, avec les jambes `large` */
  semelles?: string
}

/** Dessine une personne dans le style de la vue. Pieds à y = 21, milieu à x = 7 (taille conseillée : 14 × 22). */
export function dessinerPersonne(p: Pick<Pinceau, 'rect' | 'brille' | 'ombre'>, m: Personne, { pose, image, marques, style, sens }: Vue) {
  const base = PROPORTIONS[style] ?? PROPORTIONS.elances!, svelte = !!m.fine
  const s = svelte ? { ...base, bl: 4, ...(base.j > 5 && { b: base.b - 1, j: base.j + 1 }) } : base
  if (pose === 'couche') return dormeur(p, m, image)
  const lit = pose === 'lire', danse = pose === 'danser', large = m.jambes === 'large', ample = m.tenue === 'large'
  const marche = pose === 'marcher' || pose === 'courir', court = pose === 'courir'
  const trinque = pose === 'trinquer', admire = pose === 'admirer'
  const coud = pose === 'coudre', epingle = pose === 'epingler', coupe = pose === 'couper', montre = pose === 'montrer'
  const tape = pose === 'taper', soude = pose === 'souder', affale = pose === 'affale', cafe = pose === 'cafe', bureau = coud || tape || affale
  const dos = pose === 'assis' || pose === 'jouer' || pose === 'dos', banc = pose === 'banc', prie = pose === 'prier', assis = pose === 'assis' || trinque || bureau || banc
  const ampleur = marche ? [2, 0, -2, 0][image]! : danse ? [1, 0, -1, 0][image]! : 0
  const j = s.j + (s.j > 5 ? m.taille : 0)
  const hanche = assis ? 15 - (pose === 'assis' ? image : 0) : 21 - j - ((marche || danse) && image % 2 ? 1 : 0) // le corps monte quand les pieds se croisent
  const haut = hanche - s.b, bx = 7 - s.bl / 2, tx = Math.round(7 - s.tl / 2) + (marche && !svelte ? 1 : 0) - (admire ? 1 : 0) + (coud || coupe || tape ? 1 : affale ? 5 : 0)
  const menton = haut - s.cou + (pose === 'ecouter' ? image % 2 : coud || lit ? 1 : affale ? 3 + (image >> 1) : prie ? 1 + (image === 3 ? 1 : 0) : banc && image === 3 ? 1 : 0), ht = menton - s.th
  const costume = m.tenue === 'costume', robe = m.tenue === 'robe', yukata = m.tenue === 'yukata', manteau = m.tenue === 'manteau'
  const tissu = costume ? nuance(m.bas, -0.25) : m.haut, clair = nuance(tissu, 0.28), sombre = nuance(tissu, -0.3)
  const bas = costume ? tissu : m.bas, peauS = nuance(m.peau, -0.22), chv = m.cheveux, chvC = nuance(chv, 0.25), chvS = nuance(chv, -0.3)
  const nues = robe || (!yukata && !costume && !manteau && (m.jambes === 'jupe' || m.jambes === 'short'))
  if (!assis) p.rect(3, 21, 8, 1, '#00000040')

  // --- Jambes : la plus lointaine d'abord, plus sombre
  const jambe = (x: number, d: number, leve: number, loin: boolean) => {
    const pied = 21 - leve, h = pied - hanche, mi = Math.floor(h / 2)
    const c = nues ? (m.jambes === 'jupe' ? nuance(m.bas, -0.1) : m.peau) : bas
    const ton = nuance(c, loin ? -0.3 : 0)
    if (large) {
      // Un jean si large qu'il cache presque les baskets
      // Étroit aux hanches, il s'évase vers le bas.
      const l = svelte ? 3 : 4, g = x + d - (loin || (svelte && !dos && !assis && !marche) ? 0 : 1), blanc = nuance(m.semelles ?? '#f4f2ff', loin ? -0.25 : 0), bk = nuance(m.chaussures, loin ? -0.25 : 0)
      p.rect(svelte ? (loin ? 7 : dos || assis ? x : 5) + Math.trunc(d / 2) : x + Math.trunc(d / 2) - (loin ? 0 : 1), hanche, svelte ? 2 : 4, mi, ton)
      p.rect(g, hanche + mi, l, h - mi - 2, ton)
      p.rect(g + l - 1, hanche + (svelte ? mi : 2), 1, h - (svelte ? mi + 2 : 4), nuance(ton, loin ? -0.15 : -0.3))
      if (!loin) p.rect(g, hanche + (svelte ? mi : 1), 1, h - (svelte ? mi + 2 : 3), nuance(ton, 0.16))
      p.rect(g, pied - 3, l, 1, nuance(ton, 0.3))
      p.rect(g, pied - 2, l, 1, bk); if (!dos) p.rect(g + l - 1, pied - 2, 1, 1, blanc)
      p.rect(g, pied - 1, dos ? l : l + 1, 1, blanc)
      return
    }
    p.rect(x + Math.trunc(d / 2), hanche, 2, mi, ton)
    p.rect(x + d, hanche + mi, 2, h - mi, ton)
    if (!loin && !nues) p.rect(x + d + 1, hanche + mi, 1, h - mi - 1, nuance(c, 0.14))
    if (!nues && m.jambes === 'jean') p.rect(x + d, pied - 2, 2, 1, nuance(c, 0.45)) // revers
    if (nues && m.jambes !== 'jupe') p.rect(x + d, pied - 3, 2, 1, '#f4f2ff') // chaussettes
    const ch = nuance(m.chaussures, loin ? -0.3 : 0)
    p.rect(x + d, pied - 2, 2, 1, ch)
    p.rect(x + d, pied - 1, dos ? 2 : 3, 1, loin ? ch : nuance(m.chaussures, -0.15))
  }
  if (dos || assis) { jambe(bx, 0, 0, false); jambe(bx + s.bl - 2, 0, 0, false) }
  else { jambe(7, -ampleur, image === 1 && marche ? 1 : 0, true); jambe(marche ? 6 : 4, ampleur, image === 3 && marche ? 1 : 0, false) }

  // --- Bras lointain
  const balance = marche ? [-2, 0, 2, 0][image]! * (court ? 1.5 : 1) : 0
  const manches = ample || m.tenue === 'tshirt' || m.tenue === 'raye' || robe ? 'courtes' : 'longues'
  const bras = (x: number, d: number, loin: boolean, h = s.b - 1) => {
    const a = nuance(tissu, loin ? -0.4 : -0.14), chair = nuance(m.peau, loin ? -0.3 : 0), mi = Math.ceil(h / 2), l = loin || svelte ? 1 : 2
    p.rect(x, haut + 1, l, mi, a)
    if (!loin) p.rect(x, haut + 1, 1, mi, sombre)
    p.rect(x + Math.trunc(d / 2), haut + 1 + mi, l, h - mi - 1, manches === 'courtes' ? chair : a)
    if (yukata && !loin) p.rect(x - 1, haut + mi, 3, 3, a)
    p.rect(x + Math.trunc(d / 2) + (d > 0 && !loin ? 1 : 0), haut + h, l, 1, chair)
  }
  if (!dos) bras(bx + s.bl - 1 + (marche ? 1 : 0), -balance, true)

  // --- Sac à dos et longue chevelure passent derrière
  if (!dos && m.sac === 'dos') { p.rect(bx - 2, haut + 1, 3, s.b - 2, nuance(m.neon, -0.55)); p.rect(bx - 2, haut + 1, 3, 1, nuance(m.neon, -0.3)); p.brille(bx - 2, haut + s.b - 3, 1, 1, m.neon) }

  // --- Buste
  const B = (x: number, y: number, l: number, h: number, c: string) => p.rect(bx + x, haut + y, l, h, c)
  B(0, 0, s.bl, s.b, tissu)
  B(0, 1, 1, s.b - 1, sombre)
  B(s.bl - 1, 1, 1, s.b - 2, clair)
  if (ample && svelte) m.bandes?.forEach((c, i) => { B(0, 3 + i, s.bl, 1, c); B(0, 3 + i, 1, 1, nuance(c, -0.3)) })
  else if (ample) {
    // Une taille au-dessus : il déborde sur les côtés et sur les hanches
    const y = hanche + (s.j > 5 && !assis ? 1 : 0) - haut
    B(-1, 1, s.bl + 2, y - 1, tissu); B(-1, 1, 1, y - 1, sombre); B(0, y - 1, s.bl + 1, 1, nuance(tissu, -0.14))
    m.bandes?.forEach((c, i) => { B(-1, 3 + i, s.bl + 2, 1, c); B(-1, 3 + i, 1, 1, nuance(c, -0.3)) })
  }
  if (m.tenue === 'raye') for (let y = 2; y < s.b - 1; y += 2) B(0, y, s.bl, 1, '#f4f2ff')
  if (robe || (nues && m.jambes === 'jupe')) {
    const c = robe ? tissu : m.bas
    p.rect(bx, hanche - 1, s.bl, 1, nuance(c, -0.3))
    p.rect(bx - 1, hanche, s.bl + 2, 2, c)
    p.rect(bx - 1, hanche + 2, s.bl + 2, 1, nuance(c, -0.25))
    p.rect(bx + 1, hanche, 1, 2, nuance(c, 0.25)); p.rect(bx + 4, hanche, 1, 2, nuance(c, -0.2))
  } else if (nues) { p.rect(bx, hanche - 1, s.bl, 1, sombre); p.rect(bx, hanche, s.bl, 2, bas); p.rect(bx + 3, hanche + 1, 1, 1, nuance(bas, -0.4)) }
  else if (!yukata && !manteau && !ample) p.rect(bx, hanche - 1, s.bl, 1, m.tenue === 'capuche' ? sombre : '#2a2436') // ceinture ou bord-côte
  if (manteau || yukata) {
    const h = yukata ? j - 3 : Math.ceil(j / 2), hh = assis ? 3 : h
    p.rect(bx - (marche ? 1 : 0), hanche, s.bl + (marche ? 1 : 0), hh, tissu)
    p.rect(bx - (marche ? 1 : 0), hanche, 1, hh, sombre)
    p.rect(bx, hanche + hh - 1, s.bl, 1, sombre)
    if (!dos) p.rect(bx + 4, hanche, 1, hh, sombre)
    if (yukata) { p.rect(bx, hanche - 3, s.bl, 2, m.neon); p.rect(bx, hanche - 1, s.bl, 1, nuance(m.neon, -0.4)); for (const [x, y] of [[1, 1], [3, 3], [2, 5]]) if (y! < hh - 1) p.rect(bx + x!, hanche + y!, 1, 1, nuance(tissu, 0.55)); if (dos) p.rect(bx + 1, hanche - 4, s.bl - 2, 4, nuance(m.neon, 0.2)) }
  }
  if (!dos) {
    if (ample) B(svelte ? 2 : 3, 0, svelte ? 1 : 2, 1, m.peau)
    if (m.tenue === 'tshirt') { B(3, 2, 2, 2, nuance(tissu, 0.6)); B(3, 0, 2, 1, m.peau) }
    if (m.tenue === 'capuche') { B(-1, 0, 2, 2, sombre); B(3, 1, 1, 2, '#f4f2ff'); B(2, s.b - 3, 3, 2, sombre) }
    if (m.tenue === 'veste') { B(3, 0, 2, s.b - 1, m.dessous); B(2, 0, 1, s.b - 1, sombre); p.brille(bx + s.bl - 1, haut + 2, 1, 2, m.neon) }
    if (manteau) { B(3, 0, 2, 2, m.dessous); B(4, 2, 1, s.b - 2, sombre); B(2, 3, 1, 1, clair); B(2, 5, 1, 1, clair) }
    if (costume) { B(3, 0, 2, 3, '#f4f2ff'); B(4, 0, 1, Math.min(4, s.b - 2), '#e0465f') }
    if (yukata) { B(3, 0, 2, 1, m.peau); B(2, 0, 1, 2, '#f4f2ff'); B(3, 1, 1, 2, '#f4f2ff') }
  } else {
    if (m.tenue === 'capuche') B(1, 0, s.bl - 2, 3, sombre)
    else if (!yukata) B(s.bl / 2, 1, 1, s.b - 2, nuance(tissu, -0.12))
    if (m.tenue === 'veste') p.brille(bx + 1, haut + 3, s.bl - 2, 1, m.neon)
    if (m.sac === 'dos') { const c = nuance(m.neon, -0.55); B(1, 1, s.bl - 2, s.b - 2, c); B(1, 1, s.bl - 2, 1, nuance(m.neon, -0.3)); B(2, s.b - 3, s.bl - 4, 1, nuance(c, -0.4)) }
  }
  if (m.sac === 'bandouliere') { for (let i = 0; i < s.b - 1; i++) B(Math.round(((s.bl - 1) * (s.b - 2 - i)) / (s.b - 2)), i, 1, 1, '#4a3428'); p.rect(bx - 1, hanche - 2, 3, 3, '#7a5238'); p.rect(bx - 1, hanche - 2, 3, 1, '#a87850') }

  // --- Bras proche
  const parapluie = marques.has('parapluie') && !dos && !trinque, parle = pose === 'parler' && image < 4
  const fume = pose === 'fumer' && !parapluie, epaule = bx + 2, manche = nuance(tissu, -0.14)
  if (dos) {
    const leveD = pose === 'dos' ? (image === 1 ? 3 : 0) : pose === 'jouer' ? 1 + image : assis ? image : 0
    for (const [x, l] of [[bx - 1, pose === 'jouer' ? 2 - image : 0], [bx + s.bl, leveD]] as const) {
      p.rect(x, haut + 1 - l, 1, s.b - 2, manches === 'courtes' ? m.peau : sombre)
      p.rect(x, haut + 1, 1, 2, sombre)
      p.rect(x, l ? haut - l : haut + s.b - 2, 1, 1, m.peau)
    }
  } else if (parapluie || (parle && image % 2)) {
    p.rect(bx + 2, haut + 2, 2, 2, sombre); p.rect(bx + 3, haut + 3, 4, 2, nuance(tissu, -0.14)); p.rect(bx + 7, haut + 1, 1 + (parapluie ? 1 : 0), 2, m.peau)
  } else if (lit) {
    // Un livre ouvert à hauteur des yeux ; une page se tourne
    p.rect(epaule, haut + 2, 2, 2, sombre); p.rect(epaule + 1, haut + 3, 3, 2, manches === 'courtes' ? m.peau : manche); p.rect(epaule + 4, haut + 3, 2, 1, m.peau)
    p.rect(epaule + 5, haut - 1, 4, 5, m.ouvrage ?? m.neon); p.rect(epaule + 5, haut - 1, 1, 5, '#fff6e0'); if (image === 3) p.rect(epaule + 4, haut - 2, 1, 4, '#fff6e0')
  } else if (danse) {
    // Un bras en l'air, puis l'autre ; entre les deux, les coudes au corps
    const chair = manches === 'courtes' ? m.peau : manche
    if (image % 2) { p.rect(epaule, haut + 1, 2, 3, sombre); p.rect(epaule + 1, haut + 4, 4, 1, chair); p.rect(epaule + 5, haut + 3, 1, 1, m.peau) }
    else for (let k = 0; k < 6; k++) p.rect(image ? bx - 1 - (k >> 1) : bx + s.bl + (k >> 1), haut + 1 - k, 2, 1, k < 2 ? sombre : k < 5 ? chair : m.peau)
  } else if (trinque) {
    // Le verre se lève, touche celui du voisin, puis on boit.
    const boit = image === 4, leve = [2, 0, 0, 0, 0, 3][image]!, vx = boit ? tx + s.tl : 12, vy = boit ? menton - 3 : haut + leve - 2
    p.rect(epaule, haut + 2, 2, 2, sombre); p.rect(epaule + 1, haut + 2 + (leve >> 1), boit ? 4 : 11 - epaule, 2, manche)
    p.rect(vx - 1, vy + 3, 2, 2, m.peau)
    p.brille(vx, vy, 3, 4, '#d8f0ff'); p.brille(vx, vy + 1, 3, 2, m.neon)
    if (image === 2) for (const [x, y] of [[14, -3], [15, -5], [12, -5], [15, -1]]) p.brille(x!, haut + y!, 1, 1, '#fff6c8')
  } else if (fume) {
    const bouche = image < 2, by = menton - 2, mx = tx + s.tl
    if (bouche) { p.rect(epaule, haut + 2, 2, 3, sombre); p.rect(epaule + 1, haut + 3, 4, 2, manche); p.rect(mx, by + 1, 1, haut + 3 - by, m.peau); p.rect(mx, by, 2, 1, '#f4f2ff'); p.brille(mx + 2, by, 1, 1, '#ff7a3a') }
    else { bras(bx + 1, 2, false); p.rect(bx + 4, haut + s.b - 1, 2, 1, '#f4f2ff'); p.brille(bx + 6, haut + s.b - 1, 1, 1, '#e0562a') }
    // Elle souffle, et la fumée s'effiloche.
    if (image >= 2 && image < 6) { const k = image - 2; p.rect(mx + 1 + k * 2, by - k * 2, 2 + (k >> 1), 1 + (k ? 1 : 0), ['#e4e2eee0', '#e4e2eeb0', '#e4e2ee80', '#e4e2ee48'][k]!) }
  } else if (coud) {
    // Les mains poussent le tissu sous l'aiguille : la table est à y = 12, quel que soit le style.
    const t = m.ouvrage ?? m.neon, d = image % 2
    p.rect(epaule, haut + 2, 2, 2, sombre); p.rect(epaule + 1, Math.min(haut + 3, 10), 6, 2, manche)
    p.rect(epaule + 7, 10 + d, 2, 1, m.peau)
    p.rect(12, 11, 8, 1, t); p.rect(12 + image, 11, 1, 1, nuance(t, 0.5)); p.rect(12, 12, 2, 3 + d, nuance(t, -0.25))
  } else if (tape) {
    // Le clavier est à y = 12, comme la table de couture.
    p.rect(epaule, haut + 2, 2, 2, sombre); p.rect(epaule + 1, Math.min(haut + 3, 10), 4, 2, manche)
    p.rect(epaule + 5, 10, 3, 1, m.peau); p.rect(epaule + 8, 10 + (image % 2), 1, 1, m.peau); p.rect(epaule + 6, 11 - (image % 2), 1, 1, m.peau)
  } else if (affale) {
    // Les bras sous la tête, et le sommeil qui s'envole
    p.rect(epaule, Math.min(haut + 3, 10), 10, 2, manche); p.rect(epaule + 6, 11, 5, 1, m.peau)
    const zx = 16 + (image % 2), zy = haut - 5 - image * 2
    p.brille(zx, zy, 4, 1, '#c8f4ff'); p.brille(zx + 2, zy + 1, 1, 1, '#c8f4ff'); p.brille(zx + 1, zy + 2, 1, 1, '#c8f4ff'); p.brille(zx, zy + 3, 4, 1, '#c8f4ff')
  } else if (prie) {
    // Les mains jointes devant soi, la tête baissée
    p.rect(epaule, haut + 2, 2, 3, sombre); p.rect(epaule + 1, haut + 4, 4, 2, manche); p.rect(epaule + 5, haut + 2, 1, 3, m.peau)
  } else if (soude) {
    const y = haut + 4 + (image >> 1) % 2, x = epaule + 9
    p.rect(epaule, haut + 2, 2, 2, sombre); p.rect(epaule + 1, haut + 3, 2, 2, manche); p.rect(epaule + 3, y, 3, 1, m.peau); p.rect(epaule + 6, y, 3, 1, '#a9afc8')
    if (image !== 3) {
      p.brille(x, y, 1, 1, '#ffffff')
      for (const [dx, dy] of [[[1, -2], [2, 1], [-1, -1]], [[2, -3], [3, 0], [0, 2]], [[1, 1], [3, -2], [-1, -3]]][image % 3]!) p.brille(x + dx!, y + dy!, 1, 1, dx! > 1 ? '#ffb03a' : '#fff6a0')
    }
  } else if (cafe) {
    const boit = image === 4, cy = boit ? menton - 2 : haut + 3, cx = boit ? tx + s.tl : epaule + 5
    p.rect(epaule, haut + 2, 2, 2, sombre); p.rect(epaule + 1, haut + 3, 2, 2, manche); p.rect(epaule + 3, boit ? haut + 2 : haut + 4, boit ? 3 : 2, 1, m.peau)
    p.rect(cx, cy, 3, 3, '#f4f2ff'); p.rect(cx, cy + 1, 3, 1, '#5cff9d')
    if (!boit) p.rect(cx + 1 - (image % 2), cy - 2 - (image % 2), 1, 1, '#e4e2ee90')
  } else if (epingle) {
    const y = haut + [1, 3, 2, 4][image]!
    p.rect(epaule, haut + 2, 2, 2, sombre); p.rect(epaule + 1, Math.round((haut + 2 + y) / 2), 3, 2, manche); p.rect(epaule + 4, y, 3, 2, manche); p.rect(epaule + 7, y, 1, 2, m.peau)
    p.brille(epaule + 8, y, 1, 1, '#ffffff')
  } else if (coupe) {
    const x = epaule + 6 + (image >> 1), y = haut + 5, o = image % 2
    p.rect(epaule, haut + 2, 2, 2, sombre); p.rect(epaule + 1, haut + 3, 4, 2, manche); p.rect(x - 1, y - 1, 2, 2, m.peau)
    p.brille(x + 1, y - o, 3, 1, '#e8f0ff'); p.brille(x + 1, y + 1, 3, 1, '#b8c4e0')
  } else if (montre) {
    // L'ouvrage tenu à bout de bras, qui ondule
    const t = m.ouvrage ?? m.neon, v = image % 2
    p.rect(epaule, haut + 1, 2, 2, sombre); p.rect(epaule + 1, haut + 1, 5, 2, manche); p.rect(epaule + 6, haut, 1, 2, m.peau)
    p.rect(epaule + 7, haut - 1, 8, 2, t); p.rect(epaule + 8, haut + 1, 6, 3, t); p.rect(epaule + 7 + v, haut + 4, 7, 4, t)
    p.rect(epaule + 8, haut + 3, 6, 1, nuance(t, 0.45)); p.rect(epaule + 9 + v, haut + 4, 1, 4, nuance(t, -0.25)); p.rect(epaule + 12 + v, haut + 4, 1, 4, nuance(t, -0.25))
  } else if (admire && image % 4 === 1) {
    // Le doigt vers le ciel
    p.rect(epaule, haut + 1, 2, 2, sombre); for (let k = 0; k < 4; k++) p.rect(bx + 3 + k, haut + 1 - k, 2, 2, manche); p.rect(bx + 7, haut - 4, 1, 2, m.peau)
  } else if (pose === 'ecouter' && image > 1) { p.rect(epaule, haut + 2, 2, 2, sombre); p.rect(epaule + 1, haut + 3, image === 2 ? 3 : 4, 2, manche); p.rect(bx + (image === 2 ? 6 : 7), haut + 2, 1, 2, m.peau) }
  else if (parle) { p.rect(bx + 2, haut + 2, 2, 3, sombre); p.rect(bx + 3, haut + 4, 3, 1, nuance(tissu, -0.14)); p.rect(bx + 6, haut + 4, 1, 1, m.peau) }
  else {
    bras(bx + 1, balance, false)
    if (m.sac === 'courses') { const x = bx + 1 + Math.trunc(balance / 2); p.rect(x, hanche, 1, 1, '#d8d8ea'); p.rect(x - 1, hanche + 1, 4, 4, '#f4f2ff'); p.rect(x - 1, hanche + 2, 4, 1, m.neon); p.rect(x - 1, hanche + 4, 4, 1, '#b8b4d0') }
  }

  // --- Tête
  const T = (x: number, y: number, l: number, h: number, c: string) => p.rect(tx + x, ht + y, l, h, c)
  const { tl, th } = s, grand = tl > 6
  if (s.cou) p.rect(6, menton, 2, s.cou, peauS)
  const longs = m.coiffure === 'long', tombe = longs ? th + 3 : m.coiffure === 'carre' ? th : 0
  if (tombe && !dos) { T(-1, 1, svelte ? 2 : 3, tombe, chvS); T(-1, 1, 1, tombe - 1, chv) }
  if (m.coiffure === 'queue') { T(dos ? tl / 2 - 1 : -2, dos ? 2 : 1, 2, 1, m.neon); if (!dos) { T(-3, 2, 2, th - 1, chv); T(-3, 2, 1, th - 2, chvC) } }
  if (m.coiffure === 'soleil') {
    // Tirés devant, attachés, puis une explosion de boucles : un demi-soleil derrière la tête
    const r = Math.round(th * 0.6) + 2, cx = dos ? tl / 2 : 1, cy = 1
    for (let y = -r; y <= r; y++) for (let x = -r; x <= (dos ? r : 0); x++) {
      const d = Math.hypot(x, y), a = Math.atan2(y, x), rayon = r - 0.5 + Math.sin(a * 8 + (image % 2) * 0.6) * 0.8
      if (d > rayon) continue
      // Chaque boucle : un reflet en haut à gauche, un creux en bas à droite
      const bx3 = (x + 30 + (Math.floor((y + 30) / 3) % 2)) % 3, by3 = (y + 30) % 3
      T(cx + x, cy + y, 1, 1, bx3 === 2 && by3 === 2 ? chvS : bx3 === 0 && by3 === 0 ? chvC : chv)
    }
  }
  if (m.coiffure === 'afro') { T(-1, -2, tl + 2, th, chv); T(0, -3, tl, 1, chv); T(1, -2, 3, 1, chvC) }
  T(0, 0, tl, th, m.peau)
  if (dos) {
    if (m.coiffure === 'ras') T(0, -1, tl, th - 1, chvS)
    else {
      T(0, -1, tl, th + (tombe ? 1 : 0), chv)
      if (longs) T(0, th, tl, 3, chv)
      T(1, 0, 2, 1, chvC); T(0, 2, 1, th - 3, chvS); T(tl - 1, 2, 1, th - 3, chvS)
      if (longs) { T(2, 3, 1, th - 1, chvS); T(tl - 2, 3, 1, th, chvS) }
      if (m.coiffure === 'queue') { T(tl / 2 - 1, 1, 2, 1, m.neon); T(tl / 2 - 1, 2, 2, th + 1, chvC) }
    }
    if (!tombe) T(1, th - 1, tl - 2, 1, peauS)
  } else {
    // Ombre de la mâchoire, oreille, yeux, joue
    T(0, th - 1, tl, 1, m.yeux ? nuance(m.peau, -0.08) : peauS)
    const yo = (grand ? 3 : 2) - (admire ? 1 : 0), xo = tl - 2
    const oeil = m.yeux ?? '#241c2c'
    if (grand) { T(xo, yo, 1, 2, oeil); T(xo - 3, yo, 1, 2, oeil); T(xo + 1, yo + 2, 1, 1, '#e88a8a'); T(xo - 4, yo + 2, 1, 1, '#e88a8a') }
    else { T(xo, yo, 1, 1, oeil); T(xo - 2, yo, 1, 1, oeil); T(xo + 1, yo + 1, 1, 1, nuance(m.peau, 0.2)) }
    if (parle && image % 2) T(xo - 1, th - 2, 1, 1, '#8a3040')
    if (m.visage === 'masque') { T(xo - 2, yo + (grand ? 2 : 1), 4, 2, '#f4f2ff'); T(xo - 2, yo + (grand ? 3 : 2), 4, 1, '#c4c0dc') }
    if (m.visage === 'barbe') { T(xo - 2, th - 2, 4, 2, chvS); T(xo, th - 2, 1, 1, peauS) }
    if (m.visage === 'lunettes') { T(1, yo, tl - 1, 1, oeil); T(xo, yo, 1, 1, '#a8e4ff'); T(xo - 2 - (grand ? 1 : 0), yo, 1, 1, '#a8e4ff') }
    // Cheveux
    if (m.coiffure === 'ras') { T(0, -1, tl - 1, 1, chvS); T(0, 0, 2, 2, chvS) }
    else {
      T(0, -1, tl, 2, chv); T(0, 1, 2, tombe ? th - 1 : 2, chv); T(1, -1, 3, 1, chvC)
      if (tombe) T(1, 2, 1, th - 2, chvS)
      else T(1, yo + 1, 1, 1, peauS) // oreille
      if (m.coiffure === 'soleil') { T(0, 1, 1, 2, chvS); T(1, 1, 1, 1, chvC) }
      if (m.coiffure === 'court') T(tl - 1, 1, 1, 1, chv)
      if (m.coiffure === 'epi') { T(0, -2, 1, 1, chv); T(2, -2, 2, 1, chv); T(tl - 1, -2, 1, 1, chvC); T(-1, 0, 1, 2, chv); T(tl - 3, 1, 1, 1, chv) }
      if (m.coiffure === 'carre' || longs) T(tl - 3, 1, 3, 1, chv)
    }
  }
  if (marques.has('lunettes') && !dos) {
    const y = (grand ? 3 : 2) - (admire ? 1 : 0), noir = '#14101e'
    T(1, y, tl - 1, 1, noir); T(tl - 3, y + 1, 3, 1, noir); if (grand) T(tl - 7, y + 1, 3, 1, noir)
    T(tl - 1, y, 1, 1, '#8a7ac0')
  }
  if (m.metre) { p.rect(bx + 1, haut, s.bl - 2, 1, m.metre); if (!dos) { p.rect(bx + 1, haut + 1, 1, 4, m.metre); p.rect(bx + 4, haut + 1, 1, 3, m.metre); p.rect(bx + 1, haut + 2, 1, 1, '#5a4a20') } }
  // Tourné à gauche, c'est son profil gauche que l'on voit.
  if (m.boucles && sens === -1 && !dos) m.boucles.forEach((c, i) => p.brille(tx + (i % 3 === 2 ? 0 : 1), ht + (grand ? 3 : 2) + i, 1, 1, c))
  // De dos, l'oreille gauche est à gauche de l'écran, même quand l'image est retournée.
  if (m.boucles && dos) m.boucles.forEach((c, i) => p.brille(sens === -1 ? tx + tl : tx - 1, ht + (grand ? 3 : 2) + i, 1, 1, c))
  if (m.coiffure === 'chignon') { T(dos ? tl / 2 - 1 : 0, -4, 3, 3, chv); T(dos ? tl / 2 : 1, -4, 1, 1, chvC) }
  if (m.coiffure === 'crete') { T(dos ? tl / 2 - 1 : 0, -4, dos ? 2 : tl - 1, 3, m.neon); T(dos ? tl / 2 - 1 : 1, -5, dos ? 1 : tl - 3, 1, nuance(m.neon, 0.4)) }

  // --- Couvre-chef
  const haute = m.coiffure === 'crete' || m.coiffure === 'afro' || m.coiffure === 'chignon'
  if (!haute) {
    if (m.tete === 'casquette') { T(0, -2, tl, 3, m.neon); T(0, 0, tl, 1, nuance(m.neon, -0.35)); T(1, -2, 2, 1, nuance(m.neon, 0.4)); if (!dos) T(tl - 1, 0, 3, 1, nuance(m.neon, -0.2)) }
    if (m.tete === 'bonnet') { T(0, -2, tl, 2, m.haut); T(1, -3, tl - 2, 1, m.haut); T(0, 0, tl, 1, nuance(m.haut, 0.4)); T(Math.floor(tl / 2) - 1, -4, 2, 1, '#f4f2ff') }
  }
  if (m.tete === 'casque') { T(1, -2 - (m.coiffure === 'afro' ? 2 : 0), tl - 2, 1, '#e4e2ee'); if (dos) { T(-1, 1, 1, 3, '#e4e2ee'); T(tl, 1, 1, 3, '#e4e2ee') } else { T(0, -1, 1, 2, '#e4e2ee'); p.rect(tx, ht + 1, 2, 3, '#4a4868'); p.brille(tx, ht + 2, 1, 1, m.neon) } }
  if (m.tete === 'visiere' && !dos) { p.brille(tx + 2, ht + (grand ? 3 : 2), tl - 2, grand ? 2 : 1, m.neon); T(0, grand ? 3 : 2, 2, 1, '#4a4868') }

  if (parapluie) {
    const y = ht - 5, x = 6
    p.rect(x + 7, y, 1, haut + 2 - y, '#d8d8ea')
    p.rect(x + 3, y - 3, 8, 1, m.parapluie); p.rect(x, y - 2, 15, 2, m.parapluie); p.rect(x - 2, y, 19, 2, m.parapluie)
    for (const k of [0, 5, 10, 15]) p.rect(x - 2 + k, y + 2, 2, 1, m.parapluie)
    p.rect(x + 4, y - 2, 4, 1, nuance(m.parapluie, 0.5)); p.ombre(x + 11, y - 1, 6, 3, 0.25)
  }
  if (parle) {
    const by = parapluie ? ht - 19 : ht - 13
    p.brille(2, by, 11, 6, '#f4f2ff'); p.brille(3, by - 1, 9, 8, '#f4f2ff'); p.brille(6, by + 7, 2, 1, '#f4f2ff')
    for (let i = 0; i < Math.min(3, image + 1); i++) p.brille(4 + i * 3, by + 2, 1, 2, '#4a3f8a')
  }
}

/** Au lit, sous la couette, dont la couleur est celle de l'`ouvrage`. */
function dormeur(p: Pick<Pinceau, 'rect' | 'brille' | 'ombre'>, m: Personne, image: number) {
  const chvS = nuance(m.cheveux, -0.3), c = m.ouvrage ?? m.neon
  p.rect(1, 8, 6, 5, m.cheveux); p.rect(0, 10, 3, 5, chvS); p.rect(1, 8, 4, 1, nuance(m.cheveux, 0.25))
  p.rect(4, 9, 3, 4, m.peau); p.rect(5, 11, 2, 1, nuance(m.peau, -0.45))
  // La couette se soulève doucement
  p.rect(7, 11 - image, 14, 6 + image, c); p.rect(7, 11 - image, 14, 1, nuance(c, 0.35)); p.rect(7, 11 - image, 2, 6 + image, '#f4f2ff')
  const zx = 8 + image * 2, zy = 3 - image * 2
  p.brille(zx, zy, 4, 1, '#c8f4ff'); p.brille(zx + 2, zy + 1, 1, 1, '#c8f4ff'); p.brille(zx + 1, zy + 2, 1, 1, '#c8f4ff'); p.brille(zx, zy + 3, 4, 1, '#c8f4ff')
}
