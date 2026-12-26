import { accrochesImmeuble, auvent, cheminsImmeuble, definirTruc, dessinerImmeuble, eclaireBoutique, enseigne, NEONS, offresImmeuble, planImmeuble, toitLibreImmeuble, type Offre } from '@/kit'

export default definirTruc({
  id: 'ramen',
  nom: 'Échoppe de ramen',
  categorie: 'batiment',
  etiquettes: ['restaurant', 'boutique'],
  apparition: { ou: ['rue'], frequence: 1, largeur: [90, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { enseignes: ['ラーメン', '酒場', 'うどん', '喫茶店', 'ホテル'] })
    const sieges: number[] = []
    for (let x = plan.boutique.x + 13; x < plan.boutique.x + plan.boutique.l - 8; x += 14) sieges.push(x)
    return { ...plan, sieges, neon: alea.choisir(NEONS), store: alea.choisir(['#b83a58', '#3f55b0', '#7a3fae', '#2f8a86']) }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresImmeuble(moi),
    ...moi.sieges.map((x): Offre => ({ service: 'repas', x, y: moi.h, pour: ['humain'], pose: 'assis' })),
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
      const { x, y, l } = moi.boutique, sol = moi.h
      // Salle
      p.rect(x, y + 8, l, 42, '#3a2a3c')
      p.brille(x + 2, y + 10, l - 4, 28, '#d08238')
      p.brille(x + 2, y + 10, l - 4, 5, '#a85a28')
      for (let i = x + 6; i < x + l - 9; i += 10) {
        p.brille(i, y + 22, 7, 1, '#6a3318')
        p.brille(i + 1, y + 18, 4, 4, i % 3 ? '#f4e3c0' : '#e0605a')
      }
      // Cuisinier au travail
      p.piece({ x: x + l / 2 - 12, y: y + 17, l: 24, h: 21, images: 4, ips: 1.5 }, (q, i) => {
        const dx = [2, 6, 11, 6][i]!
        q.brille(dx + 1, 3, 7, 6, '#f2c29b')
        q.brille(dx + 1, 0, 7, 3, '#ffffff')
        q.brille(dx, 9, 9, 12, '#e8e6ff')
        q.brille(dx + (i % 2 ? 8 : -1), 11, 2, 6, '#f2c29b')
      })
      // Comptoir et tabourets
      p.brille(x + 1, sol - 16, l - 2, 3, '#a8683e')
      p.rect(x + 1, sol - 13, l - 2, 13, '#6a4030')
      p.ombre(x + 1, sol - 13, l - 2, 3, 0.35)
      for (let i = x + 4; i < x + l - 3; i += 6) p.rect(i, sol - 11, 1, 11, '#52302a')
      for (const s of moi.sieges) {
        p.brille(s - 3, sol - 18, 6, 2, '#f4f1e0')
        p.rect(s - 3, sol - 7, 6, 2, '#d8485a')
        p.rect(s, sol - 5, 1, 5, '#a9afc8')
        p.rect(s - 2, sol - 1, 5, 1, '#767c9c')
      }
      p.rect(x + l - 7, sol - 1, 7, 2, '#4d8ad0')
      p.halo(x + l / 2, sol - 8, 56, '#ffa04a', 0.28)
      p.vapeur(x + l / 2 - 8, sol - 18)
      p.vapeur(x + l / 2 + 12, sol - 18)
      auvent(p, x, y + 2, l, moi.store)
      p.devant(() => {
        // Noren : le rideau de l'entrée
        for (let i = x + 4; i < x + l - 12; i += 13) {
          p.brille(i, y + 11, 12, 8, '#35488e')
          p.brille(i + 4, y + 13, 4, 4, '#e8e6ff')
        }
        enseigne(p, x + l / 2, y - 9, { texte: 'RAMEN', couleur: moi.neon })
        // Lanterne rouge
        p.piece({ x: x - 1, y: y + 11, l: 9, h: 13, vie: 'neon' }, (q) => {
          q.rect(2, 0, 5, 1, '#3a2030')
          q.brille(0, 1, 9, 11, '#ff5a42')
          q.brille(3, 1, 3, 11, '#ffb070')
          q.rect(2, 12, 5, 1, '#3a2030')
          q.halo(4, 6, 20, '#ff6a42', 0.45)
        })
      })
    },
  },
})
