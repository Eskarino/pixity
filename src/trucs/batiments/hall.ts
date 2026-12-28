import { accrochesImmeuble, cheminsImmeuble, definirTruc, dessinerImmeuble, eclaireBoutique, offresImmeuble, planImmeuble, toitLibreImmeuble, type Offre } from '@/kit'

const FEUILLES = ['#3f8a5a', '#5cae72']

/** Un immeuble d'habitation : en bas, un hall tranquille, ses boîtes aux lettres et ses plantes. */
export default definirTruc({
  id: 'hall',
  nom: 'Hall d’immeuble',
  categorie: 'batiment',
  etiquettes: ['habitation', 'calme'],
  apparition: { ou: ['rue'], frequence: 0.8, largeur: [90, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { etages: [3, 4], enseignes: ['団地', 'アパート', '管理人'] })
    const { x, l } = plan.boutique, porte = x + (l >= 76 ? Math.round(l * 0.52) - 11 : l - 25)
    return {
      ...plan, porte,
      enseigne: alea.chance(0.4) ? plan.enseigne : null,
      nomRue: alea.choisir(['HANA', 'SORA', 'YUME', 'TSUKI', 'KAZE']),
      pierre: alea.choisir([['#8a7a86', '#b4a4ac'], ['#6a7a8a', '#94a6b4'], ['#8c7a68', '#b8a48c']] as const),
      mur: plan.mur,
      courrier: Array.from({ length: 24 }, () => alea.chance(0.25)),
      salon: l >= 76 ? porte + 25 : null,
    }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresImmeuble(moi),
    // Relever son courrier, ou monter chez soi
    { service: 'logement', x: moi.boutique.x + 13, y: moi.h, pour: ['humain'], pose: 'dos' },
    { service: 'logement', x: moi.porte + 11, y: moi.h, places: 4, pour: ['humain'], cache: true },
    ...(moi.salon === null ? [] : [6, 17].map((dx): Offre => ({ service: 'banc', x: moi.salon! + dx, y: moi.h, pour: ['humain'], pose: 'banc' }))),
    { service: 'abri', x: moi.porte - 5, y: moi.h, places: 2 },
  ],
  chemins: cheminsImmeuble,
  accroches: accrochesImmeuble,
  toitLibre: toitLibreImmeuble,
  eclaire: eclaireBoutique,

  apparence: {
    dessiner(p, moi) {
      dessinerImmeuble(p, moi)
      const { x, y, l } = moi.boutique, sol = moi.h, [pierre, clair] = moi.pierre, px = moi.porte
      p.rect(x, y + 6, l, 44, pierre)
      p.rect(x, y + 6, 1, 44, clair)
      // Le hall, derrière sa baie : lumière douce et sol ciré
      p.brille(x + 3, y + 13, l - 6, 37, '#d8b890')
      p.brille(x + 3, y + 13, l - 6, 3, '#b08c68')
      p.brille(x + 3, sol - 8, l - 6, 8, '#a88468')
      p.brille(x + 3, sol - 8, l - 6, 1, '#866450')
      for (let i = x + 8; i < x + l - 8; i += 9) p.brille(i, sol - 5, 5, 1, '#c8a488')
      // Boîtes aux lettres : du courrier dépasse de certaines
      const bx = x + 5
      p.brille(bx - 1, y + 19, 19, 19, '#5c6478')
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
        const cx = bx + c * 6, cy = y + 20 + r * 4 + (r > 1 ? 1 : 0)
        p.brille(cx, cy, 5, 3, '#b8c4d4'); p.brille(cx, cy, 5, 1, '#e4ecf4'); p.brille(cx + 1, cy + 1, 3, 1, '#4a5268')
        if (moi.courrier[r * 3 + c]) p.brille(cx + 2, cy + 1, 3, 2, '#fff8e8')
      }
      // Plafonniers
      for (const lx of [x + 14, px + 11, ...(moi.salon === null ? [] : [moi.salon + 11])]) {
        p.brille(lx - 3, y + 14, 7, 2, '#fff6dc')
        p.halo(lx, y + 18, 20, '#ffdca0', 0.32)
      }
      // Le coin salon : une banquette, un tableau et une grande plante
      if (moi.salon !== null) {
        const sx = moi.salon, fin = x + l - 4
        p.brille(sx + 5, y + 20, 13, 9, '#6a5040'); p.brille(sx + 6, y + 21, 11, 7, '#7ab0b8'); p.brille(sx + 6, y + 25, 11, 3, '#4a7a8a'); p.brille(sx + 13, y + 22, 2, 2, '#fff0c0')
        p.brille(sx, sol - 14, 23, 7, '#5a7a94'); p.brille(sx, sol - 14, 23, 1, '#8aacc4'); p.brille(sx, sol - 7, 23, 3, '#48647c')
        for (const dx of [1, 20]) p.brille(sx + dx, sol - 4, 2, 4, '#4a3830')
        if (fin - sx > 32) plante(sx + 29, 24)
      }
      // Porte vitrée à deux battants, et son digicode
      p.rect(px - 2, y + 12, 26, 38, pierre); p.rect(px - 2, y + 12, 26, 1, clair)
      p.brille(px, y + 14, 22, 36, '#f0d4a4')
      p.brille(px, sol - 6, 22, 6, '#c09c78')
      for (const dx of [0, 10, 11, 21]) p.rect(px + dx, y + 14, 1, 36, '#5a4a44')
      p.rect(px, y + 14, 22, 1, '#5a4a44'); p.rect(px, sol - 2, 22, 2, '#5a4a44')
      p.rect(px + 8, sol - 21, 1, 7, '#ffe08a'); p.rect(px + 13, sol - 21, 1, 7, '#ffe08a')
      for (let i = 0; i < 6; i++) { p.brille(px + 2 + i, y + 25 - i, 1, 2, '#fff4dc'); p.brille(px + 13 + i, y + 25 - i, 1, 2, '#fff4dc') }
      p.rect(px - 6, sol - 23, 3, 6, '#3a3a4c'); p.brille(px - 5, sol - 22, 1, 1, '#5cff9d')
      p.halo(px + 11, sol - 6, 36, '#ffd8a0', 0.22)
      // Un pot à côté de la porte
      pot(px - 9)
      p.devant(() => {
        // Auvent sobre et nom de l'immeuble, en petites lettres
        p.rect(x - 1, y + 4, l + 2, 7, pierre); p.rect(x - 1, y + 4, l + 2, 1, clair); p.ombre(x - 1, y + 10, l + 2, 1, 0.4)
        const t = p.tailleTexte(moi.nomRue), tx = Math.round(Math.max(x + 2, Math.min(x + l - t.l - 2, px + 11 - t.l / 2)))
        p.rect(tx - 4, y - 5, t.l + 7, 12, '#3a3444'); p.rect(tx - 4, y - 5, t.l + 7, 1, clair)
        p.texte(moi.nomRue, tx, y - 5, '#ffe8c0', { brille: true })
      })

      function pot(cx: number) {
        p.rect(cx - 3, sol - 6, 7, 6, '#a5583c'); p.rect(cx - 3, sol - 6, 7, 1, '#cc7a58')
        for (const [dx, h, k] of [[-4, 6, 0], [-1, 9, 1], [2, 7, 0]] as const) p.rect(cx + dx, sol - 6 - h, 3, h, FEUILLES[k]!)
      }
      function plante(cx: number, h: number) {
        p.brille(cx - 3, sol - 7, 7, 7, '#e8e0d4'); p.brille(cx - 3, sol - 7, 2, 7, '#ffffff')
        p.brille(cx, sol - h, 1, h - 7, '#4a6a48')
        for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, fy = sol - h + i * 3; p.brille(cx + (s < 0 ? -4 : 1), fy, 4, 2, FEUILLES[i % 2]!); p.brille(cx + s * 4, fy + 1, 1, 2, FEUILLES[i % 2]!) }
      }
    },
  },
})
