import type { Entite, OffreActive } from './entite'
import { hacher } from './hasard'
import type { Monde } from './monde'
import { type Etat, type Recherche, type TypeChemin } from './types'

type Issue = 'fini' | 'echec' | void

/**
 * Une action est une capacité réutilisable par tous les trucs.
 * Pour en inventer une nouvelle (nager, danser à deux...), ajouter une entrée à ACTIONS.
 */
export interface Action {
  entrer?(m: Monde, e: Entite, etat: Etat): Issue
  avancer(m: Monde, e: Entite, etat: Etat, dt: number): Issue
  sortir?(m: Monde, e: Entite): void
}

const ALLURE: Partial<Record<TypeChemin, number>> = { facade: 0.7, escalier: 0.75, ascenseur: 2.4, saut: 2.6 }
const minuterie = (e: Entite, dt: number): Issue => ((e.tEtat += dt) >= e.duree ? 'fini' : undefined)

export function poseConnue(e: Entite, ...souhaits: (string | undefined)[]): string {
  const poses = e.truc.apparence.poses ?? {}
  return souhaits.find((p) => p && poses[p] && (poses[p].si?.(e.moi) ?? true)) ?? Object.keys(poses)[0] ?? 'debout'
}
function prendrePose(e: Entite, ...souhaits: (string | undefined)[]) {
  const pose = poseConnue(e, ...souhaits)
  if (pose !== e.pose) { e.pose = pose; e.tPose = 0 }
}

/** Rapproche le corps de sa position voulue par rapport au chemin. */
function decaler(e: Entite, x: number, y: number, pas: number): boolean {
  const ex = x - e.dx, ey = y - e.dy, d = Math.hypot(ex, ey)
  if (d <= pas) { e.dx = x; e.dy = y; return true }
  e.dx += (ex / d) * pas
  e.dy += (ey / d) * pas
  return false
}

/** Écart voulu entre le corps et le chemin : sur un trottoir, chacun marche à sa distance des façades. */
function recul(m: Monde, e: Entite): number {
  const a = m.reseau.aretes[e.lieu!.arete]!
  if (a.type !== 'trottoir') return 0
  return a.profondeur === undefined ? e.profondeur : Math.round((Math.min(e.profondeur, 30) / 30) * a.profondeur)
}
/** Ordre d'affichage : sur une galerie, entre la dalle (5) et la rambarde (7). */
function devantQui(m: Monde, e: Entite): number {
  if (e.utilise && e.cible) return e.cible.proprio.z + 1
  const a = m.reseau.aretes[e.lieu!.arete]!, d = Math.max(0, e.dy)
  if (a.type !== 'trottoir') return 1
  return a.profondeur === undefined ? 10 + d : 5.1 + Math.min(1.8, (1.8 * d) / a.profondeur)
}

/** Un saut décrit une parabole : hauteur gagnée au-dessus de la ligne droite. */
function elan(m: Monde, e: Entite): number {
  const a = m.reseau.aretes[e.lieu!.arete]!
  if (a.type !== 'saut') return 0
  const t = e.lieu!.d / a.long
  return 4 * t * (1 - t) * (4 + a.long * 0.25)
}

function poser(m: Monde, e: Entite) {
  const p = m.reseau.position(e.lieu!)
  e.x = m.reseau.boucler(p.x + e.dx)
  e.y = p.y + e.dy - elan(m, e)
  e.z = devantQui(m, e)
}

/** Avance le long de la route. Rend vrai une fois arrivé. */
function suivre(m: Monde, e: Entite, dt: number): boolean {
  const etape = e.route[0]
  if (!etape) return true
  if (e.lieu!.arete !== etape.arete) e.lieu = { arete: etape.arete, d: etape.de }
  const a = m.reseau.aretes[etape.arete]!
  // On va jusqu'à la porte avant de passer derrière le mur.
  if (a.type === 'couloir' && !decaler(e, 0, 0, Math.max(12, e.vitesse * e.allure) * dt)) { prendrePose(e, 'marcher'); return false }
  const pas = e.vitesse * e.allure * (ALLURE[a.type] ?? 1) * dt
  const reste = etape.vers - e.lieu!.d
  const sens = a.dx * Math.sign(reste)
  if (Math.abs(sens) > 0.5 && Math.abs(reste) > 0.5) e.dir = sens > 0 ? 1 : -1
  if (Math.abs(reste) <= pas) { e.lieu!.d = etape.vers; e.route.shift() }
  else e.lieu!.d += Math.sign(reste) * pas
  prendrePose(e, a.type === 'facade' ? 'grimper' : a.type === 'saut' ? 'sauter' : a.type === 'ascenseur' ? 'debout' : e.allure > 1.3 ? 'courir' : 'marcher', 'marcher')
  decaler(e, 0, recul(m, e), Math.max(12, e.vitesse * e.allure) * dt)
  return !e.route.length
}

export function positionOffre(o: OffreActive): { x: number; y: number } {
  const p = o.proprio
  return { x: p.x - (p.fixe ? 0 : p.taille.l / 2) + o.def.x, y: p.y - p.taille.h + o.def.y }
}

/** La pièce où il vit, et où il est seul à entrer. */
const chez = (e: Entite) => e.truc.apparition.piece
const emprunte = (e: Entite) => (e.truc.deplacement?.mode === 'chemins' ? e.truc.deplacement.emprunte : [])

function accesA(m: Monde, e: Entite, o: OffreActive): Lieu2 {
  const types = emprunte(e), p = positionOffre(o)
  if (!o.proprio.fixe) return m.reseau.plusProche(p.x, p.y, types, chez(e))
  const cle = `${types.join()}|${chez(e) ?? ''}`
  if (!o.acces.has(cle)) o.acces.set(cle, m.reseau.plusProche(p.x, p.y, types, chez(e)))
  return o.acces.get(cle)!
}
type Lieu2 = ReturnType<Monde['reseau']['plusProche']>
/** Distance maximale entre un chemin et une offre : au-delà, elle est hors d'atteinte. */
const PORTEE = 26

function convient(m: Monde, e: Entite, o: OffreActive, r: Recherche): boolean {
  const { def, proprio, occupants } = o
  if (def.service !== r.service || proprio === e || proprio.plan !== e.plan || proprio.cache || proprio.partant) return false
  if (occupants.size >= (def.places ?? 1) || (def.quand && !def.quand(m.contexte))) return false
  if (r.etiquettes?.some((x) => !def.etiquettes?.includes(x))) return false
  const miennes = [e.truc.id, e.truc.categorie, ...(e.truc.etiquettes ?? [])]
  return !def.pour || def.pour.some((x) => miennes.includes(x))
}

/** Celui pour qui il faut aussi une place : un ami, pas un chien. */
const invite = (e: Entite) => (e.compagnon && !e.compagnon.truc.apparition.avec ? e.compagnon : null)

/** Le coeur des interactions : trouver qui offre ce que je recherche, sans savoir qui c'est. */
function chercher(m: Monde, e: Entite, besoin: string): boolean {
  const brut = e.truc.recherche![besoin]!
  const r: Recherche = typeof brut === 'string' ? { service: brut } : brut
  const rayon = r.rayon ?? 600
  // À deux, on ne va que là où il y a de la place pour deux.
  const c = invite(e)
  const libres = m.offres.filter((o) => convient(m, e, o, r) && (!c || placeVoisine(m, c, o, r)))
  if (!libres.length) return false
  const trajets = e.lieu ? m.reseau.explorer(e.lieu, emprunte(e), chez(e)) : null
  let choix: { o: OffreActive; acces: Lieu2; note: number } | null = null
  for (const o of libres) {
    const p = positionOffre(o)
    let acces: Lieu2 = null, cout: number
    if (trajets) {
      acces = accesA(m, e, o)
      if (!acces) continue
      const a = m.reseau.position(acces)
      if (Math.hypot(m.reseau.ecart(a.x, p.x), a.y - p.y) > PORTEE) continue
      cout = trajets.coutVers(acces)
    } else cout = Math.abs(m.reseau.ecart(e.x, p.x)) + Math.abs(e.y - p.y)
    cout /= o.def.attrait ?? 1
    if (cout > rayon) continue
    // Plutôt près, avec un peu de fantaisie.
    const note = (cout + 30) * e.alea.entre(0.4, 1.6)
    if (!choix || note < choix.note) choix = { o, acces, note }
  }
  if (!choix) return false
  e.cible = choix.o
  choix.o.occupants.add(e)
  if (trajets) e.route = trajets.routeVers(choix.acces!)
  const sienne = c && placeVoisine(m, c, choix.o, r)
  if (c && sienne) {
    lacher(c)
    c.cible = sienne
    c.tTrajet = c.tEtat = 0
    c.duree = Infinity // il reste tant que l'autre reste
    sienne.occupants.add(c)
    const acces = c.lieu && accesA(m, c, sienne)
    if (acces) c.route = m.reseau.explorer(c.lieu!, emprunte(c), chez(c)).routeVers(acces)
  }
  return true
}

/** Une place pour le compagnon : la même offre s'il en reste deux, sinon juste à côté. */
function placeVoisine(m: Monde, c: Entite, o: OffreActive, r: Recherche): OffreActive | undefined {
  if ((o.def.places ?? 1) - o.occupants.size >= (o.occupants.has(c.meneur!) ? 1 : 2)) return o
  const p = positionOffre(o)
  let mieux: OffreActive | undefined, min = 45
  for (const v of m.offres) {
    if (v === o || v.proprio !== o.proprio || !convient(m, c, v, r)) continue
    const q = positionOffre(v), d = Math.abs(q.x - p.x)
    if (Math.abs(q.y - p.y) < 6 && d < min) { min = d; mieux = v }
  }
  return mieux
}

function lacher(e: Entite) {
  if (e.compagnon) lacher(e.compagnon)
  if (e.geste) e.geste.avec.geste = e.geste = null
  e.cible?.occupants.delete(e)
  e.cible = null
  e.utilise = false
  e.cache = false
  e.route = []
}

function volerVers(m: Monde, e: Entite, x: number, y: number, dt: number): boolean {
  const ex = m.reseau.ecart(e.x, x), loin = Math.abs(ex)
  const v = e.vitesse * e.allure
  // Croisière en altitude, puis descente à la verticale.
  const yVoulu = loin > 40 ? e.altitude : e.altitude + (y - e.altitude) * (1 - loin / 40)
  const vx = Math.min(v, 4 + loin * 0.9) * dt, vy = Math.min(v * 0.6, 4 + Math.abs(yVoulu - e.y) * 0.9) * dt
  if (loin > 2) e.dir = ex > 0 ? 1 : -1
  e.x = m.reseau.boucler(e.x + Math.sign(ex) * Math.min(loin, vx))
  e.y += Math.sign(yVoulu - e.y) * Math.min(Math.abs(yVoulu - e.y), vy)
  prendrePose(e, 'voler')
  return loin < 0.5 && Math.abs(y - e.y) < 0.5
}

export const ACTIONS: Record<string, Action> = {
  /** Reste sur place. */
  attendre: {
    avancer(m, e, etat, dt) {
      if (e.lieu) { decaler(e, 0, recul(m, e), 12 * dt); poser(m, e) }
      prendrePose(e, etat.pose, 'debout')
      return minuterie(e, dt)
    },
  },

  /** Flâne d'un point à l'autre. */
  marcher: {
    avancer(m, e, etat, dt) {
      if (!e.route.length) {
        const trajets = m.reseau.explorer(e.lieu!, emprunte(e), chez(e))
        const sur = etat.sur ?? ['trottoir']
        const memeSens = e.alea.chance(0.8)
        let secours: Lieu2 = null, ailleurs = false
        for (let i = 0; i < 16 && !e.route.length; i++) {
          const l = m.reseau.auHasard(sur, e.alea.suivant(), chez(e))
          if (!l || trajets.coutVers(l) === Infinity) continue
          const cout = trajets.coutVers(l)
          if (cout >= 30) { secours = l; ailleurs = true }
          if (cout < 30 || cout > 450) continue
          if (memeSens && Math.sign(m.reseau.ecart(e.x, m.reseau.position(l).x)) !== e.dir) continue
          e.route = trajets.routeVers(l)
        }
        // Coincé sur une petite surface (balcon sans accès) : une seule traversée, puis on passe à autre chose.
        if (!e.route.length && !ailleurs) {
          const a = m.reseau.aretes[e.lieu!.arete]!
          if (e.tEtat > 0) return 'fini'
          if (sur.includes(a.type)) secours = { arete: e.lieu!.arete, d: a.long * (e.lieu!.d > a.long / 2 ? e.alea.entre(0, 0.3) : e.alea.entre(0.7, 1)) }
        }
        if (!e.route.length && secours) e.route = trajets.routeVers(secours)
        if (!e.route.length) return 'echec'
      }
      suivre(m, e, dt)
      poser(m, e)
      // On ne s'arrête ni en plein saut, ni accroché à une gouttière, ni dans un ascenseur.
      const fini = minuterie(e, dt)
      return ['saut', 'facade', 'ascenseur', 'couloir'].includes(m.reseau.aretes[e.lieu!.arete]!.type) ? undefined : fini
    },
    sortir(_m, e) { e.route = [] },
  },

  /** Retourne dans sa pièce, d'aussi loin qu'il soit. */
  rentrer: {
    entrer(m, e) {
      const but = e.lieu && m.reseau.auHasard(['interieur'], e.alea.suivant(), chez(e))
      if (but) e.route = m.reseau.explorer(e.lieu!, emprunte(e), chez(e)).routeVers(but)
      return e.route.length ? undefined : 'echec'
    },
    avancer(m, e, _etat, dt) {
      const arrive = suivre(m, e, dt)
      poser(m, e)
      return arrive ? 'fini' : undefined
    },
    sortir(_m, e) { e.route = [] },
  },

  /** Croise dans le ciel, droit devant. */
  voler: {
    avancer(m, e, etat, dt) {
      const ey = e.altitude + Math.sin(m.temps * 1.3 + e.id) * 2 - e.y
      const v = e.vitesse * e.allure
      e.y += Math.sign(ey) * Math.min(Math.abs(ey), v * 0.6 * dt)
      // Au décollage, on monte avant de filer.
      e.x = m.reseau.boucler(e.x + e.dir * v * dt * Math.max(0.1, 1 - Math.abs(ey) / 40))
      prendrePose(e, etat.pose, 'voler')
      return minuterie(e, dt)
    },
  },

  /** File tout droit à hauteur constante, comme sur des rails. */
  rouler: {
    avancer(m, e, etat, dt) {
      e.x = m.reseau.boucler(e.x + e.dir * e.vitesse * e.allure * dt)
      prendrePose(e, etat.pose, 'voler', 'debout')
      return minuterie(e, dt)
    },
  },

  /** Cherche une offre qui répond au besoin, s'y rend, en profite, puis libère la place. */
  utiliser: {
    entrer(m, e, etat) {
      e.tTrajet = 0
      return chercher(m, e, etat.besoin!) ? undefined : 'echec'
    },
    avancer(m, e, etat, dt) {
      const o = e.cible
      if (!o || o.proprio.partant) return 'echec'
      if (o.def.quand && !o.def.quand(m.contexte)) return e.utilise ? 'fini' : 'echec'
      const but = positionOffre(o)
      if (!e.utilise) {
        const avant = e.tTrajet
        e.tTrajet += dt
        if (e.tTrajet > (o.proprio.fixe ? 120 : 25)) return 'echec'
        let arrive: boolean
        if (e.lieu) {
          // La cible bouge : on réajuste la route deux fois par seconde.
          if (!o.proprio.fixe && Math.floor(avant * 2) !== Math.floor(e.tTrajet * 2)) {
            const l = accesA(m, e, o)
            if (l) e.route = m.reseau.explorer(e.lieu, emprunte(e), chez(e)).routeVers(l)
          }
          arrive = suivre(m, e, dt)
          if (arrive) {
            const p = m.reseau.position(e.lieu)
            arrive = decaler(e, m.reseau.ecart(p.x, but.x), but.y - p.y, Math.max(16, e.vitesse * e.allure) * dt)
          }
          poser(m, e)
          // La cible est partie là où l'on ne peut pas la suivre.
          if (!e.route.length && Math.hypot(m.reseau.ecart(e.x, but.x), e.y - but.y) > PORTEE + 8) return 'echec'
        } else arrive = volerVers(m, e, but.x, but.y, dt)
        if (arrive) {
          e.utilise = true
          e.cache = !!o.def.cache
          e.poseOffre = typeof o.def.pose === 'object' ? e.alea.selonPoids(o.def.pose) : o.def.pose
          if (o.def.vers) e.dir = o.def.vers
          if (e.lieu) poser(m, e)
        }
        return
      }
      if (!o.proprio.fixe && Math.hypot(m.reseau.ecart(e.x, but.x), e.y - but.y) > 14) return 'fini'
      if (e.geste && (e.geste.reste -= dt) <= 0) e.geste = null
      prendrePose(e, e.geste?.pose, etat.pose, e.poseOffre, 'debout')
      return minuterie(e, dt)
    },
    sortir(_m, e) { lacher(e) },
  },
}

export function changerEtat(m: Monde, e: Entite, nom: string) {
  taire(m, e)
  const etats = e.truc.comportement!.etats
  ACTIONS[etats[e.etat]?.action ?? '']?.sortir?.(m, e)
  if (nom === 'partir') { separer(m, e); e.partant = true; return }
  const etat = etats[nom]!
  e.etat = nom
  e.tEtat = 0
  e.duree = e.alea.entre(...(etat.duree ?? [3, 8]))
  if (ACTIONS[etat.action]!.entrer?.(m, e, etat) === 'echec') echouer(m, e, etat)
}

/** Dehors depuis trop longtemps : la maison passe avant tout le reste. */
const tarde = (m: Monde, e: Entite) => !!e.truc.chezSoi && e.chezLui === false && m.temps >= e.rentreApres
const suivant = (m: Monde, e: Entite, etat: Etat): string =>
  tarde(m, e) ? e.truc.chezSoi!.retour : typeof etat.puis === 'object' ? e.alea.selonPoids(etat.puis) : (etat.puis ?? e.truc.comportement!.depart)

function echouer(m: Monde, e: Entite, etat: Etat) {
  const c = e.truc.comportement!
  // L'état de départ lui-même échoue : on passe au suivant plutôt que de l'essayer sans fin.
  const suite = tarde(m, e) ? e.truc.chezSoi!.retour : etat.sinon ?? (e.etat === c.depart ? suivant(m, e, etat) : c.depart)
  // Même état, ou enchaînement d'échecs : on patiente avant de réessayer.
  if (suite === e.etat || ACTIONS[c.etats[suite]?.action ?? '']?.entrer) {
    ACTIONS[etat.action]!.sortir?.(m, e)
    e.attente = 2
    if (suite !== e.etat) { e.etat = suite; e.tEtat = 0 }
  } else changerEtat(m, e, suite)
}

/** Ni en plein saut, ni accroché à une gouttière, ni dans un escalier, un ascenseur ou un couloir. */
const surPied = (m: Monde, e: Entite) => !e.lieu || !['saut', 'facade', 'ascenseur', 'escalier', 'couloir'].includes(m.reseau.aretes[e.lieu.arete]!.type)

/** Délai au-delà duquel celui qui n'avance plus cesse de remuer les jambes. */
const SUR_PLACE = 0.25

export function vivre(m: Monde, e: Entite, dt: number) {
  const { x, y } = e
  agir(m, e, dt)
  if (!e.lieu) return
  if (e.truc.chezSoi) habiter(m, e)
  e.tImmobile = Math.hypot(m.reseau.ecart(x, e.x), e.y - y) < 0.01 ? e.tImmobile + dt : 0
  if (e.tImmobile > SUR_PLACE && (e.pose === 'marcher' || e.pose === 'courir')) prendrePose(e, 'debout')
}

/** Note quand il sort de chez lui et quand il y revient, et le fait savoir à ce qui est installé dans sa pièce. */
function habiter(m: Monde, e: Entite) {
  const a = m.reseau.aretes[e.lieu!.arete]!, la = a.type === 'interieur' && a.piece === chez(e)
  if (la === e.chezLui) return
  e.chezLui = la
  if (!la) e.rentreApres = m.temps + e.alea.entre(...e.truc.chezSoi!.absence)
  for (const x of m.entites) if (x.piece && x.piece === chez(e)) la ? x.marques.add('occupe') : x.marques.delete('occupe')
}

const derriereUnMur = (m: Monde, e: Entite) => !!e.lieu && !e.dx && !e.dy && m.reseau.aretes[e.lieu.arete]!.type === 'couloir'

function agir(m: Monde, e: Entite, dt: number) {
  e.tPose += dt * e.allure
  const vise = e.cache || e.partant || derriereUnMur(m, e) ? 0 : 1
  e.opacite += Math.sign(vise - e.opacite) * Math.min(Math.abs(vise - e.opacite), dt * (e.truc.apparition.toutesLes ? 0.4 : 2.5))
  const c = e.truc.comportement
  if (!c || e.partant) return
  if (e.meneur) return accompagner(m, e, e.meneur, dt)
  reagir(m, e, dt)
  if (e.partant) return
  if (e.bavarde) return bavarder(m, e, dt)
  if (e.attente > 0) {
    prendrePose(e, 'debout')
    if ((e.attente -= dt) <= 0) changerEtat(m, e, e.etat)
    return
  }
  const etat = c.etats[e.etat]!
  const issue = ACTIONS[etat.action]!.avancer(m, e, etat, dt)
  if (issue === 'echec') echouer(m, e, etat)
  else if (issue === 'fini') changerEtat(m, e, suivant(m, e, etat))
}

/** Applique les réactions au contexte (météo, moment), avec un petit délai propre à chacun. */
function reagir(m: Monde, e: Entite, dt: number) {
  const liste = e.truc.reactions
  if (!liste) return
  let change = false
  // Délai commun : les réactions à un même événement sont décidées ensemble, dans l'ordre (saufSi en dépend).
  let delai = 0
  liste.forEach((r, i) => {
    const s = (e.reactions[i] ??= { delai: -1, tire: false, active: false })
    const vrai = r.quand(m.contexte) && !(r.dehors && e.chezLui !== false)
    if (vrai === s.active) { s.delai = -1; return }
    // Rentré chez lui, il ferme son parapluie sans attendre.
    if (s.delai < 0) { s.delai = r.dehors && !vrai && e.chezLui ? 0 : (delai ||= e.alea.entre(0.2, 3)); return }
    if ((s.delai -= dt) > 0) return
    // On ne s'arrête pas net au milieu d'un escalier : on attend d'en être sorti.
    if (vrai && r.etat && e.truc.comportement!.etats[r.etat]!.action === 'attendre' && !surPied(m, e)) return
    s.active = vrai
    s.delai = -1
    s.tire = vrai && !(r.saufSi && e.marques.has(r.saufSi)) && e.alea.chance(r.probabilite ?? 1)
    if (r.marque) s.tire ? e.marques.add(r.marque) : e.marques.delete(r.marque)
    change = true
    if (s.tire && r.etat && !e.cache && r.etat !== e.etat && !(r.saufOccupe && (e.cible || e.bavarde))) { e.attente = 0; changerEtat(m, e, r.etat) }
  })
  if (change) e.allure = liste.reduce((v, r, i) => (e.reactions[i]!.tire && r.vitesse ? v * r.vitesse : v), 1)
}

// ---------------------------------------------------------------- À deux

/** Distance entre deux personnes qui marchent ensemble */
const COUDE_A_COUDE = 10
const distanceDuo = (e: Entite) => (e.truc.apparition.avec ? COUDE_A_COUDE * 1.5 : COUDE_A_COUDE)

export function former(m: Monde, meneur: Entite, e: Entite) {
  if (!meneur.lieu || !e.lieu) return
  lacher(e)
  e.meneur = meneur
  meneur.compagnon = e
  e.lieu = { ...meneur.lieu }
  // L'un marche un peu plus près des façades que l'autre.
  e.profondeur = meneur.profondeur + (meneur.profondeur > 15 ? -5 : 5)
  e.vitesse = meneur.vitesse
  e.dx = -meneur.dir * distanceDuo(e)
  e.dy = recul(m, e)
  e.dir = meneur.dir
  poser(m, e)
}

function separer(m: Monde, e: Entite) {
  const autre = e.meneur ?? e.compagnon
  if (!autre) return
  const suiveur = e.meneur ? e : autre
  e.meneur = e.compagnon = autre.meneur = autre.compagnon = null
  lacher(suiveur)
  suiveur.etat = '' // il n'avait pas d'état à lui
  if (suiveur !== e) changerEtat(m, suiveur, suiveur.truc.apparition.avec ? 'partir' : suiveur.truc.comportement!.depart)
}

const longueur = (e: Entite) => e.route.reduce((s, r, i) => s + Math.abs(r.vers - (i || r.arete !== e.lieu!.arete ? r.de : e.lieu!.d)), 0)

/** Le trajet du meneur, repris de là où se trouve son compagnon : entre deux chemins qui se valent, chacun prendrait le sien. */
function memeRoute(m: Monde, e: Entite, c: Entite): Entite['route'] | null {
  const ouverts = emprunte(e), passe = (i: number) => { const a = m.reseau.aretes[i]!; return ouverts.includes(a.type) && (!a.piece || a.piece === chez(e)) }
  if (!c.route.length || !c.route.every((r) => passe(r.arete))) return null
  const i = c.route.findIndex((r) => r.arete === e.lieu!.arete)
  if (i >= 0) return c.route.slice(i).map((r, k) => (k ? { ...r } : { ...r, de: e.lieu!.d }))
  const rejoindre = m.reseau.explorer(e.lieu!, ouverts, chez(e)).routeVers(c.lieu!)
  return rejoindre.length ? [...rejoindre, ...c.route.map((r) => ({ ...r }))] : null
}

/** Vie du compagnon : il va où va le meneur, à son pas, et profite des mêmes endroits. */
function accompagner(m: Monde, e: Entite, c: Entite, dt: number) {
  const suit = !!e.truc.apparition.avec, cote = distanceDuo(e), etat = c.truc.comportement!.etats[c.etat]
  e.etat = c.etat
  e.allure = c.allure
  if (suit) e.cache = c.cache // il rentre avec son maître
  else if (e.marques.size !== c.marques.size || [...c.marques].some((x) => !e.marques.has(x))) {
    e.marques.clear()
    for (const x of c.marques) e.marques.add(x)
  }
  // À la maison, il a son coin à lui. Il le quitte quand l'autre passe à autre chose (voir `lacher`).
  if (suit && e.truc.auRepos && !e.cible && c.utilise && chez(e) && chez(e) === chez(c) && [e, c].every((x) => m.reseau.aretes[x.lieu!.arete]!.type === 'interieur')) {
    e.tTrajet = e.tEtat = 0
    e.duree = Infinity
    chercher(m, e, e.truc.auRepos)
  }
  if (e.cible) {
    if (ACTIONS.utiliser!.avancer(m, e, c.truc.comportement!.etats[c.etat]!, dt) === 'echec') lacher(e)
    return
  }
  const but = !c.bavarde && c.attente <= 0 ? c.route.at(-1) : undefined
  const ex = m.reseau.ecart(e.x, c.x), ey = c.y - c.dy - (e.y - e.dy)
  const pose = m.reseau.aretes[e.lieu!.arete]!.type !== 'ascenseur'
  if (!but && pose && Math.hypot(ex, ey) < cote * 1.8) {
    // Arrêtés ensemble : pas l'un sur l'autre, et tournés vers celui à qui on parle.
    e.route = []
    const place = Math.abs(ex) < cote - 1 && Math.abs(ey) < 3 ? e.dx - (Math.sign(ex) || c.dir) * 2 : e.dx
    decaler(e, place, recul(m, e), 12 * dt)
    poser(m, e)
    const vers = m.reseau.ecart(e.x, (c.bavarde?.avec ?? c).x)
    if (Math.abs(vers) > 2) e.dir = vers > 0 ? 1 : -1
    prendrePose(e, etat?.action === 'attendre' && !c.bavarde ? etat.pose : undefined, 'debout')
    return
  }
  const vise: NonNullable<Lieu2> = but ? { arete: but.arete, d: but.vers } : c.lieu!
  const fin = e.route.at(-1)
  if (!fin || fin.arete !== vise.arete || Math.abs(fin.vers - vise.d) > 1) e.route = memeRoute(m, e, c) ?? m.reseau.explorer(e.lieu!, emprunte(e), chez(e)).routeVers(vise)
  // Il presse ou ralentit le pas pour rester à côté, devant ou derrière selon le hasard des demi-tours.
  const retard = but ? longueur(e) - longueur(c) : cote * 2
  const presse = Math.max(0.5, Math.min(1.6, 1 + (retard - (retard < -2 ? -1 : 1) * cote) / 25))
  const vitesse = e.vitesse
  e.vitesse = vitesse * presse
  if (suivre(m, e, dt)) prendrePose(e, 'debout')
  poser(m, e)
  e.vitesse = vitesse
}

// ---------------------------------------------------------------- Rencontres

const PAUSE_BAVARDAGE = 45

/** Deux personnes se connaissent, ou pas : la réponse ne change jamais au cours de la vie de la ville. */
const seConnaissent = (m: Monde, a: Entite, b: Entite) =>
  hacher(m.graine, 'connaissance', Math.min(a.id, b.id), Math.max(a.id, b.id)) / 2 ** 32 < Math.min(a.truc.rencontre!.connait, b.truc.rencontre!.connait)

function disponible(m: Monde, e: Entite): boolean {
  const r = e.truc.rencontre
  if (!r || !e.lieu || e.meneur || e.bavarde || e.partant || e.opacite < 1 || m.temps < e.bavardeApres) return false
  const a = m.reseau.aretes[e.lieu.arete]!
  // Un ami : partout où l'on tient debout, sauf déjà installé quelque part, ou chez soi.
  if (r.toujours) return !e.utilise && !a.piece && ['trottoir', 'toit', 'escalier'].includes(a.type)
  return e.attente <= 0 && e.allure < 1.3 && e.truc.comportement?.etats[e.etat]?.action === 'marcher' && a.type === 'trottoir'
}
/** Place entre deux personnes qui discutent */
const FACE_A_FACE = 14
/** D'aussi loin que deux amis se remarquent */
const VUE_AMIS = 24

/** Repère ceux qui se croisent et se connaissent. */
export function croiser(m: Monde) {
  const libres = m.entites.filter((e) => disponible(m, e)).sort((a, b) => a.x - b.x)
  for (let i = 0; i < libres.length; i++) {
    const a = libres[i]!
    if (a.bavarde) continue
    for (let k = 1; k < libres.length; k++) {
      const b = libres[(i + k) % libres.length]!, dx = m.reseau.ecart(a.x, b.x)
      if (dx < 0 || dx > VUE_AMIS) break
      const [ra, rb] = [a.truc.rencontre!, b.truc.rencontre!], amis = !!ra.toujours && !!rb.toujours
      const dy = Math.abs(a.y - a.dy - (b.y - b.dy))
      // Des connaissances doivent arriver l'une vers l'autre : a vient de la gauche, b de la droite.
      if (b.bavarde || (amis ? dy > VUE_AMIS : a.dir < 0 || b.dir > 0 || dx < 10 || dx > 18 || dy > 4)) continue
      // Dans un escalier, on ne se pousse pas : il faut se voir d'une marche à l'autre.
      const marches = [a, b].some((e) => m.reseau.aretes[e.lieu!.arete]!.type === 'escalier')
      if (marches && dx < 8) continue
      if (!a.truc.etiquettes?.includes(rb.avec) || !b.truc.etiquettes?.includes(ra.avec) || !seConnaissent(m, a, b)) continue
      const reste = a.alea.entre(...ra.duree)
      // Trop près ou trop loin, chacun fait la moitié du chemin.
      const pas = !marches && Math.abs(dx - FACE_A_FACE) > 4 ? (dx - FACE_A_FACE) / 2 : 0
      a.bavarde = { avec: b, reste, dx: a.dx + pas }
      b.bavarde = { avec: a, reste, dx: b.dx - pas }
      break
    }
  }
}

/** De temps en temps, deux voisins font un geste l'un vers l'autre : au bar, ils trinquent. `dt` : temps depuis le dernier appel. */
export function trinquer(m: Monde, dt: number) {
  const prets = m.entites.filter((e) => e.utilise && e.cible?.def.geste && !e.geste && m.temps >= e.gesteApres && e.duree - e.tEtat > e.cible.def.geste.duree)
  for (const a of prets) {
    if (a.geste) continue
    const g = a.cible!.def.geste!
    const b = prets.find((b) => {
      const d = m.reseau.ecart(a.x, b.x)
      return !b.geste && b.cible!.proprio === a.cible!.proprio && d > 8 && d < 20 && Math.abs(a.y - b.y) < 2
    })
    if (!b || poseConnue(a, g.pose) !== g.pose || poseConnue(b, g.pose) !== g.pose || !a.alea.chance(dt / g.toutesLes)) continue
    for (const [e, avec, dir] of [[a, b, 1], [b, a, -1]] as const) {
      e.geste = { avec, pose: g.pose, reste: g.duree }
      e.gesteApres = m.temps + g.duree + 4
      e.dir = dir
      prendrePose(e, g.pose)
    }
  }
}

function bavarder(m: Monde, e: Entite, dt: number) {
  const b = e.bavarde!, vers = m.reseau.ecart(e.x, b.avec.x)
  if (Math.abs(vers) > 1) e.dir = vers > 0 ? 1 : -1
  const enPlace = Math.abs(b.dx - e.dx) < 0.5
  decaler(e, b.dx, recul(m, e), 12 * dt)
  const avant = e.pose
  prendrePose(e, enPlace ? 'parler' : 'marcher', 'debout')
  if (e.pose !== avant && vers < 0) {
    // Chacun son tour : l'un parle pendant que l'autre écoute.
    const { images = 1, ips = 6 } = e.truc.apparence.poses?.[e.pose] ?? {}
    e.tPose = images / ips / 2
  }
  poser(m, e)
  if ((b.reste -= dt) <= 0) taire(m, e)
}

/** Fin de la discussion, pour les deux. */
function taire(m: Monde, e: Entite) {
  if (!e.bavarde) return
  for (const x of [e.bavarde.avec, e]) { x.bavarde = null; x.bavardeApres = m.temps + PAUSE_BAVARDAGE }
}
