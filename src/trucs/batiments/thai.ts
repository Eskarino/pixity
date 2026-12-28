import { cuisinier, definirRestaurant, enseigne } from '@/kit'

const FANIONS = ['#ff5ca8', '#ffcf4a', '#3ac88a', '#4ac0ff', '#ff8a3a']

/** Vert jade et or, un petit toit de temple, et un wok d'où jaillissent les flammes. */
export default definirRestaurant({
  id: 'thai',
  nom: 'Restaurant thaï',
  frequence: 0.24,
  enseignes: ['タイ料理', '屋台', 'ホテル'],
  murs: ['#1e4a40', '#2f9a78', '#1f6e58'],
  comptoir: ['#ffcf5a', '#a83a6a', '#86285a', '#ffb03a'],
  lueur: '#ffb850',
  creer: (alea) => ({ depart: alea.entier(0, FANIONS.length - 1) }),

  salle(p, s) {
    const { x, y, l, cx, sol } = s
    // Losanges dorés au mur, bocaux d'épices et ananas sur l'étagère
    for (let i = x + 7; i < x + l - 5; i += 8) { p.brille(i, y + 16, 1, 3, '#ffe08a'); p.brille(i - 1, y + 17, 3, 1, '#ffe08a') }
    p.brille(x + 4, y + 30, l - 8, 1, '#ffcf5a')
    for (let i = x + 6, k = 0; i < x + l - 10; i += 9, k++) {
      if (Math.abs(i + 3 - cx) < 17) continue
      if (k % 3 === 1) { p.brille(i, y + 25, 5, 5, '#ffb03a'); p.brille(i + 1, y + 26, 1, 3, '#d87a20'); p.brille(i + 3, y + 26, 1, 3, '#d87a20'); p.brille(i + 1, y + 22, 3, 3, '#5cdf7a') }
      else { p.brille(i, y + 25, 5, 5, k % 3 ? '#ff6a4a' : '#ffe07a'); p.brille(i, y + 24, 5, 1, '#f4f2ff') }
    }
    cuisinier(p, s, cx - 9, {
      peau: '#c08457', coiffe: '#ff5ca8', veste: '#fff4dc', pas: [2, 2, 3, 3], ips: 5,
      geste(q, dx, i) { q.brille(dx + 7, 11 - (i === 1 ? 2 : 0), 6, 2, '#c08457') },
    })
    // Le wok saute, les flammes montent
    p.piece({ x: cx, y: sol - 36, l: 22, h: 20, images: 8, ips: 9 }, (q, i) => {
      const saut = i === 2 || i === 3 ? 2 : 0, vif = [0, 1, 4, 6, 4, 2, 0, 1][i]!
      for (let k = 0; k < 7; k++) {
        const h = 3 + vif + ((k * 5 + i * 3) % 4) - Math.abs(k - 3)
        if (h > 0) { q.brille(2 + k * 2, 16 - h, 2, h, '#ff6a2a'); q.brille(2 + k * 2, 17 - Math.ceil(h * 0.6), 2, Math.ceil(h * 0.6), '#ffc83a') }
      }
      q.brille(2, 13 - saut, 15, 2, '#30344a'); q.brille(4, 15 - saut, 11, 2, '#20243a'); q.brille(2, 13 - saut, 15, 1, '#8a92b0')
      if (saut) for (const [a, b, c] of [[5, 6, '#5cdf7a'], [8, 3, '#ff5a42'], [11, 5, '#ffe9a0'], [13, 8, '#ffb070']] as const) q.brille(a, b - (i === 3 ? 1 : 0), 2, 1, c)
      q.brille(6, 17, 7, 3, '#ff8a2a')
      q.halo(9, 8, 26, '#ff8a3a', 0.5)
    })
  },

  facade(p, { x, y, l, sol, cx }, moi) {
    // Assiettes de pad thaï
    for (const t of moi.sieges) { p.brille(t - 3, sol - 17, 7, 1, '#f4f2ff'); p.brille(t - 2, sol - 19, 5, 2, '#ffb85a'); p.brille(t, sol - 19, 1, 1, '#5cdf7a') }
    p.ombre(x + 2, y + 13, l - 4, 3, 0.3)
    p.devant(() => {
      // Toit de temple : trois rangs, bordés d'or, aux pointes relevées
      for (let i = 0; i < 10; i++) {
        const deborde = Math.floor(i / 3)
        p.rect(x + 2 - deborde, y + 2 + i, l - 4 + 2 * deborde, 1, i % 4 === 3 ? '#ffcf5a' : i < 4 ? '#c8443a' : '#2f8a5a')
      }
      for (let i = x + 2; i < x + l - 2; i += 4) { p.rect(i, y + 4, 1, 1, '#e8705a'); p.rect(i + 2, y + 7, 1, 2, '#5cc08a') }
      for (const [bx, s] of [[x - 1, -1], [x + l, 1]] as const) for (let k = 0; k < 7; k++) p.rect(bx + s * (k < 3 ? 0 : k < 5 ? 1 : 2), y + 11 - k * 2, 2, 2, k > 4 ? '#fff0a8' : '#ffcf5a')
      // Fanions
      for (let i = x + 3, k = moi.depart; i < x + l - 6; i += 7, k++) { const c = FANIONS[k % FANIONS.length]!; p.brille(i, y + 13, 5, 2, c); p.brille(i + 1, y + 15, 3, 1, c); p.brille(i + 2, y + 16, 1, 1, c) }
      enseigne(p, cx - 8, y - 10, { texte: 'THAI', couleur: '#ff5ca8' })
      // Piment au néon
      p.piece({ x: cx + 13, y: y - 12, l: 17, h: 17, vie: 'neon' }, (q) => {
        q.rect(0, 0, 17, 17, '#2a2244')
        q.brille(11, 2, 1, 3, '#5cff9d'); q.brille(9, 5, 5, 2, '#5cff9d')
        for (const [a, b, c] of [[9, 7, 5], [8, 8, 6], [8, 9, 5], [7, 10, 5], [6, 11, 5], [4, 12, 6], [3, 13, 5]] as const) q.brille(a, b, c, 1, '#ff4d4d')
        q.brille(11, 8, 1, 2, '#ffc0b0')
        q.halo(8, 9, 20, '#ff6a5a', 0.35)
      })
    })
  },
})
