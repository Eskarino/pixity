import type { Contexte } from '@/moteur/types'
import { el } from './commandes'

/** La musique vient de Lofity, chargée en direct : un instrument ajouté là-bas s'entend ici sans rien changer. */
const LOFITY = 'https://lofity.tibop.fr/lofity.js'

/** Ce dont on se sert dans Lofity */
interface Lofity {
  readonly enLecture: boolean
  surMorceau?: (m: { titre: string; graine: number }) => void
  jouer(graine: number): void
  pause(): unknown
  reprendre(): unknown
  passer(): void
  regler(r: Reglages): void
}
interface Reglages { pluie: number; energie: number; lumiere: number }

/** Haut-parleur en pixels : des ondes quand la musique joue, une croix quand elle est coupée (voir `.son` dans style.css). */
const HAUT_PARLEUR = `<svg viewBox="0 0 16 12" width="32" height="24" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">
<path d="M0 4h3v4H0zM3 3h1v6H3zM4 2h1v8H4zM5 1h1v10H5zM6 0h1v12H6z"/>
<path class="ondes" d="M9 4h1v4H9zM11 2h1v1h-1zM12 3h1v6h-1zM11 9h1v1h-1z"/>
<path class="croix" d="M9 3h1v1H9zM10 4h1v1h-1zM11 5h2v2h-2zM13 4h1v1h-1zM14 3h1v1h-1zM10 7h1v1h-1zM9 8h1v1H9zM13 7h1v1h-1zM14 8h1v1h-1z"/></svg>`

/** Ce que la ville fait à la musique, de 0 à 1. Sous 0,3 d'énergie, Lofity fait taire la batterie. */
export const ecouterVille = (c: Pick<Contexte, 'nuit' | 'pluie' | 'brume'>): Reglages => ({
  pluie: c.pluie * 0.25,
  energie: 0.65 - 0.3 * c.nuit,
  lumiere: 0.6 - 0.2 * c.nuit - 0.3 * c.brume,
})

/** Les morceaux s'enchaînent sans fin ; la graine de la ville choisit le premier. */
export function creerMusique(graine: () => number) {
  let lofity: Lofity | undefined, chargement: Promise<void> | undefined
  let voulue = false, commencee = false
  let reglages: Reglages | undefined
  const titre = el('span')
  const charger = () => (chargement ??= import(/* @vite-ignore */ LOFITY)
    .then(async (m: { creerLofity(): Promise<Lofity> }) => {
      lofity = await m.creerLofity()
      // Le titre mène au morceau dans Lofity : pratique pour le garder, ou pour dire lequel ne plaît pas.
      lofity.surMorceau = (m) => titre.replaceChildren(el('a', { href: `https://lofity.tibop.fr/?graine=${m.graine}`, target: '_blank', rel: 'noopener', textContent: m.titre }))
      if (reglages) lofity.regler(reglages)
    })
    .catch(() => { chargement = undefined }))

  async function allumer(a: boolean) {
    voulue = a
    bouton.setAttribute('aria-pressed', String(a))
    bouton.title = a ? 'Couper la musique' : 'Mettre la musique'
    suivant.disabled = !a
    if (!a) { lofity?.pause(); return }
    if (!lofity) { titre.textContent = 'Chargement…'; bouton.ariaBusy = 'true'; await charger(); bouton.ariaBusy = null }
    if (!voulue) { titre.textContent = ''; return }
    if (!lofity) { void allumer(false); titre.textContent = bouton.title = 'Musique indisponible'; return }
    if (commencee) lofity.reprendre()
    else { commencee = true; lofity.jouer(graine()) }
  }
  const bouton = el('button', { type: 'button', className: 'son', title: 'Mettre la musique', ariaLabel: 'Musique', innerHTML: HAUT_PARLEUR, onclick: () => void allumer(!voulue) })
  bouton.setAttribute('aria-pressed', 'false')
  const suivant = el('button', { type: 'button', textContent: 'Suivant', disabled: true, onclick: () => { if (commencee) lofity?.passer() } })
  // Le navigateur a pu refuser le son (chargement trop long, appel reçu) : le prochain geste le relance.
  addEventListener('pointerup', () => { if (voulue && commencee && !lofity?.enLecture) lofity?.reprendre() })

  return {
    /** À poser dans le coin de l'écran */
    bouton,
    commandes: [suivant, titre],
    /** Charge Lofity en avance, pour que la musique parte dès l'appui. */
    preparer() { void charger() },
    /** Nouvelle ville, nouveau morceau. */
    changerVille() {
      if (voulue && commencee) lofity?.jouer(graine())
      else commencee = false
    },
    /** À chaque image : la musique suit l'heure et la météo. */
    suivre(c: Contexte) {
      const r = ecouterVille(c), avant = reglages
      if (avant && (Object.keys(r) as (keyof Reglages)[]).every((k) => Math.abs(r[k] - avant[k]) < 0.01)) return
      reglages = r
      lofity?.regler(r)
    },
  }
}
