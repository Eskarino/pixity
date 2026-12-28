import './style.css'
import { Ambiance } from '@/moteur/ambiance'
import type { Entite } from '@/moteur/entite'
import { Monde, PARALLAXE } from '@/moteur/monde'
import { chargerBibliotheque, METEOS, MOMENTS } from '@/moteur/registre'
import { definirTruc, SOL, type DefTruc } from '@/moteur/types'
import { Debug, libelle } from '@/rendu/debug'
import { Scene } from '@/rendu/scene'
import { chargerPlanches, stylesDe } from '@/rendu/visuel'
import { bascule, boucle, choix, el, glisser, montrerErreurs, reglagesAmbiance } from './commandes'
import { compterVisite } from './visite'

const params = new URLSearchParams(location.search)
const parent = document.querySelector<HTMLElement>('#scene')!, liste = document.querySelector<HTMLElement>('#liste')!, fiche = document.querySelector<HTMLElement>('#fiche')!
const { trucs, erreurs } = await chargerBibliotheque()
montrerErreurs(erreurs)
await chargerPlanches(trucs)

const scene = new Scene()
await scene.demarrer(parent)
const visite = compterVisite(params.get('visite'))
const debug = new Debug(scene, parent)
debug.options = { etats: true, chemins: false, offres: true }

const CENTRE = 700
const ambiance = new Ambiance(MOMENTS, METEOS, params.get('moment') ?? 'nuit', params.get('meteo') ?? 'beau')
let truc = trucs.find((t) => t.id === params.get('truc')) ?? trucs[0]!
let monde: Monde, sujet: Entite, exemplaire = 1, suivre = true, venus = 0

/** Plots d'essai : ils offrent tout ce que le truc recherche, sans qu'il ait besoin de la ville. */
function plots(t: DefTruc): DefTruc[] {
  return Object.entries(t.recherche ?? {}).map(([besoin, r]) => {
    const { service, etiquettes } = typeof r === 'string' ? { service: r, etiquettes: undefined } : r
    return definirTruc({
      id: `plot-${besoin}`, nom: service, categorie: 'decor', apparition: { ou: ['trottoir'], frequence: 0 }, taille: { l: 22, h: 3 },
      offre: [{ service, etiquettes, x: 11, y: 1 }],
      apparence: { dessiner(p) { p.rect(0, 0, 22, 3, '#8d89b4'); p.brille(2, 0, 18, 1, '#5cff9d') } },
    })
  })
}

function installer() {
  venus = 0
  monde = new Monde(exemplaire, 1400, ambiance)
  if (!truc.deplacement) {
    const aerien = truc.apparition.ou[0] === 'aerien'
    sujet = monde.ajouter(truc, 'sujet', { x: CENTRE, largeur: truc.apparition.ou[0] === 'galerie' ? 300 : 130, piliers: [2, 146, 290] })
    if (aerien) sujet.y = 120 + sujet.taille.h
    sujet.x = CENTRE - Math.round(sujet.taille.l / 2)
    monde.tracerReseau()
  } else if (truc.apparition.ou[0] === 'interieur') {
    // Il ne vit que dans une pièce : on lui bâtit une maison qui en a une.
    for (const t of trucs) {
      if (t.categorie !== 'batiment' || !t.chemins) continue
      const maison = monde.ajouter(t, 'maison', { x: CENTRE - 65, largeur: 130 })
      if (t.chemins(maison.moi).some((c) => c.type === 'interieur' && c.piece === truc.apparition.piece)) break
      monde.entites = monde.entites.filter((e) => e !== maison)
      monde.offres = monde.offres.filter((o) => o.proprio !== maison)
    }
    monde.tracerReseau()
    sujet = monde.faireVenir(truc, 'sujet', CENTRE)!
  } else {
    plots(truc).forEach((p, i) => monde.ajouter(p, String(i), { x: CENTRE + (i % 2 ? 1 : -1) * (55 + 60 * (i >> 1)), y: SOL + 3 }))
    monde.tracerReseau()
    sujet = monde.faireVenir(truc, 'sujet', CENTRE)!
    sujet.opacite = 1
  }
  // « Un autre » montre aussi ce qui change d'une visite à l'autre.
  scene.visite = visite + exemplaire - 1
  scene.montrer(monde)
  scene.camera = CENTRE - scene.largeur / 2
  history.replaceState(null, '', `?truc=${truc.id}`)
  decrire()
}

const etatVivant = el('p', { className: 'etat' })
const section = (titre: string, ...contenu: Node[]) => el('section', {}, el('h2', { textContent: titre }), ...contenu)
const puces = (lignes: string[]) => (lignes.length ? el('ul', {}, ...lignes.map((l) => el('li', { textContent: l }))) : el('p', { textContent: 'Rien.' }))
const boutons = (noms: string[], agir: (nom: string) => void) => el('div', { className: 'rang' }, ...noms.map((n) => el('button', { type: 'button', textContent: n, onclick: () => agir(n) })))
const reglages = reglagesAmbiance(() => ambiance, () => {})

function decrire() {
  const compte = new Map<string, number>()
  for (const o of monde.offres) if (o.proprio === sujet) {
    const cle = o.def.service + (o.def.pour ? ` (pour : ${o.def.pour.join(', ')})` : '')
    compte.set(cle, (compte.get(cle) ?? 0) + (o.def.places ?? 1))
  }
  const marques = [...new Set((truc.reactions ?? []).flatMap((r) => (r.marque ? [r.marque] : [])))]
  const a = truc.apparition
  const styles = stylesDe([truc]), choixStyle = choix(styles, () => scene.style || styles[0]!.id, (id) => { scene.style = id })
  const visiteurs = trucs.filter((t) => t.deplacement && t !== truc)
  fiche.replaceChildren(
    el('div', {}, el('h1', { textContent: truc.nom }), el('p', { textContent: `${truc.categorie}${truc.etiquettes?.length ? ' · ' + truc.etiquettes.join(', ') : ''}` })),
    ...(truc.comportement ? [
      section('En ce moment', etatVivant),
      section('Forcer un état', boutons(Object.keys(truc.comportement.etats), (n) => { if (monde.entites.includes(sujet)) monde.forcerEtat(sujet, n) })),
    ] : []),
    ...(marques.length ? [section('Marques', el('div', { className: 'rang' }, ...marques.map((m) => bascule(m, sujet.marques.has(m), (v) => { v ? sujet.marques.add(m) : sujet.marques.delete(m) }))))] : []),
    section('Exemplaire', el('div', { className: 'rang' },
      el('button', { type: 'button', textContent: 'Un autre', onclick: () => { exemplaire++; installer() } }),
      ...(truc.deplacement ? [bascule('Caméra suiveuse', suivre, (v) => { suivre = v })] : []))),
    ...(styles.length > 1 ? [section('Style', el('div', { className: 'rang' }, ...choixStyle.boutons))] : []),
    section('Faire venir', boutons(visiteurs.map((t) => t.id), (id) => { const v = monde.faireVenir(trucs.find((t) => t.id === id)!, `venu${venus++}`, CENTRE - 120); if (v) v.opacite = 1 })),
    section('Offre', puces([...compte].map(([s, n]) => `${s} × ${n}`))),
    section('Recherche', puces(Object.entries(truc.recherche ?? {}).map(([b, r]) => `${b} : ${typeof r === 'string' ? r : r.service + (r.etiquettes ? ` + ${r.etiquettes.join(', ')}` : '')}`))),
    section('Apparition', el('p', { textContent: `${a.ou.join(', ')} · ${a.toutesLes ? `toutes les ${a.toutesLes.join(' à ')} s` : `fréquence ${a.frequence}`}${a.max ? ` · max ${a.max}` : ''}` })),
    section('Moment', el('div', { className: 'rang' }, ...reglages.moment.boutons)),
    section('Météo', el('div', { className: 'rang' }, ...reglages.meteo.boutons)),
    section('Debug', el('div', { className: 'rang' },
      bascule('États', debug.options.etats, (v) => { debug.options.etats = v }),
      bascule('Chemins', debug.options.chemins, (v) => { debug.options.chemins = v }),
      bascule('Offres', debug.options.offres, (v) => { debug.options.offres = v }))),
  )
}

function lister() {
  const categories = [...new Set(trucs.map((t) => t.categorie))]
  liste.replaceChildren(el('h1', { textContent: 'Catalogue' }), el('a', { href: 'index.html', textContent: 'Voir la ville' }),
    ...categories.flatMap((c) => [el('h2', { textContent: c }), ...trucs.filter((t) => t.categorie === c).map((t) => {
      const b = el('button', { type: 'button', textContent: t.nom, onclick: () => { truc = t; exemplaire = 1; installer(); lister() } })
      b.setAttribute('aria-pressed', String(t === truc))
      return b
    })]))
}

scene.zoomer(360) // plus près que la ville : on vient voir un truc en détail
installer()
lister()
const glisse = glisser(scene.app.canvas, scene, undefined, (e) => monde.toucher(e))
scene.app.canvas.addEventListener('pointerdown', () => { suivre = false })
let texteVu = ''
boucle((dt) => {
  monde.avancer(dt)
  if (!monde.entites.includes(sujet)) { sujet = monde.faireVenir(truc, `retour${venus++}`, CENTRE) ?? sujet }
  if (suivre && truc.deplacement && !glisse()) {
    const voulu = sujet.x - scene.largeur / 2
    if (sujet.plan === 'rue') scene.camera += monde.reseau.ecart(scene.camera, voulu) * Math.min(1, dt * 3)
    else if (sujet.plan !== 'horizon') scene.camera = voulu / PARALLAXE[sujet.plan].x
  }
  const texte = `${libelle(sujet)} · pose ${sujet.pose}`
  if (texte !== texteVu) etatVivant.textContent = texteVu = texte
  scene.dessiner(dt)
  debug.dessiner(monde)
})
if (import.meta.env.DEV) Object.assign(window, { catalogue: { scene, get monde() { return monde }, get sujet() { return sujet } } })
