import { auvent, cuisinier, definirRestaurant, enseigne, lanterne, NEONS, noren } from '@/kit'

/** Salle orange, rideau bleu, lanterne rouge et vapeur des bouillons. */
export default definirRestaurant({
  id: 'ramen',
  nom: 'Échoppe de ramen',
  frequence: 0.28,
  enseignes: ['ラーメン', '酒場', 'うどん', '喫茶店', 'ホテル'],
  murs: ['#3a2a3c', '#d08238', '#a85a28'],
  comptoir: ['#a8683e', '#6a4030', '#52302a', '#d8485a'],
  lueur: '#ffa04a',
  creer: (alea) => ({ neon: alea.choisir(NEONS), store: alea.choisir(['#b83a58', '#3f55b0', '#7a3fae', '#2f8a86']) }),

  salle(p, s) {
    const { x, y, l, cx } = s
    for (let i = x + 6; i < x + l - 9; i += 10) {
      p.brille(i, y + 22, 7, 1, '#6a3318')
      p.brille(i + 1, y + 18, 4, 4, i % 3 ? '#f4e3c0' : '#e0605a')
    }
    cuisinier(p, s, cx, { peau: '#f2c29b', coiffe: '#ffffff', veste: '#e8e6ff' })
  },

  facade(p, s, moi) {
    const { x, y, l, sol } = s
    for (const t of moi.sieges) p.brille(t - 3, sol - 18, 6, 2, '#f4f1e0')
    p.vapeur(x + l / 2 - 8, sol - 18)
    p.vapeur(x + l / 2 + 12, sol - 18)
    auvent(p, x, y + 2, l, moi.store)
    p.devant(() => {
      noren(p, s, '#35488e', 8, (nx, ny) => p.brille(nx + 4, ny + 2, 4, 4, '#e8e6ff'))
      enseigne(p, x + l / 2, y - 9, { texte: 'RAMEN', couleur: moi.neon })
      lanterne(p, x - 1, y + 11)
    })
  },
})
