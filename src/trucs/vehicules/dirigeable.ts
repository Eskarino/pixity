import { definirTruc, NEONS } from '@/kit'

/** Publicités, écran par écran : 10 lettres latines ou 5 signes japonais au plus. */
const PUBS = [
  ['DRINK', 'NEO-SODA', 'ネオソーダ'],
  ['HOT RAMEN', 'OPEN 24H', 'ラーメン'],
  ['WELCOME', 'TO PIXITY', 'ようこそ'],
  ['FLY', 'SKY TAXI', '空タクシー'],
  ['PLAY', 'ALL NIGHT', 'ゲーム'],
]

export default definirTruc({
  id: 'dirigeable',
  nom: 'Dirigeable publicitaire',
  categorie: 'vehicule',
  etiquettes: ['volant', 'geant'],
  apparition: { ou: ['ciel-lointain'], frequence: 0, toutesLes: [70, 160], max: 1, altitude: [35, 80] },

  creer: (alea) => ({ neon: alea.choisir(NEONS), toile: alea.choisir(['#8f94c4', '#b48aa8', '#7fa8b8']), slogans: alea.choisir(PUBS) }),
  taille: { l: 96, h: 42 },

  deplacement: { mode: 'vol', vitesse: [9, 13] },
  comportement: { depart: 'passer', etats: { passer: { action: 'voler', duree: [60, 100], puis: 'partir' } } },

  apparence: {
    miroir: false, // il porte du texte
    dessiner(p, moi) {
      p.ellipse(48, 16, 46, 15, moi.toile)
      p.ellipse(46, 10, 36, 6, '#ffffff30')
      p.ombre(2, 21, 92, 12, 0.35)
      for (const x of [22, 48, 74]) p.ombre(x, 2, 1, 29, 0.25)
      for (const x of [0, 88]) { p.rect(x, 8, 8, 4, moi.neon); p.rect(x, 20, 8, 4, moi.neon) }
      p.rect(36, 31, 24, 7, '#5a5678')
      p.brille(38, 33, 20, 3, '#ffe2a0')
      p.brille(30, 38, 2, 2, '#ff4d6d')
      p.piece({ x: 16, y: 9, l: 64, h: 15, images: moi.slogans.length, ips: 0.5, vie: 'neon' }, (q, i) => {
        const texte = moi.slogans[i]!
        q.rect(0, 0, 64, 15, '#2a2244')
        q.brille(0, 0, 64, 1, moi.neon)
        q.brille(0, 14, 64, 1, moi.neon)
        q.texte(texte, Math.round((64 - q.tailleTexte(texte).l) / 2), 1, moi.neon, { brille: true })
        q.halo(18, 7, 26, moi.neon, 0.35)
        q.halo(46, 7, 26, moi.neon, 0.35)
      })
    },
  },
})
