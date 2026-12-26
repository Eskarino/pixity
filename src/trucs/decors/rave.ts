import { definirTruc, dessinerPersonne, enseigne, STYLES_PERSONNE, tirerPersonne, type Offre } from '@/kit'

const H = 56
/** Largeur d'une pile d'enceintes, haut de la table du DJ */
const PILE = 13, TABLE = 27
const COULEURS = [['#ff3df0', '#3df5ff', '#8dff3d'], ['#ff4d6d', '#9d7bff', '#4de8ff'], ['#5cff9d', '#ff5ce1', '#ffe24a']] as const
/** La fête dure du crépuscule à l'aube. */
const ouverte = (c: { nuit: number }) => c.nuit > 0.35
const alpha = (f: number) => Math.round(f * 255).toString(16).padStart(2, '0')

/** Rave party, sur le toit d'un immeuble : un DJ entre deux murs de son, des lasers, et la foule qui danse jusqu'à l'aube. */
export default definirTruc({
  id: 'rave',
  nom: 'Rave party',
  categorie: 'decor',
  etiquettes: ['nocturne'],
  apparition: { ou: ['toit-libre'], frequence: 0.1, min: 1, max: 1 },

  creer: (alea, place) => {
    const l = Math.min(110, place.largeur), n = Math.floor((l - 8) / 7)
    return {
      l, neons: alea.choisir(COULEURS), dj: { ...tirerPersonne(alea), tete: 'casque', sac: 'rien' },
      nom: alea.choisir(['RAVE', 'RAVE ON', 'ACID RAVE'].filter((t) => t.length * 6 + 8 <= l)),
      barres: Array.from({ length: 24 }, () => alea.suivant()),
      piste: Array.from({ length: n }, (_, i) => Math.round(4 + ((i + 0.5) * (l - 8)) / n)),
    }
  },
  taille: (moi) => ({ l: moi.l, h: H }),

  offre: (moi) => moi.piste.map((x): Offre => ({ service: 'danse', x, y: H, pour: ['humain'], pose: 'danser', vers: x < moi.l / 2 ? 1 : -1, quand: ouverte })),
  eclaire: (moi) => [{ x: moi.l / 2, y: H, rayon: moi.l * 0.8, couleur: '#ffc4f4', force: 0.9 }],

  comportement: {
    depart: 'mixer',
    etats: { mixer: { action: 'attendre', pose: 'mixer', duree: [20, 40], puis: 'mixer' } },
  },
  reactions: [{ quand: ouverte, marque: 'ouverte' }],

  apparence: {
    styles: STYLES_PERSONNE,
    poses: { mixer: {} },
    dessiner(p, moi, { marques, style }) {
      const { l, neons } = moi, cx = Math.round(l / 2), fete = marques.has('ouverte')
      const ecran = { x: PILE + 1, y: 4, l: l - 2 * PILE - 2, h: 22 }
      // Portique, et écran derrière le DJ
      for (const x of [PILE - 1, l - PILE - 1]) p.rect(x, 0, 2, H, '#5a5678')
      p.rect(0, 0, l, 4, '#5a5678')
      p.rect(0, 0, l, 1, '#a9afc8')
      for (let x = 2; x < l - 2; x += 4) p.rect(x, 1, 2, 2, '#2a2540')
      p.rect(ecran.x, ecran.y, ecran.l, ecran.h, '#1c1730')
      // Scène et table de mixage
      p.rect(PILE, TABLE + 14, l - 2 * PILE, H - TABLE - 14, '#2c2644')
      p.rect(PILE, TABLE + 14, l - 2 * PILE, 1, '#6a6590')
      p.rect(cx - 13, TABLE, 26, 14, '#3a3358')
      p.rect(cx - 14, TABLE - 1, 28, 2, '#a9afc8')
      for (const x of [cx - 11, cx + 5]) { p.rect(x, TABLE - 2, 6, 1, '#17131f'); p.brille(x + 2, TABLE - 2, 2, 1, neons[1]) }
      for (let k = 0; k < 3; k++) p.brille(cx - 3 + k * 2, TABLE - 2, 1, 1, neons[k]!)
      // Murs de son
      for (const x of [0, l - PILE]) {
        for (const [y, h] of [[8, 14], [22, 17], [39, 17]] as const) {
          p.rect(x, y, PILE, h, '#2a2540')
          p.rect(x, y, PILE, 1, '#5a5678')
          p.rect(x, y, 1, h, '#423c60')
        }
        p.ellipse(x + 6.5, 14, 4, 3, '#15111f')
      }
      enseigne(p, cx, -16, { texte: moi.nom, couleur: neons[0] })
      if (!fete) {
        // En journée, le matériel dort : bâche sur la table, enceintes muettes.
        p.rect(cx - 14, TABLE - 3, 28, 9, '#6f8fb0')
        p.rect(cx - 14, TABLE - 3, 28, 1, '#a4c0da')
        for (const x of [0, l - PILE]) for (const y of [30, 47]) { p.ellipse(x + 6.5, y, 5, 5, '#15111f'); p.ellipse(x + 6.5, y, 2, 2, '#4a4468') }
        return
      }

      // L'écran suit la musique
      p.piece({ ...ecran, images: 8, ips: 6 }, (q, i) => {
        for (let k = 0; k * 4 < ecran.l - 3; k++) {
          if (Math.abs(ecran.x + 2.5 + k * 4 - cx) < 9) continue // fond noir derrière le DJ
          const h = 3 + Math.round(15 * Math.abs(Math.sin(moi.barres[k]! * 6 + (i * Math.PI * (1 + (k % 3))) / 8)))
          for (let y = 0; y < h; y += 2) q.brille(1 + k * 4, ecran.h - 2 - y, 3, 1, neons[y > 11 ? 0 : y > 5 ? 1 : 2]!)
        }
      })
      // Le DJ, un bras en l'air ; la table le cache jusqu'à la taille
      p.piece({ x: cx - 9, y: TABLE - 22, l: 18, h: 20, images: 8, ips: 4 }, (q, image) => {
        const net = (f: 'rect' | 'brille') => (x: number, y: number, a: number, b: number, c: string) => q[f](x + 2, y + 8, a, b, c)
        dessinerPersonne({ rect: net('brille'), brille: net('brille'), ombre: () => {} }, moi.dj, { pose: 'danser', image, marques: new Set(), style })
      })
      // Les basses font battre les membranes
      for (const x of [0, l - PILE]) p.piece({ x, y: 24, l: PILE, h: 30, images: 2, ips: 4 }, (q, i) => {
        for (const y of [6, 23]) {
          q.ellipse(6.5, y, 5, 5, neons[1], true)
          q.ellipse(6.5, y, 4, 4, '#15111f')
          q.ellipse(6.5, y, 1 + i, 1 + i, '#6a6590')
        }
      })
      // Lasers vers le ciel : ils balaient lentement, sans jamais clignoter.
      const L = l + 60, HL = 70
      p.piece({ x: -30, y: -HL, l: L, h: HL, images: 24, ips: 8 }, (q, i) => {
        const t = (i / 24) * Math.PI * 2
        for (let k = 0; k < 6; k++) {
          const x = 30 + (k < 3 ? 6 : l - 6), a = (k % 3 - 1) * 0.45 + (k < 3 ? 1 : -1) * Math.sin(t + (k % 3) * 0.5) * 0.45
          const dx = Math.sin(a), dy = Math.cos(a), n = HL * dy
          for (let j = 0; j < n; j++) q.lueur(x + (j * dx) / dy, HL - 1 - j, 1, 1, neons[k % 3]! + alpha(0.85 * (1 - j / n)))
        }
      })
      // Projecteurs colorés, par-dessus les danseurs
      p.devant(() => p.piece({ x: 0, y: 4, l, h: H - 4, images: 24, ips: 6 }, (q, i) => {
        const t = (i / 24) * Math.PI * 2
        for (let k = 0; k < 3; k++) {
          const x = (l * (k + 1)) / 4, bout = x + Math.sin(t + k * 2.1) * l * 0.22
          for (let y = 0; y < H - 4; y++) {
            const f = y / (H - 4), demi = 1 + f * 8
            q.lueur(x + (bout - x) * f - demi, y, demi * 2, 1, neons[k]! + alpha(y + 4 < TABLE ? 0.08 : 0.3 - 0.14 * f)) // sans noyer le DJ
          }
        }
      }))
      p.halo(cx, 16, 46, neons[1], 0.3)
      p.halo(8, H - 8, 36, neons[0], 0.35)
      p.halo(l - 8, H - 8, 36, neons[2], 0.3)
    },
  },
})
