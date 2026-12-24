import { definirTruc, type Offre, type Pinceau } from '@/kit'

const L = 17, H = 30 // une machine
const PAS = L + 1

type Genre = 'boissons' | 'encas' | 'capsules'
interface Machine { genre: Genre; x: number; coque: string; produits: string[]; decalage: number }

const COQUES: Record<Genre, string[]> = {
  boissons: ['#e0465f', '#3f7fe0', '#e8e8f4', '#e8e8f4', '#2fae8a'],
  encas: ['#e8a23a', '#8a5ad6', '#5a6090'],
  capsules: ['#ff7ab8', '#ffcf4a', '#4ac0d8'],
}
const PRODUITS = ['#ff4d6d', '#ffb03a', '#5cbf8a', '#4a8af0', '#f4f2ff', '#9d7bff', '#8a5a3a']

/** Boissons, en-cas ou capsules à jouets, par rangées d'une à trois machines. Chaque machine sert un passant. */
export default definirTruc({
  id: 'distributeur',
  nom: 'Distributeur',
  categorie: 'decor',
  etiquettes: ['lumiere'],
  apparition: { ou: ['trottoir'], frequence: 1.6, largeur: [L, PAS * 3], profondeur: [2, 3] },

  creer: (alea, place) => {
    const n = Math.max(1, Math.min(3, Math.floor((place.largeur + 1) / PAS)))
    return {
      l: n * PAS - 1,
      machines: Array.from({ length: n }, (_, i): Machine => {
        const genre = alea.selonPoids({ boissons: 5, encas: 2, capsules: 2 }) as Genre
        return { genre, x: i * PAS, coque: alea.choisir(COQUES[genre]), produits: Array.from({ length: 12 }, () => alea.choisir(PRODUITS)), decalage: alea.entier(0, 5) }
      }),
    }
  },
  taille: (moi) => ({ l: moi.l, h: H }),

  offre: (moi) => moi.machines.map((m): Offre => ({
    service: { boissons: 'achats', encas: 'repas', capsules: 'jeu' }[m.genre],
    x: m.x + 8, y: H + 3, pour: ['humain'], pose: m.genre === 'capsules' ? 'jouer' : 'dos',
  })),
  eclaire: (moi) => [{ x: moi.l / 2, y: H + 4, rayon: 26 + moi.l / 2, couleur: '#c8ecff', force: 0.7 }],

  apparence: {
    dessiner(p, moi) {
      p.rect(-1, H - 1, moi.l + 2, 2, '#00000040')
      for (const m of moi.machines) {
        // Coque : arêtes claires et sombres, pieds
        p.rect(m.x + 1, H - 1, 3, 1, '#2a2436')
        p.rect(m.x + L - 4, H - 1, 3, 1, '#2a2436')
        p.rect(m.x, 0, L, H - 1, m.coque)
        p.rect(m.x, 0, L, 1, '#ffffff')
        p.ombre(m.x + L - 2, 1, 2, H - 2, 0.3)
        p.ombre(m.x, H - 3, L, 2, 0.3)
        ;(m.genre === 'capsules' ? capsules : vitrine)(p, m)
        p.halo(m.x + L / 2, 10, 20, m.genre === 'encas' ? '#ffd890' : '#a8e4ff', 0.35)
      }
      p.halo(moi.l / 2, H + 3, 18 + moi.l / 2, '#c8ecff', 0.2)
    },
  },
})

/** Produits alignés derrière une vitre éclairée, boutons, monnayeur et trappe. */
function vitrine(p: Pinceau, m: Machine) {
  const encas = m.genre === 'encas'
  p.rect(m.x + 1, 2, 14, 17, '#2a2436')
  p.brille(m.x + 2, 3, 12, 15, encas ? '#ffe6b0' : '#d4f2ff')
  const large = encas ? 3 : 2
  for (let r = 0; r < 3; r++) {
    for (let k = 0; k < (encas ? 3 : 4); k++) {
      const x = m.x + (encas ? 3 + k * 4 : 3 + k * 3), y = 4 + r * 5, c = m.produits[r * 4 + k]!
      p.brille(x, y, large, 3, c)
      if (!encas) p.brille(x, y, 1, 1, '#ffffff')
    }
    // Étiquettes de prix : bleu pour le froid, rouge pour le chaud
    p.brille(m.x + 2, 7 + r * 5, 12, 1, encas ? '#a8703a' : r < 2 ? '#3f7fe0' : '#e0465f')
  }
  // Monnayeur et témoin qui clignote
  p.rect(m.x + 11, 20, 3, 4, '#2a2436')
  p.piece({ x: m.x + 11, y: 20, l: 3, h: 2, images: 6, ips: 2 }, (q, i) => q.brille(0, 0, 3, 1, (i + m.decalage) % 6 < 4 ? '#5cff9d' : '#ffb03a'))
  p.rect(m.x + 12, 22, 1, 1, '#d8d8ea')
  // Trappe
  p.rect(m.x + 2, 22, 8, 4, '#2a2436')
  p.rect(m.x + 3, 23, 6, 1, '#6c6992')
}

/** Deux bacs de capsules à jouets l'un sur l'autre, avec leur molette. */
function capsules(p: Pinceau, m: Machine) {
  for (const [r, y] of [[0, 2], [1, 15]] as const) {
    p.rect(m.x + 2, y, 12, 7, '#2a2436')
    p.brille(m.x + 3, y + 1, 10, 5, '#e4f6ff')
    for (let k = 0; k < 5; k++) {
      const x = m.x + 3 + k * 2, haut = y + 2 + ((k + r) % 2) * 2
      p.brille(x, haut, 2, 1, m.produits[r * 5 + k]!)
      p.brille(x, haut + 1, 2, 1, '#ffffff')
    }
    p.rect(m.x + 3, y + 8, 4, 4, '#f4f2ff')
    p.rect(m.x + 4, y + 9, 2, 2, '#6c6992')
    p.rect(m.x + 9, y + 8, 4, 3, '#2a2436')
  }
}
