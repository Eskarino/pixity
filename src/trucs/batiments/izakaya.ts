import { cuisinier, definirRestaurant, enseigne, lanterne, noren, TRINQUER } from '@/kit'

/** Bois sombre, une rangée de lanternes rouges, des brochettes sur la braise et beaucoup de fumée. */
export default definirRestaurant({
  id: 'izakaya',
  nom: 'Izakaya à brochettes',
  frequence: 0.24,
  toits: ['tuiles', 'tuiles', 'terrasse'],
  enseignes: ['居酒屋', '焼き鳥', '酒場'],
  murs: ['#2a1a20', '#7a3a2c', '#4a2220'],
  comptoir: ['#8a5634', '#3a2424', '#2a181c', '#c8a070'],
  lueur: '#ff7a4a',
  geste: TRINQUER,
  creer: (alea) => ({ rideau: alea.choisir(['#4a2a5a', '#2a3a5e', '#5a2430']), menus: Array.from({ length: 12 }, () => alea.entier(2, 5)) }),

  salle(p, s, moi) {
    const { x, y, l, cx, sol } = s
    // Menus de papier au mur, bouteilles de saké sur l'étagère
    for (let i = x + 5, k = 0; i < x + l - 6; i += 7, k++) {
      p.brille(i, y + 17, 4, 7, '#ffe8c0'); p.brille(i + 1, y + 18, 1, moi.menus[k % 12]!, '#a83a34')
      if (Math.abs(i - cx) > 14) { p.brille(i, y + 27, 3, 6, k % 2 ? '#5a8a5a' : '#e8e4d8'); p.brille(i + 1, y + 25, 1, 2, '#e8e4d8') }
    }
    p.brille(x + 3, y + 33, l - 6, 1, '#c08a54')
    // Il évente la braise et retourne les brochettes
    cuisinier(p, s, cx, {
      peau: '#e0a878', coiffe: '#e0465f', veste: '#2c3458', pas: [1, 1, 1, 1, 9, 9, 9, 9], ips: 4,
      geste(q, dx, i) {
        q.brille(dx + 3, 9, 3, 6, '#f4f2ff')
        if (i < 4) { q.brille(dx + 8, 12 - (i % 2) * 2, 3, 2, '#e0a878'); q.brille(dx + 11, 9 + (i % 2) * 2, 4, 5, '#f4e0b0') }
        else q.brille(dx - 1, 13 + (i % 2), 3, 2, '#e0a878')
      },
    })
    // Le gril, au bord du comptoir
    const gx = x + 6, gl = l - 12
    p.brille(gx, sol - 18, gl, 2, '#2a2430')
    p.piece({ x: gx + 1, y: sol - 19, l: gl - 2, h: 2, images: 4, ips: 3 }, (q, i) => { for (let k = 0; k < gl; k += 2) q.brille(k, 0, 2, 2, ['#ff5a2a', '#ffb03a', '#c8341e', '#ff7a2a'][(k * 3 + i) % 4]!) })
  },

  facade(p, s, moi) {
    const { x, y, l, sol, cx } = s
    // Brochettes dressées sur la braise
    for (let i = x + 9, k = 0; i < x + l - 10; i += 5, k++) {
      p.brille(i, sol - 26, 1, 8, '#f0d8a0')
      const [a, b] = [['#b85a30', '#8a3a20'], ['#5cae5a', '#b85a30'], ['#e8a050', '#a84a28']][k % 3]!
      p.brille(i - 1, sol - 25, 3, 2, a!); p.brille(i - 1, sol - 22, 3, 2, b!)
    }
    for (const t of moi.sieges) { p.brille(t + 4, sol - 19, 3, 3, '#ffc84a'); p.brille(t + 4, sol - 20, 3, 1, '#ffffff') } // une bière chacun
    for (const f of [0.2, 0.5, 0.8]) p.vapeur(x + l * f, sol - 26)
    p.ombre(x + 2, y + 12, l - 4, 3, 0.35)
    p.devant(() => {
      // Avant-toit de tuiles sombres
      for (let i = 0; i < 6; i++) p.rect(x - i / 2, y + 2 + i, l + i, 1, i % 3 === 2 ? '#241a30' : '#4a3f5c')
      for (let i = x; i < x + l; i += 5) p.rect(i, y + 2, 1, 6, '#6a5c80')
      p.rect(x - 3, y + 8, l + 6, 2, '#6a4030')
      noren(p, s, moi.rideau, 5, (nx, ny) => p.brille(nx + 5, ny + 1, 2, 2, '#f4e8d8'))
      // Toutes les lanternes sont rouges : c'est ce qui dit « izakaya »
      for (let i = x + 1; i < x + l - 6; i += 15) lanterne(p, i, y + 8, '#e8382e', '#ff9a6a', 8, 11)
      enseigne(p, cx, y - 11, { texte: 'IZAKAYA', couleur: '#ff4d4d' })
    })
  },
})
