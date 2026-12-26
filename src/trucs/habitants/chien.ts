import { definirTruc } from '@/kit'

/** Pelage, poitrail, oreilles, puis silhouette : pattes courtes ou longues, queue enroulée ou droite. */
const RACES = [
  { robe: '#d98a4a', clair: '#f8e4c8', oreille: '#b86a34', pattes: 3, queue: 'enroulee', long: 9 }, // shiba
  { robe: '#e0a05a', clair: '#ffffff', oreille: '#c07a3a', pattes: 2, queue: 'courte', long: 11 }, // corgi
  { robe: '#3a3448', clair: '#6a6078', oreille: '#2a2436', pattes: 4, queue: 'droite', long: 9 },
  { robe: '#f0ecf6', clair: '#ffffff', oreille: '#d0c8dc', pattes: 3, queue: 'pompon', long: 8 }, // caniche
  { robe: '#8a5a3c', clair: '#b07a54', oreille: '#5e3a28', pattes: 2, queue: 'droite', long: 12 }, // teckel
] as const

export default definirTruc({
  id: 'chien',
  nom: 'Chien en laisse',
  categorie: 'habitant',
  etiquettes: ['animal'],
  apparition: { ou: ['trottoir'], frequence: 1, min: 3, max: 8, avec: 'humain' },

  creer: (alea) => ({ race: alea.choisir(RACES), collier: alea.choisir(['#ff4d6d', '#4de8ff', '#ffcf4a', '#5cff9d']) }),
  taille: { l: 18, h: 13 },
  laisse: { x: 13, y: 6, couleur: '#e8a0b8' },

  deplacement: { mode: 'chemins', vitesse: [12, 18], emprunte: ['trottoir', 'escalier', 'toit', 'ascenseur'] },
  // Seul, il se promène ; avec son maître, il le suit.
  comportement: { depart: 'flaner', etats: { flaner: { action: 'marcher', duree: [10, 30], puis: { flaner: 2, assis: 1 } }, assis: { action: 'attendre', duree: [4, 10], puis: 'flaner' } } },

  apparence: {
    poses: { debout: { images: 4, ips: 4 }, marcher: { images: 4, ips: 8 } },
    dessiner(p, { race: r, collier }, { pose, image }) {
      const sol = 13, assis = pose === 'debout', x0 = 13 - r.long, dos = sol - r.pattes - 4
      const queue = (x: number, y: number) => {
        const bat = image % 2
        if (r.queue === 'enroulee') { p.rect(x, y - 2, 3, 1, r.robe); p.rect(x - 1, y - 1, 2, 2, r.robe); p.rect(x + 1, y - 1, 1, 1, r.clair) }
        else if (r.queue === 'courte') p.rect(x - 1, y - bat, 1, 2, r.robe)
        else { p.rect(x - 1, y - 1, 1, 2, r.robe); p.rect(x - 1 - bat, y - 3, 1, 2, r.robe); if (r.queue === 'pompon') p.rect(x - 2 - bat, y - 5, 3, 3, r.clair) }
      }
      p.rect(x0, sol, r.long + 2, 1, '#00000040')
      if (assis) {
        // Assis, il attend son maître en remuant la queue.
        p.rect(8, sol - 7, 5, 5, r.robe)
        p.rect(6, sol - 4, 6, 4, r.robe)
        p.rect(11, sol - 5, 2, 5, r.robe)
        p.rect(12, sol - 6, 1, 4, r.clair)
        queue(6, sol - 2)
      } else {
        p.rect(x0, dos, r.long, 4, r.robe)
        p.rect(x0 + 1, dos + 3, r.long - 2, 1, r.clair)
        const pas = [[0, 2], [1, 1], [2, 0], [1, 1]][image]!
        for (const [x, d] of [[x0, pas[0]], [x0 + 2, pas[1]], [x0 + r.long - 4, pas[1]], [x0 + r.long - 2, pas[0]]] as const) p.rect(x + d! - 1, dos + 4, 1, r.pattes, r.robe)
        queue(x0, dos)
      }
      const ty = (assis ? sol - 7 : dos) - 4
      p.rect(11, ty, 5, 5, r.robe)
      p.rect(15, ty + 2, 3, 2, r.clair)
      p.rect(17, ty + 2, 1, 1, '#2a2030')
      p.rect(14, ty + 1, 1, 1, '#2a2030')
      if (r.queue === 'enroulee' || r.queue === 'courte') { p.rect(11, ty - 2, 2, 2, r.oreille); p.rect(14, ty - 1, 1, 1, r.oreille) }
      else p.rect(11, ty + 1, 2, 4, r.oreille)
      p.brille(11, ty + 5, 3, 1, collier)
    },
  },
})
