import type { Alea } from '@/moteur/hasard'
import { definirTruc, type DefTruc, type Geste, type Offre } from '@/moteur/types'
import type { Pinceau } from '@/rendu/pinceau'
import { accrochesImmeuble, cheminsImmeuble, dessinerImmeuble, eclaireBoutique, offresImmeuble, planImmeuble, toitLibreImmeuble, type PlanImmeuble, type Toit } from './immeuble'

/** La salle à dessiner : son coin en haut à gauche, sa largeur, le niveau du sol et son milieu. */
export interface Salle { x: number; y: number; l: number; sol: number; cx: number }

/** Ce qui distingue un restaurant d'un autre. Le comptoir, les tabourets, les clients et l'immeuble sont les mêmes pour tous. */
export interface Restaurant<D> {
  id: string
  nom: string
  /** Les restaurants se partagent un poids total de 1 : en ajouter un, c'est en retirer aux autres. */
  frequence: number
  toits?: Toit[]
  /** Enseignes verticales de l'immeuble */
  enseignes: string[]
  /** Encadrement, mur du fond, haut du mur */
  murs: [string, string, string]
  /** Dessus, façade et lattes du comptoir, puis assise des tabourets */
  comptoir: [string, string, string, string]
  /** Lueur de la salle */
  lueur: string
  /** Ce que deux voisins de comptoir font parfois ensemble */
  geste?: Geste
  /** Ce qui change d'un exemplaire à l'autre */
  creer(alea: Alea): D
  /** Derrière le comptoir : étagères, cuisinier... */
  salle(p: Pinceau, s: Salle, moi: D & { sieges: number[] }): void
  /** Sur le comptoir et devant la façade : plats, auvent, enseigne... */
  facade(p: Pinceau, s: Salle, moi: D & { sieges: number[] }): void
}

/** Un restaurant à comptoir, au rez-de-chaussée d'un immeuble. */
export function definirRestaurant<D extends object>(r: Restaurant<D>): DefTruc {
  return definirTruc<PlanImmeuble & D & { sieges: number[] }>({
    id: r.id,
    nom: r.nom,
    categorie: 'batiment',
    etiquettes: ['restaurant', 'boutique'],
    apparition: { ou: ['rue'], frequence: r.frequence, largeur: [90, 150], superposable: true },

    creer(alea, place) {
      const plan = planImmeuble(alea, place, { toits: r.toits, enseignes: r.enseignes })
      const { x, l } = plan.boutique, sieges: number[] = []
      for (let s = x + 13; s < x + l - 8; s += 14) sieges.push(s)
      return { ...plan, sieges, ...r.creer(alea) }
    },
    taille: (moi) => ({ l: moi.l, h: moi.h }),

    offre: (moi) => [
      ...offresImmeuble(moi),
      ...moi.sieges.map((x): Offre => ({ service: 'repas', x, y: moi.h, pour: ['humain'], pose: 'assis', geste: r.geste })),
      // Les restes, pour qui est petit et patient
      { service: 'gamelle', x: moi.boutique.x + moi.boutique.l - 3, y: moi.h + 2, pour: ['petit'] },
      { service: 'abri', x: moi.boutique.x + 5, y: moi.h, places: 2 },
    ],
    chemins: cheminsImmeuble,
    accroches: accrochesImmeuble,
    toitLibre: toitLibreImmeuble,
    eclaire: eclaireBoutique,

    apparence: {
      dessiner(p, moi) {
        dessinerImmeuble(p, moi)
        const { x, y, l } = moi.boutique, sol = moi.h, s: Salle = { x, y, l, sol, cx: Math.round(x + l / 2) }
        const [cadre, fond, haut] = r.murs, [dessus, face, lattes, assise] = r.comptoir
        p.rect(x, y + 8, l, 42, cadre)
        p.brille(x + 2, y + 10, l - 4, 28, fond)
        p.brille(x + 2, y + 10, l - 4, 5, haut)
        r.salle(p, s, moi)
        p.brille(x + 1, sol - 16, l - 2, 3, dessus)
        p.rect(x + 1, sol - 13, l - 2, 13, face)
        p.ombre(x + 1, sol - 13, l - 2, 3, 0.35)
        for (let i = x + 4; i < x + l - 3; i += 6) p.rect(i, sol - 11, 1, 11, lattes)
        for (const t of moi.sieges) {
          p.rect(t - 3, sol - 7, 6, 2, assise)
          p.rect(t, sol - 5, 1, 5, '#a9afc8')
          p.rect(t - 2, sol - 1, 5, 1, '#767c9c')
        }
        p.rect(x + l - 7, sol - 1, 7, 2, '#4d8ad0')
        p.halo(x + l / 2, sol - 8, 56, r.lueur, 0.28)
        r.facade(p, s, moi)
      },
    },
  })
}

/** Tenue du cuisinier : peau, coiffe, veste. `pas` : où il se tient à chaque image ; `geste` dessine ce qu'il a en main. */
export interface Cuisinier { peau: string; coiffe: string; veste: string; pas?: number[]; ips?: number; geste?(q: Pinceau, dx: number, image: number): void }

/** Quelqu'un au travail derrière le comptoir, autour de cx. */
export function cuisinier(p: Pinceau, { y, sol }: Salle, cx: number, c: Cuisinier) {
  const pas = c.pas ?? [2, 6, 11, 6]
  p.piece({ x: cx - 12, y: y + 17, l: 28, h: sol - y - 29, images: pas.length, ips: c.ips ?? 1.5 }, (q, i) => {
    const dx = pas[i]!
    q.brille(dx + 1, 3, 7, 6, c.peau)
    q.brille(dx + 1, 0, 7, 3, c.coiffe)
    q.brille(dx, 9, 9, 12, c.veste)
    if (c.geste) c.geste(q, dx, i)
    else q.brille(dx + (i % 2 ? 8 : -1), 11, 2, 6, c.peau)
  })
}

/** Rideau de l'entrée, en pans : `motif` dessine sur chacun. */
export function noren(p: Pinceau, { x, y, l }: Salle, couleur: string, h: number, motif: (x: number, y: number) => void) {
  for (let i = x + 4; i < x + l - 12; i += 13) { p.brille(i, y + 11, 12, h, couleur); motif(i, y + 11) }
}

/** Lanterne de papier allumée. (x, y) : son coin en haut à gauche. */
export function lanterne(p: Pinceau, x: number, y: number, couleur = '#ff5a42', clair = '#ffb070', l = 9, h = 13) {
  p.piece({ x, y, l, h, vie: 'neon' }, (q) => {
    q.rect(2, 0, l - 4, 1, '#3a2030')
    q.brille(0, 1, l, h - 2, couleur)
    q.brille(l / 3, 1, l / 3, h - 2, clair)
    q.rect(2, h - 1, l - 4, 1, '#3a2030')
    q.halo(l / 2, h / 2, l * 2.2, couleur, 0.45)
  })
}
