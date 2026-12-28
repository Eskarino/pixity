import { ACTIONS } from './comportement'
import { TYPES_CHEMIN, ZONES, type DefMeteo, type DefMoment, type DefTruc } from './types'

/** Tous les fichiers de ces dossiers sont trouvés tout seuls. Un nom qui commence par « _ » est ignoré. */
const fichiersTrucs = import.meta.glob(['../trucs/**/*.ts', '!../trucs/**/_*.ts'], { import: 'default' })
const fichiersImages = import.meta.glob('../trucs/**/*.{png,webp}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>
const fichiersMoments = import.meta.glob('../moments/*.ts', { eager: true, import: 'default' }) as Record<string, DefMoment>
const fichiersMeteos = import.meta.glob('../meteos/*.ts', { eager: true, import: 'default' }) as Record<string, DefMeteo>

export interface Bibliotheque { trucs: DefTruc[]; erreurs: string[] }

const parOrdre = (a: { ordre: number }, b: { ordre: number }) => a.ordre - b.ordre
export const MOMENTS = Object.values(fichiersMoments).sort(parOrdre)
export const METEOS = Object.values(fichiersMeteos).sort(parOrdre)

/** Liste les erreurs d'un truc, en clair. */
export function verifierTruc(t: DefTruc | undefined): string[] {
  if (!t?.id) return ['le fichier doit finir par « export default definirTruc({ id: ... }) »']
  const e: string[] = []
  if (!t.apparition?.ou?.length) e.push('apparition.ou est vide')
  for (const z of t.apparition?.ou ?? []) if (!ZONES.includes(z)) e.push(`zone inconnue « ${z} » (possibles : ${ZONES.join(', ')})`)
  const d = t.deplacement
  if (d?.mode === 'chemins') for (const c of d.emprunte) if (!TYPES_CHEMIN.includes(c)) e.push(`chemin inconnu « ${c} »`)
  const auCiel = t.apparition?.ou?.some((z) => z.startsWith('ciel') || z === 'voie' || z === 'horizon')
  if (auCiel && d?.mode !== 'vol') e.push("un truc du ciel doit avoir deplacement: { mode: 'vol', ... }")
  if (d?.mode === 'vol' && !auCiel) e.push("un truc qui vole doit apparaître dans 'ciel', 'ciel-lointain', 'voie' ou 'horizon'")
  const c = t.comportement
  if (d && !c) e.push('il a un déplacement mais pas de comportement')
  if (c) {
    const existe = (nom: string, ou: string) => {
      if (nom !== 'partir' && !c.etats[nom]) e.push(`${ou} mène à l'état inconnu « ${nom} »`)
    }
    existe(c.depart, 'depart')
    for (const [nom, etat] of Object.entries(c.etats)) {
      if (!ACTIONS[etat.action]) e.push(`état ${nom} : action inconnue « ${etat.action} » (possibles : ${Object.keys(ACTIONS).join(', ')})`)
      if (etat.action === 'utiliser' && !t.recherche?.[etat.besoin ?? '']) e.push(`état ${nom} : le besoin « ${etat.besoin} » n'est pas dans recherche`)
      if (etat.action === 'marcher' && d?.mode !== 'chemins') e.push(`état ${nom} : marcher demande deplacement.mode 'chemins'`)
      if (etat.action === 'voler' && d?.mode !== 'vol') e.push(`état ${nom} : voler demande deplacement.mode 'vol'`)
      if (etat.action === 'utiliser' && !d) e.push(`état ${nom} : utiliser demande un deplacement`)
      for (const s of typeof etat.puis === 'string' ? [etat.puis] : Object.keys(etat.puis ?? {})) existe(s, `${nom}.puis`)
      if (etat.sinon) existe(etat.sinon, `${nom}.sinon`)
    }
  }
  if (t.chezSoi) {
    if (!t.apparition?.piece) e.push('chezSoi demande apparition.piece')
    if (c?.etats[t.chezSoi.retour]?.action !== 'rentrer') e.push(`chezSoi.retour : « ${t.chezSoi.retour} » n'est pas un état d'action « rentrer »`)
  }
  if (t.auRepos && !t.recherche?.[t.auRepos]) e.push(`auRepos : « ${t.auRepos} » n'est pas dans recherche`)
  if (t.auToucher?.etat && !c?.etats[t.auToucher.etat]) e.push(`auToucher mène à l'état inconnu « ${t.auToucher.etat} »`)
  for (const r of t.reactions ?? []) if (r.etat && !c?.etats[r.etat]) e.push(`une réaction mène à l'état inconnu « ${r.etat} »`)
  return e
}

/** Charge la bibliothèque. Un truc cassé est écarté et signalé, sans empêcher la ville de tourner. */
export async function chargerBibliotheque(): Promise<Bibliotheque> {
  const trucs: DefTruc[] = []
  const erreurs: string[] = []
  for (const [fichier, charger] of Object.entries(fichiersTrucs).sort(([a], [b]) => (a < b ? -1 : 1))) {
    const court = fichier.replace('../', '')
    try {
      const truc = (await charger()) as DefTruc
      const problemes = verifierTruc(truc)
      if (truc?.id && trucs.some((t) => t.id === truc.id)) problemes.push(`l'id « ${truc.id} » est déjà pris`)
      if (truc?.apparence && 'png' in truc.apparence) {
        const dossier = fichier.slice(0, fichier.lastIndexOf('/') + 1)
        for (const cle of ['png', 'pngLumineux'] as const) {
          const nom = truc.apparence[cle]
          if (!nom || nom.startsWith('data:')) continue
          const url = fichiersImages[dossier + nom]
          if (url) truc.apparence[cle] = url
          else problemes.push(`image « ${nom} » introuvable à côté du fichier`)
        }
      }
      if (problemes.length) erreurs.push(...problemes.map((p) => `${court} : ${p}`))
      else trucs.push(truc)
    } catch (err) {
      erreurs.push(`${court} : ${err instanceof Error ? err.message : err}`)
    }
  }
  for (const e of erreurs) console.error('[truc écarté]', e)
  return { trucs, erreurs }
}
