import { CHEMINS_DEHORS, definirTruc } from '@/kit'

const COULEURS: Record<string, string> = { g: '#3cb878', d: '#23805a', v: '#a4f4b4', j: '#ffe27a', n: '#14101e', b: '#ffffff', r: '#e0465f', o: '#ff8ab0' }
const CORPS = ['............j.j..', '............gggg.', '...........gggngg', '...........gggggg', '..........gvvobb.', '.j..dggggggg.....', 'jgg..ggggggg.....', '..gg.ggvvvg......', '...ggggvvgg......', '.....gg..gg......', '.....jj..jj......']
const AILES = {
  haute: ['.....r...', '....rrr..', '...rrorr.', '...roorr.', '....rorr.', '.....rrr.'],
  basse: ['.........', '.........', '.........', '.........', '..rrrrrr.', '.rroooorr', 'rroooorr.', '.rr.rr...'],
}
const DORT = ['.....rr..j.j...', '....rorr.gggg..', '...ggggggggnng.', '..gggggggggggg.', '.ggvvvvgggvbb..', '.jggggggggjj...']

/** Un bébé dragon : il volette à côté de celle qu'il suit partout, et dort sur le pouf quand elle est occupée à la maison. */
export default definirTruc({
  id: 'salameche',
  nom: 'Salamèche',
  categorie: 'habitant',
  etiquettes: ['dragon'],
  apparition: { ou: ['interieur'], piece: 'chambre', frequence: 0, min: 1, max: 1, avec: 'dragonniere' },
  taille: { l: 18, h: 20 },
  auToucher: { dit: ['Rawr!', 'Rrrr...'], marque: 'flamme' },

  recherche: { panier: 'panier' },
  auRepos: 'panier',
  deplacement: { mode: 'chemins', vitesse: [14, 14], emprunte: CHEMINS_DEHORS },
  // Seul, il fait des tours dans la chambre ; avec elle, il la suit.
  comportement: { depart: 'flaner', etats: { flaner: { action: 'marcher', sur: ['interieur'], duree: [4, 10], puis: { flaner: 1, dormir: 2 } }, dormir: { action: 'utiliser', besoin: 'panier', duree: [15, 30], puis: 'flaner' } } },

  apparence: {
    poses: { debout: { images: 4, ips: 6 }, marcher: { images: 4, ips: 9 }, dormir: { images: 2, ips: 0.8 } },
    dessiner(p, _moi, { pose, image, marques }) {
      const motif = (x: number, y: number, lignes: string[]) => lignes.forEach((ligne, j) => [...ligne].forEach((c, i) => { if (COULEURS[c]) p.rect(x + i, y + j, 1, 1, COULEURS[c]) }))
      const flamme = (x: number, y: number) => {
        p.brille(x, y, 3, 1, '#ffe27a'); p.brille(x + 1, y - 1, 4, 3, '#ff8a2a'); p.brille(x + 2, y, 2, 1, '#fff6c8'); p.brille(x + 5, y, 2, 1, '#ff5a2a'); p.brille(x + 4, y - 2, 1, 1, '#ff5a2a')
        p.halo(x + 3, y, 16, '#ff9a3a', 0.5)
      }
      if (pose === 'dormir') {
        motif(1, 14 - image, DORT.slice(0, 5)); motif(1, 19, DORT.slice(5))
        if (marques.has('flamme')) flamme(14, 18)
        return
      }
      const y = 4 + [0, 1, 1, 0][image]!
      p.rect(5, 20, 8, 1, '#00000030')
      motif(0, y, CORPS)
      motif(1, y - (image < 2 ? 1 : 0), image < 2 ? AILES.haute : AILES.basse)
      if (marques.has('flamme')) flamme(17, y + 4)
    },
  },
})
