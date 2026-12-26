import type { Contexte } from '@/moteur/types'
import { bascule, el } from './commandes'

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
    suivant.disabled = !a
    if (!a) { lofity?.pause(); return }
    if (!lofity) { titre.textContent = 'Chargement…'; await charger() }
    if (!voulue) { titre.textContent = ''; return }
    if (!lofity) { void allumer(false); titre.textContent = 'Musique indisponible'; return }
    if (commencee) lofity.reprendre()
    else { commencee = true; lofity.jouer(graine()) }
  }
  const bouton = bascule('Lecture', false, (a) => void allumer(a))
  const suivant = el('button', { type: 'button', textContent: 'Suivant', disabled: true, onclick: () => { if (commencee) lofity?.passer() } })
  // Le navigateur a pu refuser le son (chargement trop long, appel reçu) : le prochain geste le relance.
  addEventListener('pointerup', () => { if (voulue && commencee && !lofity?.enLecture) lofity?.reprendre() })

  return {
    commandes: [bouton, suivant, titre],
    get enLecture() { return voulue && !!lofity?.enLecture },
    /** Pose la question à l'ouverture. La musique se charge pendant ce temps, pour partir dès l'appui. */
    demander() {
      void charger()
      const repondre = (oui: boolean) => { boite.close(); if (oui) void allumer(true) }
      const boite = el('dialog', { className: 'question', onclose: () => boite.remove() },
        el('h1', { id: 'question-musique', textContent: 'Musique' }),
        el('div', { className: 'rang' },
          el('button', { type: 'button', textContent: 'On', onclick: () => repondre(true) }),
          el('button', { type: 'button', textContent: 'Off', onclick: () => repondre(false) })))
      boite.setAttribute('aria-labelledby', 'question-musique')
      document.body.append(boite)
      boite.showModal()
    },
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
