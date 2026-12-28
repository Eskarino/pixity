import { accesPiece, accrochesImmeuble, cheminsImmeuble, definirTruc, dessinerImmeuble, eclaireBoutique, enseigne, HABITS, nuance, offresImmeuble, plancher, planImmeuble, portePiece, seuil, toitLibreImmeuble, type Offre } from '@/kit'

/** Hauteur du muret sous la baie : il cache les pieds de ceux qui sont dans la pièce. */
const MURET = 7
const FILS = ['#ff4d6d', '#ffb03a', '#ffe27a', '#5cff9d', '#4de8ff', '#4a8af0', '#9d7bff', '#ff5ce1', '#f4f2ff']

/** L'atelier occupe le premier étage ; en bas, une boutique de tissus. */
export default definirTruc({
  id: 'atelier',
  nom: 'Cats\'n\'Cast, atelier DIY',
  categorie: 'batiment',
  etiquettes: ['boutique'],
  // Un seul par ville, mais toujours là.
  apparition: { ou: ['rue'], frequence: 0, min: 1, max: 1, largeur: [122, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { enseignes: ['手作り', '洋裁', '喫茶店'] })
    // Une seule grande baie à la place des fenêtres du premier, et rien qui pende devant.
    plan.etages[0] = { baies: [], balcons: [] }
    const { x, l } = plan.boutique, e = plan.enseigne
    if (e) e.y = Math.min(e.y, plancher(plan, 1) - 22 - e.texte.length * 12)
    return {
      ...plan, enseigne: e && e.y > 30 ? e : null, sol: plancher(plan, 0), porte: x + l - 21,
      robe: alea.choisir(HABITS), ceinture: alea.choisir(HABITS), table: alea.choisir(HABITS),
      rouleaux: Array.from({ length: 24 }, () => alea.choisir(HABITS)), bobines: Array.from({ length: 24 }, () => alea.choisir(FILS)),
    }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => {
    const { x, l } = moi.boutique, { sol } = moi
    return [
      ...offresImmeuble(moi),
      // Dans l'atelier
      { service: 'essayage', x: x + 22, y: sol, pour: ['artisan'], pose: 'epingler', vers: -1 },
      { service: 'couture', x: x + 45, y: sol, pour: ['artisan'], pose: 'coudre', vers: -1 },
      { service: 'decoupe', x: x + 69, y: sol, pour: ['artisan'], pose: 'couper', vers: -1 },
      { service: 'perchoir', x: x + 12, y: sol - MURET, etiquettes: ['interieur'], pour: ['petit'] },
      { service: 'perchoir', x: x + l - 11, y: sol - 10, etiquettes: ['interieur'], pour: ['petit'] },
      { service: 'ecriteau', piece: 'couture', x: x + 37, y: sol - 9 },
      // En bas, la boutique de tissus
      ...[14, 34, 54].map((dx): Offre => ({ service: 'achats', x: x + dx, y: moi.h, pour: ['humain'], pose: 'dos' })),
      { service: 'achats', x: moi.porte + 9, y: moi.h, places: 3, pour: ['humain'], cache: true },
      { service: 'abri', x: moi.porte - 4, y: moi.h },
    ]
  },
  chemins: (moi) => {
    const { x, l } = moi.boutique, porte = seuil(moi)
    return [...cheminsImmeuble(moi), ...accesPiece(moi, 0, 'couture'), { type: 'interieur', piece: 'couture', points: [[Math.min(porte, x + 9), moi.sol], [Math.max(porte, x + l - 9), moi.sol]] }]
  },
  // Aucun câble accroché au ras de la baie
  accroches: (moi) => accrochesImmeuble(moi).filter((a) => a.y < plancher(moi, 1)),
  toitLibre: toitLibreImmeuble,
  // La vitrine éclaire la rue, et les lampes ceux qui sont dans la pièce.
  eclaire: (moi) => [...eclaireBoutique(moi), { x: moi.boutique.x + moi.boutique.l / 2, y: moi.sol, rayon: moi.boutique.l, couleur: '#fff0dc', force: 1 }],

  apparence: {
    dessiner(p, moi) {
      dessinerImmeuble(p, moi)
      const { x, y, l } = moi.boutique, { sol, porte: px } = moi, haut = plancher(moi, 1) + 3

      // --- Premier étage : l'atelier. Mur bleu-vert, qui fait ressortir une chevelure rousse
      p.rect(x, haut, l, sol - haut, '#2f6a70')
      p.brille(x + 2, haut + 1, l - 4, sol - haut - 1, '#5c9a9c')
      p.brille(x + 2, haut + 1, l - 4, 2, '#437a80')

      portePiece(p, moi, sol)

      // Mur de bobines, au-dessus de la machine
      for (const [k, by] of [sol - 35, sol - 31, sol - 27].entries()) {
        p.brille(x + 27, by + 3, 24, 1, '#6a4028')
        for (let i = 0; i < 8; i++) p.brille(x + 28 + i * 3, by, 2, 3, moi.bobines[k * 8 + i]!)
      }
      // Panneau d'outils : ciseaux, règle, marteau, pince
      const ox = x + 54, oy = sol - 32
      p.brille(ox, oy, 24, 13, '#e0b880')
      for (let i = 2; i < 23; i += 3) for (let k = 2; k < 12; k += 3) p.brille(ox + i, oy + k, 1, 1, '#b88850')
      p.brille(ox + 2, oy + 2, 1, 5, '#e8f0ff'); p.brille(ox + 4, oy + 2, 1, 5, '#e8f0ff'); p.brille(ox + 1, oy + 7, 2, 3, '#e0465f'); p.brille(ox + 4, oy + 7, 2, 3, '#e0465f')
      p.brille(ox + 8, oy + 2, 2, 9, '#ffe27a'); p.brille(ox + 8, oy + 4, 1, 1, '#5a4a20'); p.brille(ox + 8, oy + 7, 1, 1, '#5a4a20')
      p.brille(ox + 12, oy + 2, 5, 2, '#5a6090'); p.brille(ox + 14, oy + 4, 1, 7, '#7a4a2a')
      p.brille(ox + 19, oy + 2, 3, 4, '#a9afc8'); p.brille(ox + 19, oy + 6, 1, 5, '#2fae8a'); p.brille(ox + 21, oy + 6, 1, 5, '#2fae8a')
      // Tissus pliés, s'il reste de la place
      for (let k = 0; x + 82 + k * 9 < x + l - 9; k++) for (let i = 0; i < 6; i++) p.brille(x + 81 + k * 9, sol - 17 - i * 3, 8, 2, moi.rouleaux[(k * 6 + i) % 24]!)

      // Mannequin de couture, avec la pièce en cours
      const mx = x + 5, my = sol - 26
      p.brille(mx + 3, my, 2, 2, '#6a4028'); p.brille(mx + 2, my + 2, 4, 2, '#f0dcc0')
      p.brille(mx, my + 4, 8, 6, moi.robe); p.brille(mx + 1, my + 10, 6, 2, moi.ceinture)
      for (let i = 0; i < 9; i++) p.brille(mx + 1 - (i >> 2), my + 12 + i, 6 + 2 * (i >> 2), 1, i % 4 === 3 ? nuance(moi.robe, 0.3) : moi.robe)
      p.brille(mx + 1, my + 5, 1, 14, nuance(moi.robe, 0.35)); p.brille(mx + 6, my + 6, 1, 14, nuance(moi.robe, -0.25))

      // Table et machine à coudre
      const tx = x + 21
      p.brille(tx, sol - 10, 20, 2, '#e8c090')
      p.brille(tx + 1, sol - 8, 1, 8, '#7a4a2a'); p.brille(tx + 18, sol - 8, 1, 8, '#7a4a2a')
      p.brille(tx + 2, sol - 12, 13, 2, '#f4f2ff'); p.brille(tx + 2, sol - 18, 4, 6, '#f4f2ff'); p.brille(tx + 2, sol - 19, 12, 3, '#ffffff')
      p.brille(tx + 12, sol - 16, 2, 2, '#d8d4e8'); p.brille(tx + 3, sol - 16, 2, 2, '#ff5c7a')
      p.piece({ x: tx + 12, y: sol - 15, l: 2, h: 3, images: 2, ips: 8 }, (q, i) => q.brille(0, i, 1, 2, '#8a90b0'))
      p.halo(tx + 9, sol - 14, 14, '#ffe0a0', 0.25)
      p.halo(x + l / 2, sol - 14, 50, '#ffd090', 0.2)
      p.brille(x + 42, sol - 8, 7, 2, '#e0465f')

      // --- Rez-de-chaussée : rouleaux de tissu debout, et porte vitrée
      const bas = moi.h
      p.rect(x, y + 4, l, 46, '#2f4a50')
      p.brille(x + 2, y + 12, px - x - 5, 32, '#c99a68')
      p.brille(x + 2, y + 12, px - x - 5, 3, '#a87042')
      for (let i = 0; x + 5 + i * 7 < px - 9; i++) {
        const c = moi.rouleaux[i % 24]!, rx = x + 5 + i * 7, ry = bas - 27 - (i % 3) * 3
        p.brille(rx, ry, 5, bas - 6 - ry, c); p.brille(rx, ry, 1, bas - 6 - ry, nuance(c, 0.35)); p.brille(rx + 4, ry, 1, bas - 6 - ry, nuance(c, -0.25))
        p.brille(rx + 1, ry - 1, 3, 1, '#f0dcc0')
        if (i % 2) for (let k = ry + 4; k < bas - 8; k += 4) p.brille(rx + 1 + (k % 3), k, 1, 1, nuance(c, 0.6))
      }
      p.rect(x, bas - 6, l, 6, '#28585e'); p.rect(x, bas - 6, l, 1, '#7ab8b4')
      p.rect(px - 2, y + 9, 22, 41, '#2f6a70')
      p.brille(px, y + 12, 18, 38, '#b87c48')
      p.brille(px + 2, y + 15, 14, 21, '#ecc083')
      p.rect(px + 2, bas - 12, 14, 10, '#8a5634')
      p.rect(px + 15, bas - 18, 1, 5, '#ffe08a')
      p.halo(x + l / 2, bas - 14, 54, '#ffc070', 0.2)

      p.devant(() => {
        // Table de coupe, devant celle qui coupe
        const cx = x + 53, cl = l - 57
        p.brille(cx, sol - 10, cl, 2, '#f0cc98'); p.brille(cx + 1, sol - 8, cl - 2, 8, '#8a5634')
        p.brille(cx + 2, sol - 11, 10, 1, moi.table); p.brille(cx, sol - 10, 3, 3, moi.table)
        // Muret de la baie
        p.rect(x - 1, sol - MURET, l + 2, MURET, '#2f6a70')
        p.rect(x - 2, sol - MURET, l + 4, 2, '#7ab8b4')
        for (let i = x + 4; i < x + l - 11; i += 14) p.rect(i, sol - MURET + 3, 11, 3, '#28585e')
        // Bandeau de la boutique, puis enseignes
        p.rect(x - 2, y, l + 4, 10, '#28585e')
        p.brille(x - 2, y + 9, l + 4, 1, '#ffb03a')
        enseigne(p, x + (px - x) / 2, y - 1, { texte: 'FABRICS', couleur: '#4de8ff' })
        const ey = plancher(moi, 1) - 12
        const nom = 'CATS\'N\'CAST', large = p.tailleTexte(nom).l + 9, bobine = l >= large + 23
        enseigne(p, x + l / 2 - (bobine ? 11 : 0), ey, { texte: nom, couleur: '#ffb03a' })
        // Bobine et aiguille au néon, si la façade est assez large
        if (bobine) p.piece({ x: x + l / 2 - 10 + large / 2, y: ey - 2, l: 21, h: 18, vie: 'neon' }, (q) => {
          q.rect(0, 0, 21, 18, '#2a2244')
          q.brille(2, 3, 8, 2, '#fff6ff'); q.brille(2, 13, 8, 2, '#fff6ff')
          for (let i = 0; i < 4; i++) q.brille(3, 5 + i * 2, 6, 1, '#ff5ce1')
          q.brille(9, 11, 3, 1, '#ff5ce1'); q.brille(12, 12, 2, 1, '#ff5ce1'); q.brille(14, 10, 1, 2, '#ff5ce1'); q.brille(15, 5, 1, 5, '#ff5ce1')
          q.brille(16, 3, 2, 1, '#e8f0ff'); q.brille(16, 5, 2, 1, '#e8f0ff'); q.brille(16, 3, 1, 9, '#e8f0ff'); q.brille(17, 3, 1, 11, '#e8f0ff'); q.brille(17, 14, 1, 2, '#e8f0ff')
          q.halo(10, 9, 20, '#ff5ce1', 0.3)
        })
      })
    },
  },
})
