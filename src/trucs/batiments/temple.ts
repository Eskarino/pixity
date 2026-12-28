import { cheminsEnclos, definirTruc, dessinerEnclos, eclaireEnclos, feuillage, lanterne, lanternePierre, offresEnclos, planEnclos, type Offre, type Pinceau } from '@/kit'

const ROUGE = ['#e8603f', '#cc3f34', '#8c2c34'] as const

/** Un petit sanctuaire de quartier : on passe le torii, on joint les mains, on repart. */
export default definirTruc({
  id: 'temple',
  nom: 'Petit temple',
  categorie: 'batiment',
  etiquettes: ['calme'],
  apparition: { ou: ['rue'], frequence: 0.4, superposable: true, degage: true },

  creer(alea, place) {
    const plan = planEnclos(alea, place, 88), { x, l } = plan.lieu
    return { ...plan, cx: Math.round(x + l / 2), torii: plan.plan ? Math.min(l - 6, 62) : 76, ema: Array.from({ length: 8 }, () => alea.chance(0.75)) }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresEnclos(moi),
    // Deux de chaque côté, tournés vers l'autel
    ...[-22, -12, 12, 22].map((dx): Offre => ({ service: 'recueillement', x: moi.cx + dx, y: moi.h, pour: ['humain'], pose: 'prier', vers: dx < 0 ? 1 : -1, attrait: 1.5 })),
    { service: 'perchoir', x: moi.cx, y: moi.h - 4, etiquettes: ['hauteur'], pour: ['petit'] },
    ...(moi.plan ? [{ service: 'abri', x: moi.lieu.x + 5, y: moi.h, places: 2 }] : []),
  ],
  chemins: cheminsEnclos,
  accroches: () => [],
  eclaire: (moi) => eclaireEnclos(moi, '#ffcf98'),

  apparence: {
    dessiner(p, moi) {
      dessinerEnclos(p, moi, '#4c4258', '#3a2430')
      const { x, l } = moi.lieu, sol = moi.h, { cx } = moi, dehors = !moi.plan
      if (dehors) {
        // Un bosquet sombre derrière, puis un muret
        const verts = ['#5a9a70', '#3a7458', '#264e44'] as const
        for (const [dx, dy, r] of [[-0.36, 44, 17], [0.36, 46, 18], [-0.17, 58, 17], [0.18, 60, 16]] as const) {
          const a = cx + Math.round(dx * l)
          p.rect(a - 1, sol - dy, 3, dy - 4, '#4a3834')
          feuillage(p, a, sol - dy, r, verts)
        }
        p.rect(x, sol - 16, l, 16, '#9a94a8'); p.rect(x, sol - 18, l, 3, '#5c6684'); p.rect(x, sol - 18, l, 1, '#8490b0')
        for (let i = x + 3; i < x + l; i += 6) p.rect(i, sol - 16, 1, 1, '#404a68')
      } else for (let i = x + 4; i < x + l - 3; i += 7) p.rect(i, sol - 42, 1, 38, '#5c5068')
      p.rect(x, sol - 4, l, 4, '#a8a4b0'); p.rect(x, sol - 4, l, 1, '#ccc8d4')
      for (let i = x + 6; i < x + l; i += 12) p.rect(i, sol - 3, 1, 3, '#84809a')

      sanctuaire(p, cx, sol, dehors)
      // Plaquettes de vœux, s'il y a la place
      const bord = moi.torii / 2 + 4
      if (dehors) {
        for (const s of [-1, 1]) lanternePierre(p, cx + s * (bord + 5), sol)
        if (l >= 124) {
          const ex = x + 1
          p.rect(ex, sol - 21, 10, 1, '#6a4a3c'); p.rect(ex + 1, sol - 21, 1, 21, '#6a4a3c'); p.rect(ex + 8, sol - 21, 1, 21, '#6a4a3c')
          moi.ema.forEach((la, i) => { if (la) p.rect(ex + (i % 2) * 5, sol - 19 + (i >> 1) * 4, 4, 3, i % 3 ? '#e0b880' : '#f0d4a4') })
        }
      }
      torii(p, cx, sol, moi.torii, dehors ? 74 : 43)
      for (const s of [-1, 1]) lanterne(p, cx + s * Math.round(moi.torii / 2 - 14) - 3, sol - (dehors ? 56 : 31), '#ff7a4a', '#ffd08a', 7, 10)
    },
  },
})

/** L'autel : marches, cloche et corde, toit de tuiles aux coins relevés. */
function sanctuaire(p: Pinceau, cx: number, sol: number, grand: boolean) {
  const l = grand ? 36 : 26, h = grand ? 28 : 19, x = cx - l / 2, base = sol - 6, yt = base - h
  p.rect(x - 5, sol - 3, l + 10, 3, '#8a869a'); p.rect(x - 5, sol - 3, l + 10, 1, '#c4c0d0')
  p.rect(x - 2, sol - 6, l + 4, 3, '#9c98ac'); p.rect(x - 2, sol - 6, l + 4, 1, '#d4d0dc')
  p.rect(x, yt, l, h, '#8a5a3c'); p.rect(x, yt, 2, h, '#b07c54'); p.rect(x + l - 2, yt, 2, h, '#5c3a2c')
  // L'intérieur, éclairé aux bougies
  p.brille(x + 4, yt + 4, l - 8, h - 4, '#6a3424')
  p.brille(x + 6, yt + 6, l - 12, h - 9, '#e09a4a')
  p.brille(cx - 2, yt + 8, 5, h - 13, '#ffe8a8')
  for (const dx of [-7, 7]) { p.brille(cx + dx, base - 6, 1, 3, '#fff4dc'); p.brille(cx + dx, base - 7, 1, 1, '#ffcf4a') }
  // Tronc à offrandes
  p.rect(cx - 6, base - 5, 13, 5, '#6a4630'); p.rect(cx - 6, base - 5, 13, 1, '#a87850'); for (let i = -4; i < 6; i += 3) p.rect(cx + i, base - 4, 1, 2, '#3a2620')
  // Corde sacrée et papiers pliés
  p.rect(x + 1, yt + 3, l - 2, 2, '#e8d49a'); for (let i = x + 3; i < x + l - 2; i += 4) p.rect(i, yt + 3, 1, 2, '#b89c5c')
  for (let i = x + 5; i < x + l - 4; i += 7) { p.brille(i, yt + 5, 2, 2, '#ffffff'); p.brille(i + 1, yt + 7, 2, 2, '#ffffff') }
  p.rect(cx, yt + 5, 1, 6, '#e0465f'); p.brille(cx - 1, yt + 4, 3, 2, '#ffd04a')
  // Toit
  const rangs = grand ? 11 : 7
  for (let i = 0; i <= rangs; i++) {
    const t = i / rangs, r = Math.round((l / 2 + 8) * (0.42 + 0.58 * t ** 1.5))
    p.rect(cx - r, yt - rangs + i, r * 2 + 1, 1, i % 3 === 2 ? '#33466a' : '#4f6a8f')
    for (let k = cx - r + 2; k < cx + r; k += 5) p.rect(k, yt - rangs + i, 1, 1, '#7391b8')
  }
  const r = l / 2 + 8
  for (const s of [-1, 1]) p.rect(s < 0 ? cx - r - 1 : cx + r - 1, yt - 2, 3, 2, '#7391b8')
  p.rect(cx - 9, yt - rangs - 2, 19, 2, '#7391b8'); for (const dx of [-8, 0, 8]) p.rect(cx + dx, yt - rangs - 3, 1, 1, '#ffd04a')
  p.ombre(x - 2, yt + 1, l + 4, 2, 0.35)
  p.halo(cx, base - 8, grand ? 40 : 30, '#ffb060', 0.4)
}

/** Le portique rouge. `l` : distance entre les bords extérieurs du linteau. */
function torii(p: Pinceau, cx: number, sol: number, l: number, h: number) {
  const [clair, base, sombre] = ROUGE, e = h > 60 ? 5 : 4, haut = sol - h, ecart = Math.round(l / 2 - 8)
  for (const s of [-1, 1]) {
    const x = cx + s * ecart - (e >> 1)
    p.ombre(x + e, haut + 8, 2, h - 8, 0.2)
    p.rect(x, haut + 4, e, h - 4, base); p.rect(x, haut + 4, 1, h - 4, clair); p.rect(x + e - 1, haut + 4, 1, h - 4, sombre)
    p.rect(x - 1, sol - 5, e + 2, 5, '#34304a')
  }
  // Traverse basse, puis linteau noir aux pointes relevées
  const yb = haut + (h > 60 ? 13 : 10)
  p.rect(cx - ecart - 6, yb, ecart * 2 + 13, 3, base); p.rect(cx - ecart - 6, yb, ecart * 2 + 13, 1, clair)
  for (let i = -l / 2; i <= l / 2; i++) {
    const y = haut + 2 - Math.round((Math.abs(i) / (l / 2)) ** 3 * 3)
    p.rect(cx + i, y, 1, 2, '#34304a'); p.rect(cx + i, y, 1, 1, '#5c5678'); p.rect(cx + i, y + 2, 1, 3, base); p.rect(cx + i, y + 4, 1, 1, sombre)
  }
  p.rect(cx - 4, haut + 5, 9, yb - haut - 4, '#34304a'); p.rect(cx - 3, haut + 6, 7, yb - haut - 6, '#ffd04a')
}
