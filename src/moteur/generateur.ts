import { Ambiance } from './ambiance'
import { Alea, hacher } from './hasard'
import { Monde, PAS } from './monde'
import { GALERIE, SOL, type DefTruc, type Zone } from './types'

const ECRAN = 500
/** Longueur de la ville avant qu'elle ne boucle, en pixels : 26 immeubles environ. */
export const LONGUEUR = 3300

/**
 * Tirage par concours : chaque candidat reçoit une note qui ne dépend que de lui.
 * Ajouter un truc ne change donc que les parcelles qu'il remporte.
 */
function concours(graine: number, cle: string, candidats: DefTruc[]): DefTruc | undefined {
  let gagnant: DefTruc | undefined, min = Infinity
  for (const t of candidats) {
    const u = (hacher(graine, cle, t.id) + 1) / 4294967297
    const note = -Math.log(u) / Math.max(1e-6, t.apparition.frequence)
    if (note < min) { min = note; gagnant = t }
  }
  return gagnant
}

/** Combien de galeries : aucune, par endroits, ou presque partout. */
export type Galeries = 'aucune' | 'quelques' | 'beaucoup'
interface Parcelle { x: number; l: number }

/** Nombre d'étages qu'on peut avoir au-dessus d'une galerie du 1er, puis du 2e niveau : la ville tient dans l'image. */
const ETAGES_MAX = [Infinity, 3, 2]

/**
 * Relief de la ville : pour chaque parcelle, combien de galeries superposées (0 à 2).
 * On ne monte et ne descend que d'un niveau à la fois, y compris là où la ville boucle.
 */
export function relief(graine: number, n: number, galeries: Galeries): number[] {
  if (galeries === 'aucune') return Array(n).fill(0)
  const alea = new Alea(graine, 'relief'), partout = galeries === 'beaucoup'
  const niveaux: number[] = []
  for (let niveau = 0, avant = 0; niveaux.length < n; ) {
    const [min, max] = niveau === 0 ? (partout ? [1, 1] : [2, 3]) : niveau === 2 ? (partout ? [2, 4] : [2, 3]) : avant === 0 ? [2, 3] : [1, 2]
    for (let l = alea.entier(min!, max!); l > 0; l--) niveaux.push(niveau)
    const suivant = niveau === 1 ? (alea.chance(partout ? 0.75 : 0.4) ? 2 : 0) : 1
    avant = niveau
    niveau = suivant
  }
  // La ville commence au rez-de-chaussée : on y redescend à temps.
  return niveaux.slice(0, n).map((v, i) => Math.min(v, n - i))
}

/** Suites de parcelles qui atteignent ce niveau : [première, dernière]. */
function suites(niveaux: number[], niveau: number): [number, number][] {
  const liste: [number, number][] = []
  niveaux.forEach((v, i) => {
    if (v < niveau) return
    if (i && niveaux[i - 1]! >= niveau) liste.at(-1)![1] = i
    else liste.push([i, i])
  })
  return liste
}

/** Qui s'installe sur quel toit. Ne dépend pas des galeries : le bâtiment choisi est toujours celui du haut. */
function surLesToits(m: Monde, trucs: DefTruc[], parcelles: number): Map<number, DefTruc> {
  const pris = new Map<number, DefTruc>()
  for (const t of trucs) {
    if (!t.apparition.ou.includes('toit-libre')) continue
    const note = (i: number) => hacher(m.graine, 'toit', t.id, i)
    const libres = Array.from({ length: parcelles }, (_, i) => i).filter((i) => !pris.has(i)).sort((a, b) => note(a) - note(b))
    for (const i of libres.slice(0, nombre(m, t))) pris.set(i, t)
  }
  return pris
}

/** Parcelles promises aux bâtiments garantis (`min`). Ne dépend pas des galeries : là où il y en a, il est posé sur la plus haute. */
function promesses(graine: number, batiments: DefTruc[], parcelles: Parcelle[]): Map<number, DefTruc> {
  const pris = new Map<number, DefTruc>()
  for (const t of batiments) {
    const [min, max] = t.apparition.largeur ?? [0, Infinity], note = (i: number) => hacher(graine, 'promesse', t.id, i)
    const libres = parcelles.map((_, i) => i).filter((i) => !pris.has(i) && parcelles[i]!.l >= min && parcelles[i]!.l <= max)
    for (const i of libres.sort((a, b) => note(a) - note(b)).slice(0, t.apparition.min ?? 0)) pris.set(i, t)
  }
  return pris
}

/** Une parcelle à attribuer, à un certain niveau : qui peut la prendre, et qui y est déjà promis. */
interface Lot { cle: string; candidats: DefTruc[]; garanti?: DefTruc; dessous?: DefTruc }
type Tirage = (cle: string, candidats: DefTruc[]) => DefTruc | undefined

/**
 * Attribue une rangée de parcelles, qui fait le tour de la ville, sans mettre deux fois le même bâtiment côte à côte.
 * Chacune tire d'abord son préféré sans regarder les autres. Dans une suite d'identiques, une sur deux prend alors
 * son choix suivant : une parcelle ne dépend donc que de ses voisines. Un lot absent (trou, rue sans galerie) n'est voisin de personne.
 */
function attribuer(lots: (Lot | undefined)[], tirer: Tirage): (DefTruc | undefined)[] {
  const n = lots.length, choix = lots.map((l) => l && (l.garanti ?? tirer(l.cle, l.candidats.filter((t) => t !== l.dessous))))
  const cede = lots.map(() => false)
  for (let i = 1; i < n; i++) cede[i] = !!choix[i] && choix[i] === choix[i - 1] && !cede[i - 1] && !lots[i]!.garanti
  if (n > 1 && choix[n - 1] && choix[n - 1] === choix[0] && !lots[n - 1]!.garanti) cede[n - 1] = true
  lots.forEach((l, i) => {
    if (!l || !cede[i]) return
    const evites = [l.dessous, choix[(i + n - 1) % n], choix[(i + 1) % n], choix[i]]
    choix[i] = tirer(l.cle, l.candidats.filter((t) => !evites.includes(t))) ?? choix[i]
  })
  return choix
}

/** Les bâtiments hors galerie sont les mêmes quel que soit le réglage `galeries`. */
export function genererVille(graine: number, trucs: DefTruc[], ambiance: Ambiance, galeries: Galeries = 'aucune', foule = 1): Monde {
  // 1. Les parcelles : elles ne dépendent que de la graine.
  const alea = new Alea(graine, 'parcelles')
  const parcelles: Parcelle[] = []
  let x = 6
  while (x < LONGUEUR) {
    const l = alea.entier(96, 144)
    parcelles.push({ x, l })
    x += l + (alea.chance(0.3) ? alea.entier(16, 28) : 3)
  }
  const m = new Monde(graine, x, ambiance)

  // 2. Un bâtiment par parcelle, et d'autres par-dessus là où courent des galeries.
  const batiments = trucs.filter((t) => t.categorie === 'batiment' && t.apparition.ou.includes('rue'))
  const superposables = batiments.filter((t) => t.apparition.superposable)
  const promis = promesses(graine, batiments, parcelles)
  const passe = (t: DefTruc, p: Parcelle, locataire?: DefTruc) => {
    const [min, max] = t.apparition.largeur ?? [0, Infinity]
    return p.l >= min && p.l <= max && (!locataire || !!t.toitLibre)
  }
  const compte = new Map<DefTruc, number>()
  for (const t of promis.values()) compte.set(t, (compte.get(t) ?? 0) + 1)
  const tirer: Tirage = (cle, candidats) => {
    const t = concours(graine, cle, candidats.filter((t) => (compte.get(t) ?? 0) < (t.apparition.max ?? Infinity)))
    if (t) compte.set(t, (compte.get(t) ?? 0) + 1)
    return t
  }
  const batir = (cle: string, p: Parcelle, t: DefTruc | undefined, r: { y?: number; socle?: boolean; etagesMax?: number } = {}, locataire?: DefTruc) => {
    if (!t) return
    const e = m.ajouter(t, cle, { x: p.x, largeur: p.l, zone: 'rue', ...r, toitLibre: !!locataire })
    const toit = locataire && t.toitLibre!(e.moi)
    if (toit) m.ajouter(locataire, cle, { x: e.x + toit.x, y: e.y - e.taille.h + toit.y, z: 0.5, largeur: toit.l, zone: 'toit-libre' })
  }
  const locataires = surLesToits(m, trucs, parcelles.length)
  const passerelles = trucs.filter((t) => t.apparition.ou.includes('galerie'))
  const liaisons = trucs.filter((t) => t.apparition.ou.includes('liaison'))
  const niveaux = relief(graine, parcelles.length, passerelles.length && superposables.length ? galeries : 'aucune')
  // Une longue galerie laisse une parcelle ouverte, où passe un ascenseur : au milieu du plateau le plus haut.
  const ouvertes = new Set<number>()
  if (liaisons.length) for (const [a, b] of suites(niveaux, 1)) {
    const milieux = niveaux.map((_, i) => i).filter((i) => i > a && i < b && !locataires.has(i) && !promis.has(i) && niveaux[i - 1] === niveaux[i] && niveaux[i + 1] === niveaux[i])
    if (milieux.length) ouvertes.add(milieux.reduce((x, y) => (niveaux[y]! > niveaux[x]! ? y : x)))
  }
  // Qui va où. La rue d'abord, comme s'il n'y avait aucune galerie ; puis chaque niveau, posé sur celui du dessous.
  const cleDe = (i: number, k: number) => (k ? `galerie${i}${k > 1 ? `-${k}` : ''}` : `parcelle${i}`)
  const rue = attribuer(parcelles.map((p, i) => ({ cle: cleDe(i, 0), candidats: batiments.filter((t) => passe(t, p, locataires.get(i))), garanti: promis.get(i) })), tirer)
  const etages = [rue]
  // Sous une galerie, celui qui ne peut pas la porter, ou qui était promis au sommet, laisse sa place.
  niveaux.forEach((haut, i) => {
    if (!haut || (rue[i]?.apparition.superposable && !promis.has(i))) return
    const n = rue.length, voisins = [rue[(i + n - 1) % n], rue[(i + 1) % n]], possibles = superposables.filter((t) => passe(t, parcelles[i]!))
    rue[i] = tirer(cleDe(i, 0), possibles.filter((t) => !voisins.includes(t))) ?? tirer(cleDe(i, 0), possibles)
  })
  for (const k of [1, 2]) etages.push(attribuer(parcelles.map((p, i) => {
    const haut = niveaux[i]!
    if (haut < k || ouvertes.has(i)) return
    const sommet = k === haut
    return { cle: cleDe(i, k), candidats: superposables.filter((t) => passe(t, p, sommet ? locataires.get(i) : undefined)), garanti: sommet ? promis.get(i) : undefined, dessous: etages[k - 1]![i] }
  }), tirer))
  parcelles.forEach((p, i) => {
    const haut = niveaux[i]!
    if (ouvertes.has(i)) {
      m.ajouter(concours(graine, `liaison${i}`, liaisons)!, `parcelle${i}`, { x: p.x, largeur: p.l, hauteur: haut * GALERIE, zone: 'liaison' })
      return
    }
    for (let k = 0; k <= haut; k++)
      batir(cleDe(i, k), p, etages[k]![i], !haut ? {} : { y: SOL - k * GALERIE, ...(k < haut ? { socle: true } : { etagesMax: ETAGES_MAX[haut] }) }, k < haut ? undefined : locataires.get(i))
  })
  // Les passerelles, en un tronçon par parcelle : rien de plus large qu'un immeuble, sinon la boucle de la ville se voit.
  for (const k of [1, 2]) for (const [a, b] of suites(niveaux, k)) {
    const cle = `passerelle${k}-${a}`, t = concours(graine, cle, passerelles)!, serie = hacher(graine, cle)
    for (let i = a; i <= b; i++) {
      const p = parcelles[i]!, x = p.x - 6, largeur = (i < b ? parcelles[i + 1]!.x - 6 : p.x + p.l + 6) - x
      m.ajouter(t, `${cle}-${i}`, {
        x, y: SOL - (k - 1) * GALERIE, z: 5, zone: 'galerie', largeur, hauteur: GALERIE, serie,
        piliers: [i > a ? 0 : 2, ...(i < b ? [] : [largeur - 8])], jonctions: { gauche: i > a, droite: i < b },
      })
    }
  }

  // 3. Les décors, posés là où il reste de la place.
  for (const t of trucs) if (t.categorie !== 'batiment' && !t.deplacement) poserDecors(m, t)
  m.tracerReseau()

  // 4. Ceux qui bougent.
  for (const t of trucs) {
    if (!t.deplacement || t.apparition.avec) continue
    if (t.apparition.toutesLes) m.attendreVisiteur(t)
    else m.peupler(t, nombre(m, t, foule), String)
  }
  // Ceux qui suivent quelqu'un arrivent en dernier : il faut quelqu'un à suivre.
  for (const t of trucs) if (t.deplacement && t.apparition.avec) m.attacher(t, nombre(m, t), String)
  // La ville a déjà vécu un peu quand on la découvre.
  for (let i = 0; i < 20 / PAS; i++) m.pas()
  return m
}

/**
 * Change le nombre d'habitants d'une ville qui vit déjà : les nouveaux apparaissent, ceux en trop s'en vont.
 * `foule` multiplie tous les trucs qui se déplacent et portent l'étiquette « humain », sauf ceux qui ont un chez-soi.
 */
export function reglerFoule(m: Monde, trucs: DefTruc[], foule: number) {
  for (const t of trucs) {
    if (!t.deplacement || t.apparition.toutesLes || !humain(t)) continue
    const la = m.entites.filter((e) => e.truc === t && !e.partant), voulu = nombre(m, t, foule)
    for (const e of la.slice(voulu)) m.forcerEtat(e, 'partir')
    for (const e of m.peupler(t, voulu - la.length, (i) => `foule${i}-${m.temps}`)) e.opacite = 0
  }
  // Certains ont perdu leur maître : d'autres prennent la relève.
  for (const t of trucs) if (t.deplacement && t.apparition.avec) {
    const la = m.entites.filter((e) => e.truc === t && !e.partant).length
    m.attacher(t, nombre(m, t) - la, (i) => `foule${i}-${m.temps}`)
  }
}
const humain = (t: DefTruc) => !!t.etiquettes?.includes('humain') && !t.chezSoi

function nombre(m: Monde, t: DefTruc, foule = 1): number {
  const moyenne = (t.apparition.frequence * m.largeur) / ECRAN
  const n = Math.floor(moyenne + new Alea(m.graine, 'nombre', t.id).suivant())
  return Math.round(Math.min(Math.max(n, t.apparition.min ?? 0), t.apparition.max ?? Infinity) * (humain(t) ? foule : 1))
}

function poserDecors(m: Monde, t: DefTruc) {
  const { installe } = t.apparition
  if (installe) {
    m.offres.filter((o) => o.def.service === installe).forEach((o, i) => {
      const p = m.positionOffre(o)
      m.ajouter(t, String(i), { x: p.x, y: p.y, z: o.proprio.z + 0.5, piece: o.def.piece, zone: t.apparition.ou[0] })
    })
    return
  }
  const alea = new Alea(m.graine, 'decor', t.id)
  const { altitude, profondeur, largeur } = t.apparition
  const zones = t.apparition.ou.filter((z) => !['rue', 'galerie', 'liaison', 'toit-libre'].includes(z))
  if (!zones.length) return
  if (t.apparition.espacement) {
    const n = Math.max(1, Math.round(m.largeur / t.apparition.espacement)), [min, max] = profondeur ?? [2, 6]
    for (let i = 0; i < n; i++) {
      const p = Math.round(alea.entre(min, max))
      m.ajouter(t, String(i), { x: Math.round(((i + 0.5 + alea.entre(-0.08, 0.08)) * m.largeur) / n), y: SOL + p, z: 10 + p, zone: 'trottoir' })
    }
    return
  }
  if (t.apparition.tendu) return tendre(m, t, alea)
  for (let i = 0, n = nombre(m, t); i < n; i++) {
    const zone = alea.choisir(zones)
    let l = largeur ? alea.entier(...largeur) : typeof t.taille === 'object' ? t.taille.l : 16
    const loin = m.entites.filter((e) => e.truc === t).map((e) => ({ x: e.x + e.taille.l / 2, y: e.y, demi: t.apparition.ecart ?? 0, dy: 99 }))
    let place = emplacement(m, zone, alea, l, altitude, profondeur, loin)
    if (!place && largeur) place = emplacement(m, zone, alea, l = largeur[0], altitude, profondeur, loin) // plus petit, il tiendra peut-être
    if (!place) continue
    const e = m.ajouter(t, String(i), { ...place, largeur: largeur && l })
    if (zone === 'aerien') e.y += e.taille.h // altitude = haut du truc
  }
}

/** Hauteur réservée aux vitrines et à leurs enseignes, au pied de chaque bâtiment. */
const VITRINE = 62

/** Tend des trucs entre les accroches de deux bâtiments différents. */
function tendre(m: Monde, t: DefTruc, alea: Alea) {
  const [min, max] = t.apparition.tendu!
  const batiments = m.entites.filter((e) => e.truc.categorie === 'batiment')
  const points = batiments.flatMap((e) => (e.truc.accroches?.(e.moi) ?? []).map((a) => ({ e, x: e.x + a.x, y: e.y - e.taille.h + a.y })))
  const paires = points.flatMap((a) => points.flatMap((b) => {
    const l = Math.round(m.reseau.ecart(a.x, b.x)), denivele = b.y - a.y
    if (a.e === b.e || l < min || l > max || Math.abs(denivele) > l * 0.35) return []
    const dessous = batiments.filter((e) => { const d = m.reseau.ecart(a.x, e.x); return d < l && d + e.taille.l > 0 })
    const degagement = Math.min(...dessous.map((e) => e.y)) - VITRINE - Math.max(a.y, b.y)
    return degagement < 28 ? [] : [{ a, b, l, denivele, degagement }]
  }))
  const poses: typeof paires = []
  for (let i = 0, n = nombre(m, t); i < n; i++) {
    // Chaque accroche ne sert qu'une fois, et deux câbles ne se confondent pas.
    const libres = paires.filter((p) => poses.every((q) => p.a !== q.a && p.a !== q.b && p.b !== q.a && p.b !== q.b &&
      (Math.abs(m.reseau.ecart(p.a.x + p.l / 2, q.a.x + q.l / 2)) > 50 || Math.abs(p.a.y + p.b.y - q.a.y - q.b.y) > 50)))
    if (!libres.length) return
    const p = alea.choisir(libres)
    poses.push(p)
    const e = m.ajouter(t, String(i), { x: m.reseau.boucler(p.a.x), z: 100, zone: 'aerien', largeur: p.l, denivele: p.denivele, degagement: p.degagement })
    e.y = Math.min(p.a.y, p.b.y) + e.taille.h
  }
}

/** Une place libre, large de `l` pixels. */
function emplacement(m: Monde, zone: Zone, alea: Alea, l: number, altitude: [number, number] = [90, 150], profondeur: [number, number] = [2, 6], loin: { x: number; y: number; demi: number; dy: number }[] = []) {
  if (zone === 'aerien') return { x: alea.entre(0, m.largeur), y: Math.round(alea.entre(...altitude)), z: 100, zone }
  // Pas devant une offre (porte, siège), ni au pied d'un escalier ou d'un ascenseur, ni sur un autre décor.
  // Au bord de la chaussée, on ne gêne plus les façades : tout le monde passe derrière.
  const auBord = zone === 'trottoir' && profondeur[0] >= 25
  const genes = [
    ...loin,
    ...m.offres.map((o) => ({ ...m.positionOffre(o), demi: 0, dy: auBord ? 12 : 45 })),
    ...m.entites.filter((e) => e.fixe).flatMap((e) => (e.truc.chemins?.(e.moi) ?? []).filter((c) => c.type === 'escalier' || c.type === 'ascenseur')
      .flatMap((c) => c.points.map(([px, py]) => ({ x: e.x + px, y: e.y - e.taille.h + py, demi: 0, dy: 20 })))),
    ...m.entites.filter((e) => e.truc.categorie === 'decor' && e.z < 100 && !e.truc.apparition.ou.includes('galerie')).map((e) => ({ x: e.x + e.taille.l / 2, y: e.y, demi: e.taille.l / 2, dy: 20 })),
  ]
  const ecarte = (g: (typeof genes)[number], x: number) => Math.abs(m.reseau.ecart(x + l / 2, g.x)) >= l / 2 + g.demi + 7
  const libre = (x: number, y: number) => genes.every((g) => Math.abs(g.y - y) > g.dy || ecarte(g, x))
  const batiments = m.entites.filter((e) => e.truc.categorie === 'batiment')
  if (zone === 'trottoir') {
    const p = Math.round(alea.entre(...profondeur)), y = SOL + p
    const devant = auBord ? [] : batiments.filter((e) => e.y === SOL && e.truc.apparition.degage).map((e) => ({ x: e.x + e.taille.l / 2, y: SOL, demi: e.taille.l / 2 - 5, dy: 45 }))
    const proches = [...genes, ...devant].filter((g) => Math.abs(g.y - y) <= g.dy)
    const places = Array.from({ length: Math.floor(m.largeur) }, (_, x) => x).filter((x) => proches.every((g) => ecarte(g, x)))
    if (!places.length) return null
    // Parmi quelques places au hasard, celle qui cache le moins les façades : plutôt une ruelle qu'une vitrine.
    const cachees = (x: number) => batiments.reduce((s, e) => {
      const d = m.reseau.ecart(e.x, x)
      return e.y === SOL ? s + Math.max(0, Math.min(d + l, e.taille.l) - Math.max(d, 0)) : s
    }, 0)
    const x = Array.from({ length: 6 }, () => alea.choisir(places)).reduce((a, b) => (cachees(b) < cachees(a) ? b : a))
    return { x, y, z: 10 + p, zone }
  }
  const surfaces = batiments.flatMap((e) =>
    (e.truc.chemins?.(e.moi) ?? []).filter((c) => c.type === zone).flatMap((c) => c.points.slice(1).map((b, i) => ({ e, a: c.points[i]!, b }))))
    .filter((s) => s.a[1] === s.b[1])
  if (!surfaces.length) return null
  for (let essai = 0; essai < 25; essai++) {
    const s = alea.choisir(surfaces)
    const x = s.e.x + alea.entre(s.a[0] + 6, Math.max(s.a[0] + 6, s.b[0] - l - 8)), y = s.e.y - s.e.taille.h + s.a[1]
    if (libre(x, y)) return { x: Math.round(x), y: Math.round(y), z: 0, zone }
  }
  return null
}
