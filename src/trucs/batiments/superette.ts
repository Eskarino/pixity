import { accrochesImmeuble, cheminsImmeuble, definirTruc, dessinerImmeuble, eclaireBoutique, offresImmeuble, planImmeuble, toitLibreImmeuble, type Offre } from '@/kit'

const PRODUITS = ['#ff6a5a', '#ffd04a', '#5ac8a0', '#5a9cf0', '#f08ac0', '#ffffff', '#ff9a3a']

export default definirTruc({
  id: 'superette',
  nom: 'Supérette',
  categorie: 'batiment',
  etiquettes: ['boutique'],
  apparition: { ou: ['rue'], frequence: 0.55, largeur: [90, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { toits: ['terrasse', 'piste', 'gradin'], enseignes: ['コンビニ', '薬局', 'ホテル'] })
    const { x, l } = plan.boutique
    return {
      ...plan,
      bandes: alea.choisir([['#ff7a2a', '#ffffff', '#2fae6a'], ['#3f7fe0', '#ffffff', '#5cd0ff'], ['#e0465f', '#ffffff', '#ffb03a']]),
      // La porte à un bout, les rayons sur le reste
      porte: x + l - 25,
      rayons: Array.from({ length: 120 }, () => alea.choisir(PRODUITS)),
      clients: Array.from({ length: Math.floor((l - 34) / 15) }, (_, i) => x + 13 + i * 15),
    }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresImmeuble(moi),
    ...moi.clients.map((x): Offre => ({ service: 'achats', x, y: moi.h, pour: ['humain'], pose: 'dos' })),
    { service: 'achats', x: moi.porte + 11, y: moi.h, places: 3, pour: ['humain'], cache: true },
    { service: 'gamelle', x: moi.boutique.x + 4, y: moi.h + 2, pour: ['petit'] },
  ],
  chemins: cheminsImmeuble,
  accroches: accrochesImmeuble,
  toitLibre: toitLibreImmeuble,
  eclaire: eclaireBoutique,

  apparence: {
    dessiner(p, moi) {
      dessinerImmeuble(p, moi)
      const { x, y, l } = moi.boutique, sol = moi.h, fin = moi.porte - 2
      // Salle très éclairée, comme toute supérette de nuit
      p.rect(x, y + 5, l, 45, '#c8d4e0')
      p.brille(x + 2, y + 12, l - 4, 38, '#c4dcdc')
      p.brille(x + 2, y + 12, l - 4, 2, '#ffffff')
      p.brille(x + 2, sol - 4, l - 4, 4, '#b8ccd4')
      // Rayons
      let k = 0
      for (let r = 0; r < 3; r++) {
        const ry = y + 24 + r * 8
        for (let i = x + 5; i < fin - 3; i += 4) {
          const c = moi.rayons[k++ % moi.rayons.length]!, h = 3 + (k * 7) % 3
          p.brille(i, ry - h, 3, h, c)
        }
        p.brille(x + 4, ry, fin - x - 5, 1, '#8a9cac')
      }
      // Vitres et affiches
      for (let i = x + 2; i < fin; i += 26) p.rect(i, y + 12, 1, 38, '#8a9ab0')
      p.rect(x, sol - 7, fin - x, 7, '#dfe6ee')
      p.rect(x, sol - 7, fin - x, 1, moi.bandes[0]!)
      p.rect(x, sol - 5, fin - x, 1, moi.bandes[2]!)
      // Portes automatiques
      p.piece({ x: moi.porte, y: y + 13, l: 22, h: 37, images: 8, ips: 0.8 }, (q, i) => {
        const ouvert = [0, 0, 0, 5, 8, 5, 0, 0][i]!
        q.brille(0, 0, 22, 37, '#d4ecea')
        q.brille(4, 8, 14, 3, '#ffb03a')
        q.brille(4, 14, 14, 3, '#5a9cf0')
        q.brille(0, 33, 22, 4, '#a8bcc8')
        for (const [px, pl] of [[0, 11 - ouvert], [11 + ouvert, 11 - ouvert]] as const) {
          q.brille(px, 0, pl, 37, '#bfe4ee')
          q.rect(px, 0, 1, 37, '#6a7c94')
          q.rect(px + pl - 1, 0, 1, 37, '#6a7c94')
        }
        q.rect(0, 0, 22, 1, '#6a7c94')
      })
      p.halo(x + l / 2, sol - 14, 60, '#d8fff4', 0.14)
      p.halo(moi.porte + 11, sol, 34, '#d0fff0', 0.16)
      // Bandeau lumineux à trois couleurs
      p.ombre(x, y + 11, l, 3, 0.25)
      p.devant(() => {
        p.rect(x - 2, y - 4, l + 4, 15, '#f4f6fa')
        moi.bandes.forEach((c, i) => p.brille(x - 2, y - 3 + i * 4, l + 4, 4, c))
        p.rect(x - 2, y + 10, l + 4, 1, '#6a7c94')
        const t = p.tailleTexte('MARKET')
        // Centré, mais jamais par-dessus le logo « 24 » des petites boutiques
        const cx = Math.max(Math.round(x + l / 2 - t.l / 2), x + 23)
        p.brille(cx - 4, y - 4, t.l + 8, 14, '#ffffff')
        p.texte('MARKET', cx, y - 4, moi.bandes[0]!, { brille: true })
        p.piece({ x: x + 2, y: y - 2, l: 15, h: 10, images: 2, ips: 1 }, (q, i) => {
          q.brille(0, 0, 15, 10, i ? '#ffffff' : moi.bandes[0]!)
          q.texte('24', 2, -2, i ? moi.bandes[0]! : '#ffffff', { brille: true })
        })
        p.halo(x + l / 2, y + 3, 50, moi.bandes[0]!, 0.25)
      })
    },
  },
})
