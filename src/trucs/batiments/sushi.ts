import { cuisinier, definirRestaurant, enseigne, noren, type Pinceau } from '@/kit'

/** Garnitures qui défilent, dans l'ordre : saumon, maki, thon */
const PLATS = ['saumon', 'maki', 'thon'] as const
const ECART = 14, PAS = 2, TOUR = (PLATS.length * ECART) / PAS

/** Bois clair, lumière froide, et un tapis roulant qui fait passer les assiettes devant les clients. */
export default definirRestaurant({
  id: 'sushi',
  nom: 'Sushi à tapis roulant',
  frequence: 0.24,
  toits: ['terrasse', 'tuiles', 'tuiles', 'gradin'],
  enseignes: ['寿司', '回転寿司', '喫茶店'],
  murs: ['#5a7a8a', '#bfe0dc', '#7fb4bc'],
  comptoir: ['#f0d8a8', '#c89a64', '#a87c4c', '#3f7fb0'],
  lueur: '#a8f0ff',
  creer: (alea) => ({ rideau: alea.choisir(['#2f6fb0', '#2a8a9a', '#34508a']) }),

  salle(p, s) {
    const { x, y, l, cx } = s
    // Cloison de papier, et vitrine à poissons d'un côté du chef
    for (let i = x + 8; i < x + l - 4; i += 10) p.brille(i, y + 15, 1, 19, '#8fc0c0')
    p.brille(x + 2, y + 24, l - 4, 1, '#8fc0c0')
    for (const [dx, c] of [[-26, '#ff9a6a'], [22, '#e0465f']] as const) if (cx + dx > x + 3 && cx + dx + 12 < x + l - 3) {
      p.brille(cx + dx, y + 26, 12, 7, '#e8fbff')
      p.brille(cx + dx + 1, y + 29, 10, 3, c)
      for (let k = 2; k < 10; k += 3) p.brille(cx + dx + k, y + 29, 1, 3, '#ffe0d0')
    }
    // Le chef presse le riz, puis tranche
    cuisinier(p, s, cx - 1, {
      peau: '#f2c29b', coiffe: '#ffffff', veste: '#f8fbff', pas: [5, 5, 5, 6, 6, 5], ips: 3,
      geste(q, dx, i) {
        q.brille(dx + 1, 2, 7, 1, '#3f7fb0')
        q.brille(dx + 1, 11 + (i % 2), 7, 2, '#f2c29b')
        if (i < 3) q.brille(dx + 3, 13, 4, 1, '#ffffff')
        else q.brille(dx + 7, 12 + (i % 2), 6, 1, '#c8e8f8')
      },
    })
  },

  facade(p, { x, y, l, sol, cx }, moi) {
    // Le tapis, et les assiettes qui avancent
    p.brille(x + 1, sol - 17, l - 2, 1, '#e8f4f8')
    p.piece({ x: x + 2, y: sol - 24, l: l - 4, h: 8, images: TOUR, ips: 4 }, (q, i) => {
      q.brille(0, 6, l - 4, 2, '#5a6a80')
      for (let k = 0; k * 4 < l; k++) q.brille(k * 4 + ((i * PAS) % 4), 7, 2, 1, '#8a9ab0')
      for (let k = -PLATS.length; k * ECART < l; k++) plat(q, k * ECART + i * PAS, PLATS[(k + PLATS.length * 2) % PLATS.length]!)
    })
    p.ombre(x + 2, y + 13, l - 4, 3, 0.2)
    p.devant(() => {
      // Avant-toit en lattes de bois clair
      p.rect(x - 2, y + 3, l + 4, 9, '#d8b078')
      p.rect(x - 2, y + 3, l + 4, 1, '#f4dcae')
      p.rect(x - 2, y + 11, l + 4, 1, '#8a6440')
      for (let i = x + 1; i < x + l; i += 5) p.rect(i, y + 4, 1, 7, '#a87c4c')
      noren(p, { x, y, l, sol, cx }, moi.rideau, 6, (nx, ny) => { p.brille(nx + 2, ny + 3, 3, 1, '#f4fbff'); p.brille(nx + 5, ny + 2, 3, 1, '#f4fbff'); p.brille(nx + 8, ny + 3, 2, 1, '#f4fbff') })
      const large = l >= 70, ex = large ? cx - 15 : cx
      enseigne(p, ex, y - 8, { texte: 'SUSHI', couleur: '#4de8ff' })
      if (large) nigiri(p, ex + 23, y - 9)
    })
  },
})

function plat(q: Pinceau, x: number, genre: (typeof PLATS)[number]) {
  q.brille(x, 5, 10, 1, genre === 'thon' ? '#ffcf4a' : genre === 'maki' ? '#ff7a8a' : '#ffffff')
  if (genre === 'maki') {
    for (const dx of [1, 5]) { q.brille(x + dx, 1, 4, 4, '#1e3a34'); q.brille(x + dx + 1, 2, 2, 2, '#ffffff'); q.brille(x + dx + 1, 2, 1, 1, '#5cbf6a') }
    return
  }
  const c = genre === 'thon' ? '#d83a58' : '#ff8a50'
  q.brille(x + 2, 3, 6, 2, '#ffffff')
  q.brille(x + 1, 1, 8, 2, c)
  q.brille(x + 3, 1, 1, 2, '#ffd0b0'); q.brille(x + 6, 1, 1, 2, '#ffd0b0')
}

/** Un sushi géant posé à côté de l'enseigne : on le reconnaît de loin. */
function nigiri(p: Pinceau, x: number, y: number) {
  p.brille(x + 2, y + 9, 22, 6, '#ffffff'); p.brille(x + 3, y + 15, 20, 1, '#d0dce8')
  for (let i = 4; i < 23; i += 4) p.brille(x + i, y + 11 + (i % 3), 2, 1, '#dce6f0')
  p.brille(x + 2, y + 2, 21, 2, '#ffb080'); p.brille(x, y + 4, 26, 5, '#ff8a50'); p.brille(x, y + 9, 3, 2, '#ff8a50'); p.brille(x + 23, y + 9, 3, 2, '#ff8a50')
  for (const i of [4, 9, 18]) for (let k = 0; k < 6; k++) p.brille(x + i + (k >> 1), y + 2 + k, 1, 1, '#ffe0c8')
  p.brille(x + 11, y + 2, 5, 13, '#1e3a34'); p.brille(x + 11, y + 2, 1, 13, '#3a6a5c')
  p.halo(x + 13, y + 8, 22, '#ffb080', 0.3)
}
