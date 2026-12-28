import './style.css'
import { Ambiance } from '@/moteur/ambiance'
import { Alea } from '@/moteur/hasard'
import { genererVille, reglerFoule, type Galeries } from '@/moteur/generateur'
import type { Monde } from '@/moteur/monde'
import { chargerBibliotheque, METEOS, MOMENTS } from '@/moteur/registre'
import { Debug } from '@/rendu/debug'
import { Scene } from '@/rendu/scene'
import { chargerPlanches, stylesDe } from '@/rendu/visuel'
import { bascule, boucle, choix, el, glisser, montrerErreurs, panneauRepliable, PETIT_ECRAN, rang, reglagesAmbiance } from './commandes'
import { compterVisite } from './visite'
import { creerMusique } from './musique'

const params = new URLSearchParams(location.search)
const parent = document.querySelector<HTMLElement>('#scene')!
const { trucs, erreurs } = await chargerBibliotheque()
montrerErreurs(erreurs)
await chargerPlanches(trucs)

const scene = new Scene()
await scene.demarrer(parent)
const debug = new Debug(scene, parent)

const auHasard = () => Math.floor(Math.random() * 1e5) + 1
/** Une autre ville à chaque visite, sauf si l'adresse en désigne une. */
let graine = Number(params.get('graine')) || auHasard()
let monde: Monde
let defile = !params.has('fixe') && !matchMedia('(prefers-reduced-motion: reduce)').matches
const GALERIES: { id: Galeries; nom: string }[] = [{ id: 'aucune', nom: 'Aucune' }, { id: 'quelques', nom: 'Par endroits' }, { id: 'beaucoup', nom: 'Beaucoup' }]
let galeries = GALERIES.find((g) => g.id === params.get('galeries'))?.id ?? 'quelques'
/** `id` multiplie la `frequence` des habitants. */
const FOULES = [{ id: '0.5', nom: 'Désert' }, { id: '1', nom: 'Calme' }, { id: '2', nom: 'Normal' }, { id: '3', nom: 'Animé' }, { id: '5', nom: 'Foule' }]
const FOULE_NORMALE = '2'
let foule = FOULES.find((f) => f.id === params.get('passants'))?.id ?? FOULE_NORMALE
/** Façons de dessiner les habitants : proposées par les trucs eux-mêmes. */
const STYLES = stylesDe(trucs), STYLE_NORMAL = STYLES[0]?.id ?? ''
scene.style = STYLES.find((s) => s.id === params.get('style'))?.id ?? STYLE_NORMAL
scene.visite = compterVisite(params.get('visite'))
/** Vrai pendant que la caméra revient en douceur au cadrage normal */
let recadre = false

function generer() {
  // La graine donne toujours la même ville : l'ambiance n'est appliquée qu'après.
  const ambiance = new Ambiance(MOMENTS, METEOS)
  const heure = monde?.ambiance.heure
  // Sans précision dans l'adresse, le temps passe et la météo change. Un lien qui fixe un moment le garde.
  ambiance.cycle = monde?.ambiance.cycle ?? (params.has('cycle') || !params.has('moment'))
  ambiance.cycleMeteo = monde?.ambiance.cycleMeteo ?? (params.has('cycle-meteo') || !params.has('meteo'))
  ambiance.sort = new Alea(Math.random())
  const { moment, meteo } = monde ? { moment: monde.ambiance.moment.id, meteo: monde.ambiance.meteo.id } : { moment: params.get('moment') ?? 'crepuscule', meteo: params.get('meteo') ?? 'beau' }
  monde = genererVille(graine, trucs, ambiance, galeries, Number(foule))
  ambiance.choisirMoment(moment, 0)
  if (ambiance.cycle && heure !== undefined) ambiance.heure = heure
  ambiance.choisirMeteo(meteo, 0)
  scene.montrer(monde)
}
// L'écran de chargement doit être peint avant : la page est figée tant que la ville se construit.
await new Promise((suite) => requestAnimationFrame(() => setTimeout(suite)))
generer()
scene.camera = Number(params.get('x')) || 0
scene.zoomer(Number(params.get('vue')) || scene.vueNormale)
scene.monter(Number(params.get('y')) || 0)

/** L'adresse décrit la ville : on peut la garder ou la partager. */
function noterAdresse() {
  const p = new URLSearchParams({ graine: String(graine), moment: monde.ambiance.moment.id, meteo: monde.ambiance.meteo.id })
  if (galeries !== 'quelques') p.set('galeries', galeries)
  if (foule !== FOULE_NORMALE) p.set('passants', foule)
  if (scene.style !== STYLE_NORMAL) p.set('style', scene.style)
  if (monde.ambiance.cycle) p.set('cycle', '')
  if (monde.ambiance.cycleMeteo) p.set('cycle-meteo', '')
  if (debug.options.etats) p.set('debug', '')
  history.replaceState(null, '', `?${p}`)
}

const musique = creerMusique(() => graine)
const saisie = el('input', { type: 'number', value: String(graine), title: 'Graine' })
saisie.setAttribute('aria-label', 'Graine')
const changer = (g: number) => { graine = g; saisie.value = String(g); generer(); musique.changerVille(); noterAdresse() }
saisie.onchange = () => changer(Math.abs(Math.floor(Number(saisie.value))) || 1)
const reglages = reglagesAmbiance(() => monde.ambiance, noterAdresse)

if (params.has('debug')) debug.options = { etats: true, chemins: params.get('debug') === 'tout', offres: params.get('debug') === 'tout' }
const horloge = el('span', { className: 'horloge', title: 'Heure de la ville' }), temps = el('span', { className: 'temps' })
const choixGaleries = choix(GALERIES, () => galeries, (id) => { galeries = id as Galeries; generer(); noterAdresse() })
const choixFoule = choix(FOULES, () => foule, (id) => { foule = id; reglerFoule(monde, trucs, Number(id)); noterAdresse() })
const choixStyle = choix(STYLES, () => scene.style, (id) => { scene.style = id; noterAdresse() })
const { panneau, ouvrir } = panneauRepliable('Pixity', [horloge, temps],
  rang('Graine', saisie, el('button', { type: 'button', textContent: 'Nouvelle ville', onclick: () => changer(auHasard()) }),
    bascule('Défilement', defile, (a) => { defile = a })),
  rang('Musique', ...musique.commandes),
  rang('Galeries', ...choixGaleries.boutons),
  rang('Passants', ...choixFoule.boutons),
  ...(STYLES.length > 1 ? [rang('Style', ...choixStyle.boutons)] : []),
  rang('Vue', el('button', { type: 'button', textContent: 'Normale', onclick: () => { recadre = true } }), el('span', { textContent: matchMedia('(pointer: coarse)').matches ? 'deux doigts pour zoomer' : 'molette pour zoomer' })),
  rang('Moment', ...reglages.moment.boutons),
  rang('Météo', ...reglages.meteo.boutons),
  rang('Debug',
    bascule('États', debug.options.etats, (a) => { debug.options.etats = a; noterAdresse() }),
    bascule('Chemins', debug.options.chemins, (a) => { debug.options.chemins = a }),
    bascule('Offres', debug.options.offres, (a) => { debug.options.offres = a }),
    el('a', { href: 'catalogue.html', textContent: 'Catalogue' })),
)
if (!params.has('sansmenu')) {
  document.body.append(panneau, musique.bouton)
  musique.preparer()
  // Sur téléphone, la barre du menu cache le haut de la ville.
  new ResizeObserver(() => { scene.couvert = matchMedia(PETIT_ECRAN).matches ? panneau.firstElementChild!.getBoundingClientRect().bottom : 0 }).observe(panneau)
}

const glisse = glisser(scene.app.canvas, scene, () => {
  recadre = false
  // Sur téléphone le menu couvre la ville : la toucher le referme.
  if (matchMedia(PETIT_ECRAN).matches) ouvrir(false)
}, (e) => monde.toucher(e))
/** Écran de chargement (`index.html`) : il s'efface une fois la première image de la ville dessinée. */
let chargement = document.querySelector<HTMLElement>('#chargement')
boucle((dt) => {
  if (defile && !glisse()) scene.camera += dt * 9
  if (recadre) {
    const t = Math.min(1, dt * 4), voulue = scene.vueNormale, dv = voulue - scene.hauteur, avant = scene.hauteur
    // Au moins un pixel par image, sinon l'arrondi arrête le zoom avant la fin.
    scene.zoomer(Math.abs(dv) < 2 ? voulue : avant + Math.sign(dv) * Math.max(1, Math.abs(dv) * t))
    scene.monter(scene.cameraY * (1 - t))
    if (scene.hauteur === avant && scene.cameraY < 0.5) recadre = false
  }
  monde.avancer(dt)
  musique.suivre(monde.ambiance.contexte)
  const h = monde.ambiance.heure, heure = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 6) * 10).padStart(2, '0')}`
  if (horloge.textContent !== heure) horloge.textContent = heure
  const ciel = `${monde.ambiance.moment.nom} · ${monde.ambiance.meteo.nom}`
  if (temps.textContent !== ciel) temps.textContent = ciel
  scene.dessiner(dt)
  debug.dessiner(monde)
  if (chargement) {
    const ecran = chargement
    chargement = null
    ecran.classList.add('fini')
    setTimeout(() => ecran.remove(), 600)
  }
})
if (import.meta.env.DEV) Object.assign(window, { ville: { scene, get monde() { return monde } } })
