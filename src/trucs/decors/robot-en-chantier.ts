import { definirTruc } from '@/kit'

/** Un robot pas fini, posé sur son établi : torse ouvert, un bras en moins. Le toucher fait des étincelles. */
export default definirTruc({
  id: 'robot-en-chantier',
  nom: 'Robot en chantier',
  categorie: 'decor',
  etiquettes: ['robot'],
  apparition: { ou: ['interieur'], installe: 'chantier', frequence: 0 },
  taille: { l: 14, h: 17 },
  auToucher: { dit: ['beep?', 'bzzt'], etat: 'gresiller' },

  comportement: {
    depart: 'veiller',
    etats: {
      veiller: { action: 'attendre', pose: 'veiller', duree: [20, 40], puis: 'veiller' },
      gresiller: { action: 'attendre', pose: 'gresiller', duree: [1.6, 1.6], puis: 'veiller' },
    },
  },

  apparence: {
    poses: { veiller: { images: 6, ips: 1.5 }, gresiller: { images: 6, ips: 12 } },
    dessiner(p, _moi, { pose, image }) {
      const vif = pose === 'gresiller', x = vif ? image % 2 : 0
      // Tête, antenne, un œil allumé et l'autre pas encore branché
      p.brille(x + 6, 0, 1, 2, '#a9afc8'); p.brille(x + 6, 0, 1, 1, image % 2 ? '#ff4d6d' : '#7a3048')
      p.brille(x + 3, 2, 8, 6, '#c8d0e4'); p.brille(x + 3, 2, 8, 1, '#f0f4ff'); p.brille(x + 10, 3, 1, 5, '#8a94b4')
      p.brille(x + 4, 4, 2, 2, vif || image !== 4 ? '#4de8ff' : '#2a4a5a'); p.brille(x + 8, 4, 2, 2, vif && image % 2 ? '#ffe27a' : '#3a3f58')
      p.brille(x + 5, 7, 4, 1, '#3a3f58')
      p.brille(6, 8, 2, 1, '#6a7290')
      // Torse ouvert, circuits à l'air
      p.brille(2, 9, 10, 8, '#a9b2cc'); p.brille(2, 9, 10, 1, '#dfe6f8'); p.brille(4, 11, 6, 5, '#1e2a3a')
      p.brille(5, 12, 1, 3, '#ff4d6d'); p.brille(7, 11, 1, 4, '#ffcf4a'); p.brille(8, 14, 2, 1, '#5cff9d')
      // Un seul bras ; de l'autre côté, des fils
      p.brille(12, 10, 2, 6, '#8a94b4'); p.brille(12, 16, 2, 1, '#dfe6f8')
      p.brille(1, 10, 1, 2, '#ff4d6d'); p.brille(0, 11, 1, 2, '#4a8af0')
      if (!vif) return
      const jet = [[-3, 8], [-5, 5], [-2, 4], [14, 5], [16, 9], [13, 1], [3, -3], [9, -4], [-4, 12], [17, 3]]
      jet.forEach(([a, b], i) => { if ((i + image) % 3) p.brille(a! + ((image + i) % 2), b! + (image >> 1), i % 3 ? 1 : 2, 1, ['#ffffff', '#fff6a0', '#ffb03a', '#4de8ff'][(i + image) % 4]!) })
      p.halo(7, 9, 20, '#a0e8ff', image % 2 ? 0.7 : 0.3)
    },
  },
})
