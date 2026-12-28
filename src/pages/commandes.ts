import type { Entite } from '@/moteur/entite'
import type { Ambiance } from '@/moteur/ambiance'
import { VUE_MIN, type Scene } from '@/rendu/scene'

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

/** Un choix dont le dernier bouton, « Cycle », laisse faire la ville : il relâche les autres, et eux l'arrêtent. */
function choixOuCycle(liste: { id: string; nom: string }[], actuel: () => string, choisir: (id: string) => void, cycle: { titre: string; lire: () => boolean; ecrire: (actif: boolean) => void }) {
  const c = choix(liste, () => (cycle.lire() ? '' : actuel()), (id) => { cycle.ecrire(false); choisir(id); maj() })
  const bouton = el('button', { type: 'button', textContent: 'Cycle', title: cycle.titre, onclick: () => { cycle.ecrire(!cycle.lire()); maj() } })
  const maj = () => { c.maj(); bouton.setAttribute('aria-pressed', String(cycle.lire())) }
  maj()
  return { boutons: [...c.boutons, bouton], maj }
}

/** Réglages du moment et de la météo, communs à la ville et au catalogue. */
export function reglagesAmbiance(a: () => Ambiance, change: () => void) {
  const moment = choixOuCycle(a().moments, () => a().moment.id, (id) => { a().choisirMoment(id); change() }, {
    titre: 'Le jour et la nuit se suivent', lire: () => a().cycle, ecrire: (v) => { a().cycle = v; change() },
  })
  const total = a().meteos.reduce((s, m) => s + m.chance, 0)
  const meteo = choixOuCycle(a().meteos, () => a().meteo.id, (id) => { a().choisirMeteo(id); change() }, {
    titre: a().meteos.map((m) => `${m.nom} : ${Math.round((m.chance / total) * 100)} %`).join('\n'),
    lire: () => a().cycleMeteo, ecrire: (v) => { a().cycleMeteo = v; if (v) a().tirerMeteo(); change() },
  })
  return { moment, meteo, maj: () => { moment.maj(); meteo.maj() } }
}

/** Petit écran, tenu dans un sens ou dans l'autre. Même condition que dans style.css. */
export const PETIT_ECRAN = '(max-width: 700px), (max-height: 500px)'

/** Panneau qu'on replie par son en-tête : en bas à gauche sur ordinateur, barre en haut sur téléphone. */
export function panneauRepliable(titre: string, infos: Node[], ...contenu: Node[]) {
  const corps = el('div', { className: 'corps', id: 'corps-menu' }, ...contenu)
  const entete = el('button', { type: 'button', className: 'entete' }, el('strong', { textContent: titre }), ...infos, el('span', { className: 'fleche', ariaHidden: 'true' }))
  entete.setAttribute('aria-controls', corps.id)
  const ouvrir = (o: boolean) => { corps.hidden = !o; entete.setAttribute('aria-expanded', String(o)) }
  entete.onclick = () => ouvrir(!!corps.hidden)
  ouvrir(!matchMedia(PETIT_ECRAN).matches)
  return { panneau: el('div', { className: 'panneau' }, entete, corps), ouvrir }
}

/** Un toucher : le doigt bouge de moins de tant de points, et se relève avant tant de millisecondes. */
const TOUCHER = { ecart: 8, duree: 500 }
/** Tolérance autour de celui qu'on vise, en points d'écran : un doigt est moins précis qu'une souris. */
const MARGE = { doigt: 18, souris: 4 }

/** Glisser déplace la vue ; la molette ou deux doigts zooment là où on vise. Toucher quelqu'un qui réagit appelle `toucher`. */
export function glisser(cible: HTMLElement, scene: Scene, agir: () => void = () => {}, toucher: (e: Entite) => void = () => {}) {
  const doigts = new Map<number, { x: number; y: number }>()
  /** Zoom en cours, gardé avec ses décimales : la scène, elle, arrondit. */
  let vue = 0
  /** Vitesse du doigt en pixels d'écran par ms, pour laisser filer la ville quand on la lance */
  let elan = 0, dernier = 0, file = 0
  const fraction = (x: number, y: number) => { const c = cible.getBoundingClientRect(); return [(x - c.left) / c.width, (y - c.top) / c.height] as const }
  const viser = (ev: PointerEvent) => scene.viser(...fraction(ev.clientX, ev.clientY), (ev.pointerType === 'mouse' ? MARGE.souris : MARGE.doigt) / cible.clientHeight)
  /** Départ du toucher en cours ; null dès que c'est un glissement ou un zoom */
  let appui: { x: number; y: number; t: number } | null = null
  const mesurer = () => {
    const [p, q = p] = [...doigts.values()] as [{ x: number; y: number }, { x: number; y: number }?]
    return { x: (p.x + q.x) / 2, y: (p.y + q.y) / 2, ecart: Math.hypot(p.x - q.x, p.y - q.y) }
  }
  const avancer = (dx: number) => { scene.camera -= (dx * scene.largeur) / cible.clientWidth }
  const arreter = () => { cancelAnimationFrame(file); file = 0 }

  cible.addEventListener('wheel', (ev) => {
    ev.preventDefault()
    agir()
    scene.zoomer(scene.hauteur * Math.exp(Math.max(-120, Math.min(120, ev.deltaY)) * 0.0012), ...fraction(ev.clientX, ev.clientY))
  }, { passive: false })
  cible.addEventListener('pointerdown', (ev) => {
    if (doigts.size >= 2) return
    agir()
    arreter()
    elan = 0
    dernier = ev.timeStamp
    vue = scene.hauteur
    doigts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY })
    appui = doigts.size === 1 && ev.button === 0 ? { x: ev.clientX, y: ev.clientY, t: ev.timeStamp } : null
    cible.setPointerCapture(ev.pointerId)
  })
  cible.addEventListener('pointermove', (ev) => {
    const doigt = doigts.get(ev.pointerId)
    if (!doigt) {
      if (ev.pointerType === 'mouse') cible.style.cursor = viser(ev) ? 'pointer' : ''
      return
    }
    if (appui && Math.hypot(ev.clientX - appui.x, ev.clientY - appui.y) > TOUCHER.ecart) appui = null
    const avant = mesurer()
    doigt.x = ev.clientX
    doigt.y = ev.clientY
    const apres = mesurer(), dx = apres.x - avant.x
    avancer(dx)
    scene.monter(scene.cameraY + ((apres.y - avant.y) * scene.hauteur) / cible.clientHeight)
    if (doigts.size === 2) {
      vue = Math.max(VUE_MIN, Math.min(scene.vueMax, (vue * Math.max(20, avant.ecart)) / Math.max(20, apres.ecart)))
      if (Math.round(vue) !== scene.hauteur) scene.zoomer(vue, ...fraction(apres.x, apres.y))
      elan = 0
    } else {
      const dt = Math.max(1, ev.timeStamp - dernier)
      elan += (dx / dt - elan) * Math.min(1, dt / 40)
    }
    dernier = ev.timeStamp
  })
  for (const fin of ['pointerup', 'pointercancel'] as const) cible.addEventListener(fin, (ev) => {
    if (!doigts.delete(ev.pointerId) || doigts.size) return
    if (appui && fin === 'pointerup' && ev.timeStamp - appui.t < TOUCHER.duree) {
      const e = viser(ev)
      if (e) toucher(e)
    }
    appui = null
    const calme = matchMedia('(prefers-reduced-motion: reduce)').matches
    if (fin === 'pointercancel' || ev.pointerType !== 'touch' || calme || ev.timeStamp - dernier > 60 || Math.abs(elan) < 0.05) return
    let avant = performance.now()
    const filer = (t: number) => {
      const dt = Math.max(0, Math.min(50, t - avant))
      avant = t
      avancer(elan * dt)
      elan *= Math.exp(-dt / 325)
      file = Math.abs(elan) > 0.02 ? requestAnimationFrame(filer) : 0
    }
    file = requestAnimationFrame(filer)
  })
  return () => doigts.size > 0 || file !== 0
}

export function montrerErreurs(erreurs: string[]) {
  if (erreurs.length) document.body.append(el('div', { className: 'erreurs', textContent: `Trucs écartés :\n${erreurs.join('\n')}` }))
}

/** Durée d'une image : 60 par seconde suffisent, même sur un écran qui en affiche 90 ou 120. */
const IMAGE = 1000 / 60
/** Dit s'il faut dessiner à l'instant `t` (ms). En moyenne, jamais plus de 60 fois par seconde. */
export function cadence() {
  let prochaine = -Infinity
  return (t: number) => {
    // L'écran n'est pas réglé au poil : un peu de tolérance évite de sauter des images à 60 Hz.
    if (t < prochaine - 3) return false
    prochaine = Math.max(prochaine + IMAGE, t)
    return true
  }
}

export function boucle(image: (dt: number) => void) {
  let avant = performance.now()
  const dessiner = cadence()
  const tour = (t: number) => {
    if (dessiner(t)) {
      const dt = Math.max(0, Math.min(0.1, (t - avant) / 1000))
      avant = t
      image(dt)
    }
    requestAnimationFrame(tour)
  }
  requestAnimationFrame(tour)
}
