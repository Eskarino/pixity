import { accrochesImmeuble, cheminsImmeuble, definirTruc, dessinerImmeuble, eclaireBoutique, enseigne, NEONS, offresImmeuble, planImmeuble, toitLibreImmeuble, type Offre } from '@/kit'

const BORNES = ['#8a5cf0', '#e0529f', '#4a8af0', '#38b89a']

export default definirTruc({
  id: 'arcade',
  nom: "Salle d'arcade",
  categorie: 'batiment',
  etiquettes: ['loisir', 'boutique'],
  apparition: { ou: ['rue'], frequence: 0.7, largeur: [96, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { toits: ['piste', 'piste', 'gradin', 'terrasse'], enseignes: ['ゲーム', 'カラオケ', '電脳堂', 'まんが'] })
    const bornes: { x: number; couleur: string; jeu: number }[] = []
    for (let x = plan.boutique.x + 5; x < plan.boutique.x + plan.boutique.l - 15; x += 19) bornes.push({ x, couleur: alea.choisir(BORNES), jeu: alea.entier(0, 2) })
    return { ...plan, bornes, neon: alea.choisir(NEONS), neon2: alea.choisir(NEONS) }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresImmeuble(moi),
    ...moi.bornes.map((b): Offre => ({ service: 'jeu', x: b.x + 7, y: moi.h, pour: ['humain'], pose: 'jouer' })),
    { service: 'abri', x: moi.boutique.x + moi.boutique.l - 5, y: moi.h, places: 2 },
  ],
  chemins: cheminsImmeuble,
  accroches: accrochesImmeuble,
  toitLibre: toitLibreImmeuble,
  eclaire: eclaireBoutique,

  apparence: {
    dessiner(p, moi) {
      dessinerImmeuble(p, moi)
      const { x, y, l } = moi.boutique, sol = moi.h
      p.rect(x, y + 5, l, 45, '#2c2250')
      p.brille(x + 2, y + 8, l - 4, 42, '#2a1f6e')
      for (let i = x + 2; i < x + l - 2; i += 8) p.brille(i, y + 8, 4, 42, '#33268a')
      p.brille(x + 2, sol - 4, l - 4, 4, '#4a2f8a')
      for (const b of moi.bornes) {
        p.rect(b.x, sol - 30, 14, 30, b.couleur)
        p.lueur(b.x, sol - 30, 2, 30, b.couleur)
        p.rect(b.x + 12, sol - 30, 2, 30, '#3a2a70')
        p.brille(b.x + 1, sol - 30, 12, 4, '#fff0a8')
        p.rect(b.x - 1, sol - 13, 16, 3, '#3a3560')
        p.brille(b.x + 3, sol - 14, 2, 2, '#ff4d6d')
        p.brille(b.x + 9, sol - 14, 2, 1, '#5cff9d')
        p.piece({ x: b.x + 2, y: sol - 25, l: 10, h: 10, images: 8, ips: 5 }, (q, i) => {
          q.brille(0, 0, 10, 10, '#0a1430')
          if (b.jeu === 0) { q.brille(i, 1 + (i % 3), 2, 2, '#ff5ce1'); q.brille((i * 3) % 8, 8, 3, 1, '#5cff9d') }
          else if (b.jeu === 1) { for (let k = 0; k < 4; k++) q.brille(k * 3 - (i % 3), 9 - ((k * 5 + i) % 4), 2, 4, '#4de8ff'); q.brille(2, 3 + (i % 2), 2, 2, '#ffb03a') }
          else { q.brille(4, (i * 2) % 9, 1, 2, '#fff'); q.brille(2 + (i % 4), 8, 3, 1, '#5cff9d'); q.brille(1, 1, 8, 2, i % 2 ? '#ff4d6d' : '#ffb03a') }
          q.halo(5, 5, 14, '#4de8ff', 0.3)
        })
      }
      p.halo(x + l / 2, sol - 4, 54, moi.neon, 0.25)
      // Marquise lumineuse : des ampoules qui courent
      p.ombre(x, y + 9, l, 5, 0.4)
      p.devant(() => {
        p.rect(x - 2, y + 1, l + 4, 8, '#4a3f7a')
        p.rect(x - 2, y + 1, l + 4, 1, '#8d89b4')
        p.piece({ x: x - 1, y: y + 4, l: l + 2, h: 3, images: 3, ips: 5 }, (q, i) => {
          for (let k = 0; k * 4 < l; k++) (k % 3 === i ? q.brille : q.rect).call(q, k * 4, 0, 2, 2, k % 3 === i ? '#fff0a8' : '#8a6a5a')
        })
        enseigne(p, x + l / 2, y - 13, { texte: 'ARCADE', couleur: moi.neon })
        p.brille(x - 2, y + 9, 2, 41, moi.neon2)
        p.brille(x + l, y + 9, 2, 41, moi.neon2)
        p.halo(x, sol - 22, 22, moi.neon2, 0.25)
        p.halo(x + l, sol - 22, 22, moi.neon2, 0.25)
      })
    },
  },
})
