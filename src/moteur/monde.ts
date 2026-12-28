import type { Ambiance } from './ambiance'
import { changerEtat, croiser, former, positionOffre, trinquer, vivre } from './comportement'
import type { Entite, OffreActive } from './entite'
import { Alea } from './hasard'
import { Reseau, type Lieu, type Segment } from './reseau'
import { GALERIE, SOL, VOIE, type Contexte, type DefTruc, type Offre, type Place, type PlanVille, type Zone } from './types'

export const PAS = 1 / 60
/** Secondes pendant lesquelles une bulle reste affichée */
const DUREE_PAROLE = 2.2

interface Reglage extends Partial<Place> { x?: number; y?: number; z?: number; lieu?: Lieu | null; piece?: string; altitude?: number; plan?: PlanVille; zone?: Zone }

/** Un plan éloigné défile moins vite, en largeur comme en hauteur. L'horizon, lui, ne défile pas. */
export const PARALLAXE: Record<PlanVille, { x: number; y: number }> = { rue: { x: 1, y: 1 }, 'ciel-moyen': { x: 0.65, y: 0.85 }, 'ciel-lointain': { x: 0.32, y: 0.65 }, horizon: { x: 0, y: 0.3 } }

/** La ville simulée. Ne sait rien de l'affichage. */
export class Monde {
  entites: Entite[] = []
  offres: OffreActive[] = []
  reseau: Reseau
  temps = 0
  contexte: Contexte
  private reste = 0
  private numero = 0
  private tours = 0
  private visiteurs: { truc: DefTruc; alea: Alea; dans: number }[] = []

  constructor(readonly graine: number, readonly largeur: number, readonly ambiance: Ambiance) {
    this.reseau = new Reseau(largeur, [])
    this.contexte = ambiance.contexte
  }

  /** `cle` identifie le tirage : elle garantit que deux trucs différents ne s'influencent pas. */
  ajouter(truc: DefTruc, cle: string, r: Reglage): Entite {
    const alea = new Alea(this.graine, truc.id, cle)
    const moi = truc.creer?.(alea, { largeur: r.largeur ?? 100, hauteur: r.hauteur ?? GALERIE, socle: r.socle ?? false, toitLibre: r.toitLibre ?? false, etagesMax: r.etagesMax ?? 4, piliers: r.piliers ?? [], jonctions: r.jonctions ?? { gauche: false, droite: false }, serie: r.serie ?? 0, denivele: r.denivele ?? 0, degagement: r.degagement ?? 60, zone: r.zone ?? truc.apparition.ou[0]! }) ?? {}
    const taille = typeof truc.taille === 'function' ? truc.taille(moi) : truc.taille
    const fixe = !truc.deplacement
    const v = truc.deplacement?.vitesse, vitesse = typeof v === 'function' ? v(moi) : v
    const e: Entite = {
      id: this.numero++, truc, moi, taille, fixe, alea,
      x: r.x ?? 0, y: r.y ?? SOL, z: r.z ?? 0, plan: r.plan ?? 'rue',
      dir: !fixe && alea.chance(0.5) ? -1 : 1, opacite: truc.apparition.toutesLes ? 0 : 1, cache: false, partant: false,
      etat: truc.comportement?.depart ?? '', tEtat: 0, duree: 0, attente: 0,
      pose: Object.keys(truc.apparence.poses ?? {})[0] ?? 'debout', tPose: alea.entre(0, 5), tImmobile: 0,
      vitesse: vitesse ? alea.entre(...vitesse) : 0, allure: 1, marques: new Set(), reactions: [],
      lieu: r.lieu ?? null, route: [], dx: 0, dy: 0, profondeur: Math.round(alea.entre(...(truc.apparition.profondeur ?? [5, 26]))), altitude: r.altitude ?? 0,
      cible: null, utilise: false, tTrajet: 0, poseOffre: undefined, geste: null, gesteApres: 0,
      piece: r.piece, chezLui: null, rentreApres: 0,
      meneur: null, compagnon: null, bavarde: null, bavardeApres: 0, parole: null, touches: 0,
    }
    if (e.lieu) {
      const p = this.reseau.position(e.lieu)
      e.x = p.x
      e.y = p.y
      if (this.reseau.aretes[e.lieu.arete]!.type === 'trottoir') e.y += e.dy = e.profondeur
    }
    this.entites.push(e)
    const offres: Offre[] = typeof truc.offre === 'function' ? truc.offre(moi) : (truc.offre ?? [])
    for (const def of offres) this.offres.push({ proprio: e, def, occupants: new Set(), acces: new Map() })
    if (truc.comportement) changerEtat(this, e, truc.comportement.depart)
    return e
  }

  /** À appeler une fois les trucs fixes posés, avant d'ajouter ceux qui bougent. */
  tracerReseau() {
    const segments: Segment[] = []
    for (const e of this.entites) {
      if (!e.fixe) continue
      const ox = e.x, oy = e.y - e.taille.h
      for (const c of e.truc.chemins?.(e.moi) ?? [])
        for (let i = 1; i < c.points.length; i++) {
          const [a, b] = [c.points[i - 1]!, c.points[i]!]
          segments.push({ type: c.type, x1: ox + a[0], y1: oy + a[1], x2: ox + b[0], y2: oy + b[1], profondeur: c.profondeur, piece: c.piece })
        }
    }
    this.reseau = new Reseau(this.largeur, segments)
  }

  /** Un truc qui passe de temps en temps. */
  attendreVisiteur(truc: DefTruc) {
    const alea = new Alea(this.graine, 'visiteur', truc.id)
    this.visiteurs.push({ truc, alea, dans: alea.entre(...truc.apparition.toutesLes!) * 0.4 })
  }

  /** Fait apparaître un truc mobile à un endroit permis. */
  faireVenir(truc: DefTruc, cle: string, x?: number): Entite | null {
    const alea = new Alea(this.graine, 'arrivee', truc.id, cle)
    const { ou, altitude } = truc.apparition
    const zone = alea.choisir(ou)
    if (truc.deplacement?.mode === 'vol') {
      const plan: PlanVille = zone === 'voie' ? 'ciel-lointain' : zone === 'ciel-lointain' || zone === 'ciel-moyen' || zone === 'horizon' ? zone : 'rue'
      const alt = zone === 'voie' ? VOIE : Math.round(alea.entre(...(altitude ?? [25, 70])))
      // À l'horizon, la largeur de la ville est celle de l'écran : on reste loin des bords.
      const ou = zone === 'horizon' ? alea.entre(0.3, 0.7) * this.largeur : (x ?? alea.entre(0, this.largeur))
      return this.ajouter(truc, cle, { x: ou, y: alt, altitude: alt, z: -1, plan, zone })
    }
    const types = this.reseau.aretes.map((a) => a.type)
    const type = ou.filter((z) => (types as string[]).includes(z))
    if (!type.length) return null
    const voulu = (type as string[]).includes(zone) ? zone : type[0]!
    const lieu = x === undefined || voulu === 'interieur' ? this.reseau.auHasard([voulu as any], alea.suivant(), truc.apparition.piece) : this.reseau.plusProche(x, SOL, ['trottoir'])
    if (!lieu) return null // sa pièce n'existe pas ici
    return this.ajouter(truc, cle, { lieu, zone: voulu })
  }

  /** Fait venir `n` exemplaires, dont certains à deux. */
  peupler(truc: DefTruc, n: number, cle: (i: number) => string): Entite[] {
    const venus: Entite[] = []
    let seul: Entite | null = null
    for (let i = 0; i < n; i++) {
      const e = this.faireVenir(truc, cle(i))
      if (!e) continue
      venus.push(e)
      if (seul && new Alea(this.graine, 'duo', truc.id, cle(i)).chance(truc.enDuo ?? 0)) { former(this, seul, e); seul = null }
      else seul = e
    }
    return venus
  }

  /** Donne à `n` exemplaires quelqu'un à suivre, parmi ceux qui sont seuls. */
  attacher(truc: DefTruc, n: number, cle: (i: number) => string) {
    for (let i = 0; i < n; i++) {
      const seuls = this.entites.filter((e) => e.lieu && !e.partant && !e.meneur && !e.compagnon && (!e.truc.chezSoi || e.truc.apparition.piece === truc.apparition.piece) && e.truc !== truc && e.truc.etiquettes?.includes(truc.apparition.avec!))
      if (!seuls.length) return
      const e = this.faireVenir(truc, cle(i))
      if (e) former(this, new Alea(this.graine, 'maitre', truc.id, cle(i)).choisir(seuls), e)
    }
  }

  /** Fait passer le temps, par petits pas toujours égaux. */
  avancer(dt: number) {
    for (this.reste += Math.min(dt, 0.25); this.reste >= PAS; this.reste -= PAS) this.pas()
  }

  pas() {
    this.temps += PAS
    this.ambiance.avancer(PAS)
    this.contexte = this.ambiance.contexte
    for (const v of this.visiteurs)
      if ((v.dans -= PAS) <= 0) {
        if (v.truc.apparition.quand && !v.truc.apparition.quand(this.contexte)) { v.dans = 5; continue }
        v.dans = v.alea.entre(...v.truc.apparition.toutesLes!)
        if (this.entites.filter((e) => e.truc === v.truc).length < (v.truc.apparition.max ?? 1)) this.faireVenir(v.truc, `v${this.numero}`)
      }
    for (const e of this.entites) {
      vivre(this, e, PAS)
      if (e.parole && (e.parole.reste -= PAS) <= 0) { e.parole = null; if (e.truc.auToucher?.marque) e.marques.delete(e.truc.auToucher.marque) }
    }
    if (++this.tours % 12 === 0) {
      croiser(this)
      trinquer(this, PAS * 12)
      this.ambiance.fete = this.entites.some((e) => e.truc.fete && !e.partant)
    }
    if (this.entites.some((e) => e.partant && e.opacite <= 0)) {
      const partis = new Set(this.entites.filter((e) => e.partant && e.opacite <= 0))
      this.entites = this.entites.filter((e) => !partis.has(e))
      this.offres = this.offres.filter((o) => !partis.has(o.proprio))
    }
  }

  /** Le visiteur touche quelqu'un. Une phrase n'utilise pas le hasard de la ville : toucher ne change pas la suite de son histoire. */
  toucher(e: Entite) {
    const { dit, etat, marque } = e.truc.auToucher ?? {}
    if (etat && !e.partant) this.forcerEtat(e, etat)
    if (dit?.length && marque) e.marques.add(marque)
    if (dit?.length) e.parole = { texte: dit[e.touches++ % dit.length]!, reste: DUREE_PAROLE }
  }

  forcerEtat(e: Entite, etat: string) {
    e.attente = 0
    changerEtat(this, e, etat)
  }
  positionOffre = positionOffre
}
