import type { Ambiance } from '@/moteur/ambiance'
import type { Scene } from '@/rendu/scene'

export function el<K extends keyof HTMLElementTagNameMap>(nom: K, props: Partial<HTMLElementTagNameMap[K]> = {}, ...enfants: (Node | string)[]): HTMLElementTagNameMap[K] {
  const e = Object.assign(document.createElement(nom), props)
  e.append(...enfants)
  return e
}
export const rang = (titre: string, ...enfants: Node[]) => el('div', { className: 'rang' }, el('span', { className: 'titre', textContent: titre }), ...enfants)

export function bascule(texte: string, actif: boolean, agir: (actif: boolean) => void): HTMLButtonElement {
  const b = el('button', { type: 'button', textContent: texte })
  b.setAttribute('aria-pressed', String(actif))
  b.onclick = () => {
    const a = b.getAttribute('aria-pressed') !== 'true'
    b.setAttribute('aria-pressed', String(a))
    agir(a)
  }
  return b
}

/** Un bouton par choix, un seul actif. `actuel` est relu à chaque rafraîchissement. */
export function choix(liste: { id: string; nom: string }[], actuel: () => string, choisir: (id: string) => void) {
  const boutons = liste.map((c) => el('button', { type: 'button', textContent: c.nom, onclick: () => { choisir(c.id); maj() } }))
  const maj = () => boutons.forEach((b, i) => b.setAttribute('aria-pressed', String(liste[i]!.id === actuel())))
  maj()
  return { boutons, maj }
}

/** Réglages du moment et de la météo, communs à la ville et au catalogue. */
export function reglagesAmbiance(a: () => Ambiance, change: () => void) {
  const moment = choix(a().moments, () => a().moment.id, (id) => { a().choisirMoment(id); change() })
  const meteo = choix(a().meteos, () => a().meteo.id, (id) => { a().choisirMeteo(id); change() })
  return { moment, meteo, maj: () => { moment.maj(); meteo.maj() } }
}

/** Glisser déplace la vue, la molette zoome vers le curseur. */
export function glisser(cible: HTMLElement, scene: Scene, agir: () => void = () => {}) {
  let depart: { x: number; y: number; camera: number; cameraY: number } | null = null
  cible.addEventListener('wheel', (ev) => {
    ev.preventDefault()
    agir()
    const c = cible.getBoundingClientRect()
    scene.zoomer(scene.hauteur * Math.exp(Math.max(-120, Math.min(120, ev.deltaY)) * 0.0012), (ev.clientX - c.left) / c.width, (ev.clientY - c.top) / c.height)
  }, { passive: false })
  cible.addEventListener('pointerdown', (ev) => { agir(); depart = { x: ev.clientX, y: ev.clientY, camera: scene.camera, cameraY: scene.cameraY }; cible.setPointerCapture(ev.pointerId) })
  cible.addEventListener('pointermove', (ev) => { 
    if (!depart) return
    scene.camera = depart.camera - ((ev.clientX - depart.x) * scene.largeur) / cible.clientWidth
    scene.monter(depart.cameraY + ((ev.clientY - depart.y) * scene.hauteur) / cible.clientHeight)
  })
  for (const fin of ['pointerup', 'pointercancel']) cible.addEventListener(fin, () => { depart = null })
  return () => depart !== null
}

export function montrerErreurs(erreurs: string[]) {
  if (erreurs.length) document.body.append(el('div', { className: 'erreurs', textContent: `Trucs écartés :\n${erreurs.join('\n')}` }))
}

export function boucle(image: (dt: number) => void) {
  let avant = performance.now()
  const tour = (t: number) => {
    const dt = Math.max(0, Math.min(0.1, (t - avant) / 1000))
    avant = t
    image(dt)
    requestAnimationFrame(tour)
  }
  requestAnimationFrame(tour)
}
