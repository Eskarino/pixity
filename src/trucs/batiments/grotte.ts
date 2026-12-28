import { accesPiece, accrochesImmeuble, cheminsImmeuble, definirTruc, dessinerImmeuble, eclaireBoutique, enseigne, HABITS, offresImmeuble, plancher, planImmeuble, portePiece, seuil, toitLibreImmeuble, type Offre } from '@/kit'

const MURET = 6
const MUR = { base: '#4a4a6c', clair: '#66668e', sombre: '#30304c' }
const CODE = ['#5cff9d', '#2fae6a', '#a8ffd0', '#4de8ff']

/** Une planque au dernier étage : des écrans, des câbles, un robot en chantier. En bas, des pièces détachées. */
export default definirTruc({
  id: 'grotte',
  nom: 'Grotte à robots',
  categorie: 'batiment',
  etiquettes: ['boutique'],
  // Une seule par ville, mais toujours là.
  apparition: { ou: ['rue'], frequence: 0, min: 1, max: 1, largeur: [122, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { toits: ['terrasse'], etages: [3, 4], enseignes: ['電脳堂', '部品'] })
    plan.mur = MUR
    plan.equipement = [{ type: 'antenne', x: Math.round(plan.l * 0.2) }, { type: 'antenne', x: Math.round(plan.l * 0.8) }]
    const n = plan.etages.length, sol = plancher(plan, n - 1), e = plan.enseigne
    plan.etages[n - 1] = { baies: [], balcons: [] }
    // L'enseigne verticale pend sous la planque, si elle y tient.
    if (e) e.y = sol + 5
    const tient = e && e.y + e.texte.length * 12 + 6 < plan.h - 58
    return {
      ...plan, enseigne: tient ? e : null, sol, porte: plan.boutique.x + plan.boutique.l - 21,
      lignes: Array.from({ length: 80 }, () => ({ x: alea.entier(0, 3), l: alea.entier(2, 9), c: alea.choisir(CODE) })),
      pieces: Array.from({ length: 60 }, () => alea.choisir([...HABITS, '#5cff9d', '#a9afc8'])),
    }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => {
    const { x } = moi.boutique, { sol } = moi, a = { y: sol, pour: ['bidouilleur'], vers: 1 as const }
    return [
      ...offresImmeuble(moi),
      // Dans la planque
      { service: 'code', x: x + 23, ...a, pose: 'taper' },
      { service: 'sieste', x: x + 23, ...a, pose: 'affale', quand: (c) => c.nuit < 0.5 },
      { service: 'fenetre', x: x + 53, ...a, pose: 'cafe' },
      { service: 'soudure', x: x + 57, ...a, pose: 'souder' },
      { service: 'chantier', x: x + 66, y: sol - 8, pour: ['robot'] },
      { service: 'ecriteau', piece: 'informatique', x: x + 15, y: sol - 9 },
      // En bas, les pièces détachées
      ...[14, 34, 54].map((dx): Offre => ({ service: 'achats', x: x + dx, y: moi.h, pour: ['humain'], pose: 'dos' })),
      { service: 'achats', x: moi.porte + 9, y: moi.h, places: 3, pour: ['humain'], cache: true },
      { service: 'abri', x: moi.porte - 4, y: moi.h },
    ]
  },
  chemins: (moi) => {
    const { x } = moi.boutique, porte = seuil(moi)
    return [...cheminsImmeuble(moi), ...accesPiece(moi, moi.etages.length - 1, 'informatique'), { type: 'interieur', piece: 'informatique', points: [[Math.min(porte, x + 19), moi.sol], [Math.max(porte, x + 61), moi.sol]] }]
  },
  // Aucun câble accroché au ras de la baie
  accroches: (moi) => accrochesImmeuble(moi).filter((a) => a.y > moi.sol),
  toitLibre: toitLibreImmeuble,
  // Ceux qui sont dans la pièce gardent leur teint : une lumière verte leur ferait une mine de zombie.
  eclaire: (moi) => [eclaireBoutique(moi)[0]!, { x: moi.boutique.x + 40, y: moi.sol, rayon: 70, couleur: '#fff2e8', force: 1 }],

  apparence: {
    dessiner(p, moi) {
      dessinerImmeuble(p, moi)
      const { x, y, l } = moi.boutique, { sol, porte: px } = moi, toit = plancher(moi, moi.etages.length), haut = toit + 3

      // Parabole sur le toit
      if (moi.toit === 'terrasse') {
        const dx = Math.round(moi.l / 2)
        p.rect(dx, toit - 9, 2, 9, '#767c9c'); p.rect(dx - 3, toit - 2, 8, 2, '#5c6282')
        for (let i = 0; i < 9; i++) p.rect(dx - 7 + i, toit - 19 + i, 3 + Math.round(Math.sin((i / 8) * Math.PI) * 3), 2, i < 4 ? '#eceefa' : '#c3c8de')
        p.ligne(dx, toit - 13, dx + 6, toit - 19, '#767c9c'); p.brille(dx + 6, toit - 20, 2, 2, '#ff4d6d')
      }

      // --- La planque : murs sombres, lueur verte
      p.rect(x, haut, l, sol - haut, '#1a1c30')
      p.brille(x + 2, haut + 1, l - 4, sol - haut - 1, '#34586e')
      p.brille(x + 2, haut + 1, l - 4, 6, '#26405a')
      for (let i = x + 8; i < x + l - 6; i += 13) p.brille(i, haut + 7, 1, sol - haut - 7, '#2c4c62')
      portePiece(p, moi, sol)
      // Câbles du plafond
      const cable = (x1: number, x2: number, creux: number, c: string) => { for (let i = x1; i <= x2; i++) { const t = (i - x1) / (x2 - x1); p.brille(i, haut + 1 + Math.round(4 * t * (1 - t) * creux), 1, 1, c) } }
      cable(x + 10, x + 34, 5, '#0e1020'); cable(x + 14, x + 60, 7, '#e0465f'); cable(x + 40, x + 74, 6, '#0e1020')
      p.brille(x + 72, haut + 1, 1, 6, '#0e1020')

      // Tour de serveurs
      p.brille(x + 3, sol - 29, 11, 29, '#0f1122'); p.brille(x + 3, sol - 29, 11, 1, '#4a5078')
      for (let i = 0; i < 6; i++) p.brille(x + 4, sol - 27 + i * 4, 9, 3, '#232846')
      p.piece({ x: x + 5, y: sol - 26, l: 7, h: 22, images: 4, ips: 3 }, (q, i) => {
        for (let k = 0; k < 6; k++) for (let j = 0; j < 3; j++) if ((k * 3 + j * 2 + i) % 4) q.brille(j * 3, k * 4, 1, 1, ['#5cff9d', '#4de8ff', '#ffb03a'][(k + j) % 3]!)
      })

      // Bureau et mur d'écrans dépareillés
      p.brille(x + 27, sol - 10, 23, 2, '#6a6e94'); p.brille(x + 28, sol - 8, 1, 8, '#3a3e60'); p.brille(x + 48, sol - 8, 1, 8, '#3a3e60')
      p.brille(x + 28, sol - 11, 7, 1, '#c8cce4')
      const ecran = (ex: number, ey: number, el: number, eh: number, k: number) => {
        p.brille(ex - 1, ey - 1, el + 2, eh + 2, '#0a0c1a')
        p.piece({ x: ex, y: ey, l: el, h: eh, images: 6, ips: 3 }, (q, i) => {
          q.brille(0, 0, el, eh, '#0c2a24')
          for (let r = 0; r * 2 < eh; r++) { const v = moi.lignes[(k * 13 + r + i) % 80]!; q.brille(v.x, r * 2, Math.min(v.l, el - v.x), 1, v.c) }
          q.halo(el / 2, eh / 2, 13, '#5cff9d', 0.3)
        })
      }
      ecran(x + 36, sol - 22, 12, 10, 0)
      ecran(x + 28, sol - 33, 9, 8, 1)
      // Mini Pixity : un ciel, trois immeubles, des fenêtres
      p.brille(x + 39, sol - 33, 13, 8, '#0a0c1a'); p.brille(x + 40, sol - 32, 11, 6, '#5a3a8a'); p.brille(x + 40, sol - 29, 11, 1, '#ff8ab0')
      for (const [dx, h] of [[0, 3], [4, 5], [8, 4]]) { p.brille(x + 40 + dx!, sol - 26 - h!, 3, h!, '#1e1a3a'); p.brille(x + 41 + dx!, sol - 25 - h!, 1, 1, '#ffcf6e') }

      // Établi du robot, puis cartons s'il reste de la place
      p.brille(x + 64, sol - 8, 18, 2, '#8a6a4a'); p.brille(x + 65, sol - 6, 2, 6, '#4a3a34'); p.brille(x + 79, sol - 6, 2, 6, '#4a3a34')
      if (l > 96) { p.brille(x + 84, sol - 15, 10, 8, '#a87a4a'); p.brille(x + 84, sol - 15, 10, 1, '#d0a068'); p.brille(x + 88, sol - 15, 2, 8, '#e0c090'); p.brille(x + 86, sol - 19, 4, 4, '#f4f2ff'); p.brille(x + 86, sol - 18, 4, 1, '#e0465f') }
      p.halo(x + 40, sol - 14, 48, '#5cffb0', 0.22)
      p.halo(x + 73, sol - 14, 20, '#8fd8ff', 0.2)

      // --- Rez-de-chaussée : pièces détachées, et porte
      const bas = moi.h
      p.rect(x, y + 4, l, 46, '#1e2036')
      p.brille(x + 2, y + 12, px - x - 5, 32, '#34507a')
      for (let k = 0; k < 3; k++) {
        const ey = y + 21 + k * 9
        p.brille(x + 3, ey, px - x - 7, 1, '#8a94b4')
        for (let i = 0; x + 5 + i * 6 < px - 9; i++) { const h = 3 + ((i * 7 + k * 3) % 4); p.brille(x + 5 + i * 6, ey - h, 4, h, moi.pieces[(k * 17 + i) % 60]!); p.brille(x + 6 + i * 6, ey - h + 1, 1, 1, '#f4f2ff') }
      }
      p.rect(x, bas - 6, l, 6, '#2a2c48'); p.rect(x, bas - 6, l, 1, '#66668e')
      p.rect(px - 2, y + 9, 22, 41, '#2a2c48')
      p.brille(px, y + 12, 18, 38, '#3f4a70'); p.brille(px + 2, y + 15, 14, 21, '#6fa8c8')
      p.rect(px + 2, bas - 12, 14, 10, '#30365a'); p.rect(px + 15, bas - 18, 1, 5, '#c8d0e4')
      p.halo(x + l / 2, bas - 14, 54, '#6fb8ff', 0.18)

      p.devant(() => {
        // Store à moitié baissé, de travers
        for (let i = 0; i < 2; i++) p.rect(x + 1, haut + i * 2, l - 2, 1, '#6a6e94')
        p.rect(x + l - 24, haut + 4, 23, 1, '#6a6e94'); p.rect(x + l - 14, haut + 6, 13, 1, '#6a6e94')
        // Muret, avec canettes et boîte de ramen
        p.rect(x - 1, sol - MURET, l + 2, MURET, '#30304c'); p.rect(x - 2, sol - MURET, l + 4, 1, '#66668e')
        p.brille(x + 5, sol - MURET - 4, 2, 4, '#e0465f'); p.brille(x + 8, sol - MURET - 4, 2, 4, '#5cff9d'); p.brille(x + 11, sol - MURET - 2, 4, 2, '#4a8af0')
        p.brille(x + 43, sol - MURET - 3, 5, 3, '#f4f2ff'); p.brille(x + 43, sol - MURET - 2, 5, 1, '#e0465f'); p.brille(x + 46, sol - MURET - 6, 1, 3, '#c89a68')
        // Petit néon fatigué, sans boîtier
        p.piece({ x: x + l / 2 - 23, y: sol - 4, l: 47, h: 11, vie: 'casse' }, (q) => {
          q.rect(0, 0, 47, 11, '#1a1c30')
          q.texte('AI SHOP', 3, -1, '#5cff9d', { brille: true })
          q.halo(23, 5, 24, '#5cff9d', 0.25)
        })
        p.rect(x - 2, y, l + 4, 10, '#2a2c48'); p.brille(x - 2, y + 9, l + 4, 1, '#4de8ff')
        enseigne(p, x + (px - x) / 2, y - 1, { texte: 'PARTS', couleur: '#ff5ce1' })
      })
    },
  },
})
