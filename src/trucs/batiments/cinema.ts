import { accrochesImmeuble, AFFICHE, cheminsImmeuble, definirTruc, dessinerAffiche, dessinerImmeuble, enseigne, offresImmeuble, plancher, planImmeuble, programme, toitLibreImmeuble, type Offre } from '@/kit'

const LA = AFFICHE.l + 2, HA = AFFICHE.h + 2, PORTE = 28, OR = '#ffcf6e'

/** Le cinéma du quartier : les affiches occupent tout le premier étage, et changent à chaque visite. */
export default definirTruc({
  id: 'cinema',
  nom: 'Cinéma',
  categorie: 'batiment',
  etiquettes: ['spectacle'],
  // Un seul par ville, mais toujours là.
  apparition: { ou: ['rue'], frequence: 0, min: 1, max: 1, largeur: [122, 150], superposable: true },

  creer(alea, place) {
    const plan = planImmeuble(alea, place, { enseignes: ['映画館', '映画', 'シネマ'] })
    // Les affiches remplacent les fenêtres du premier, et rien ne pend devant.
    plan.etages[0] = { baies: [], balcons: [] }
    const { x, l } = plan.boutique, e = plan.enseigne
    if (e) e.y = Math.min(e.y, plancher(plan, 1) - 22 - e.texte.length * 12)
    const n = l >= 4 * LA + 6 ? 4 : 3, ecart = (l - n * LA) / (n + 1)
    return {
      ...plan, enseigne: e && e.y > 30 ? e : null, porte: Math.round(x + l - PORTE - 3),
      affiches: Array.from({ length: n }, (_, i) => Math.round(x + ecart + i * (LA + ecart))),
      velours: alea.choisir(['#b8243c', '#a02a5a', '#2a4a9a']),
    }
  },
  taille: (moi) => ({ l: moi.l, h: moi.h }),

  offre: (moi) => [
    ...offresImmeuble(moi),
    ...moi.affiches.map((x): Offre => ({ service: 'affiche', x: x + LA / 2, y: moi.h, pour: ['humain'], pose: 'dos' })),
    { service: 'film', x: moi.porte + PORTE / 2, y: moi.h, places: 12, pour: ['humain'], cache: true },
    { service: 'abri', x: moi.porte - 5, y: moi.h, places: 3 },
  ],
  chemins: cheminsImmeuble,
  // Aucun câble accroché devant les affiches
  accroches: (moi) => accrochesImmeuble(moi).filter((a) => a.y < plancher(moi, 1)),
  toitLibre: toitLibreImmeuble,
  eclaire: ({ boutique: { x, l }, h }) => [{ x: x + l / 2, y: h, rayon: l * 0.8, couleur: '#ffe0b0', force: 0.9 }],

  apparence: {
    dessiner(p, moi, vue) {
      dessinerImmeuble(p, moi)
      const { x, y, l } = moi.boutique, sol = moi.h, px = moi.porte, c = moi.velours, haut = plancher(moi, 1) + 3
      const films = programme(vue.visite, moi.affiches.length)

      // --- Les affiches, dans leurs cadres dorés
      p.rect(x, haut, l, y + 6 - haut, '#2a1a34')
      for (let i = x + 1; i < x + l; i += 4) p.rect(i, haut, 1, y + 6 - haut, '#3a2446')
      moi.affiches.forEach((ax, i) => {
        p.brille(ax - 1, haut, LA + 2, HA + 1, '#8a5a24')
        p.brille(ax, haut, LA, HA, OR)
        dessinerAffiche(p, films[i]!, ax + 1, haut + 1)
        p.halo(ax + LA / 2, haut + HA / 2, 26, '#fff0d0', 0.13)
      })

      // --- Le hall, derrière ses vitres
      const vy = y + 18
      p.rect(x, y + 4, l, sol - y - 4, '#4a2030')
      p.brille(x + 2, vy, px - x - 5, sol - vy, '#e8a868')
      p.brille(x + 2, vy, px - x - 5, 4, '#c07a48')
      p.brille(x + 2, sol - 5, px - x - 5, 5, c)
      // Le guichet, et celle qui vend les billets
      const gx = x + 4
      p.brille(gx, vy + 2, 20, sol - vy - 2, OR); p.brille(gx + 2, vy + 5, 16, 14, '#fff4d8')
      p.brille(gx + 7, vy + 8, 6, 3, '#3d2a3a'); p.brille(gx + 7, vy + 10, 1, 4, '#3d2a3a'); p.brille(gx + 12, vy + 10, 1, 4, '#3d2a3a')
      p.brille(gx + 8, vy + 10, 4, 5, '#f7d7b5'); p.brille(gx + 8, vy + 11, 1, 1, '#2b2233'); p.brille(gx + 11, vy + 11, 1, 1, '#2b2233')
      p.brille(gx + 6, vy + 15, 8, 4, c); p.brille(gx + 9, vy + 15, 2, 2, '#ffffff')
      p.brille(gx, vy + 19, 20, 2, '#fff0c0'); p.brille(gx + 1, vy + 21, 18, sol - vy - 21, c)
      for (let i = gx + 3; i < gx + 19; i += 4) p.brille(i, vy + 22, 1, sol - vy - 23, OR)
      // La machine à pop-corn
      const mx = gx + 25
      p.brille(mx, vy + 6, 14, 3, '#e0465f'); p.brille(mx + 1, vy + 9, 12, 10, '#fff4d0'); p.brille(mx, vy + 19, 14, sol - vy - 19, '#e0465f')
      for (let i = mx + 2; i < mx + 13; i += 4) p.brille(i, vy + 20, 2, sol - vy - 21, '#ffffff')
      p.piece({ x: mx + 1, y: vy + 9, l: 12, h: 10, images: 4, ips: 5 }, (q, i) => {
        q.brille(0, 6, 12, 4, '#ffe27a'); q.brille(4, 0, 4, 3, '#8a90b0')
        for (let k = 0; k < 7; k++) q.brille((k * 5 + 1) % 11, 5 + (k % 3), 1, 1, '#ffffff')
        for (let k = 0; k < 4; k++) q.brille((k * 3 + i * 2) % 11, 1 + ((k * 2 + i * 3) % 5), 1, 1, '#ffffff')
      })
      // Un cordon rouge, s'il reste de la place
      for (let i = mx + 18; i + 12 < px - 2; i += 12) {
        for (const dx of [0, 11]) { p.brille(i + dx, sol - 12, 1, 11, OR); p.brille(i + dx - 1, sol - 13, 3, 1, '#fff0c0') }
        for (let k = 1; k < 11; k++) p.brille(i + k, sol - 11 + Math.round(3 * Math.sin((k / 11) * Math.PI)), 1, 2, '#e0465f')
      }

      // --- Les portes battantes
      p.rect(px - 2, vy - 2, PORTE + 4, sol - vy + 2, '#8a5a24')
      for (const dx of [0, PORTE / 2]) {
        p.brille(px + dx, vy, PORTE / 2 - 1, sol - vy, c)
        p.brille(px + dx + 2, vy + 3, PORTE / 2 - 5, 17, '#ffd89a'); p.brille(px + dx + 2, vy + 3, PORTE / 2 - 5, 4, '#c88a50')
        p.brille(px + dx + 2, sol - 7, PORTE / 2 - 5, 4, OR)
      }
      p.brille(px + PORTE / 2 - 3, vy + 13, 1, 7, '#fff0c0'); p.brille(px + PORTE / 2 + 1, vy + 13, 1, 7, '#fff0c0')
      p.halo(px + PORTE / 2, sol - 12, 34, '#ffc070', 0.25)
      p.halo(x + l / 2, sol - 8, 60, '#ffc070', 0.2)

      p.devant(() => {
        // La marquise : les titres défilent, les ampoules courent autour
        const mh = 17, my = y + 1
        p.rect(x - 4, my, l + 8, mh, '#8a1a30'); p.rect(x - 4, my + mh, l + 8, 2, '#4a1020')
        p.brille(x - 1, my + 3, l + 2, mh - 6, '#fff4d8')
        p.piece({ x: x - 1, y: my + 3, l: l + 2, h: mh - 6, images: films.length, ips: 0.35 }, (q, i) => {
          q.brille(0, 0, l + 2, mh - 6, '#fff4d8')
          const t = films[i]!.titre
          q.texte(t, (l + 2 - q.tailleTexte(t).l) / 2, -1, '#a01c34', { brille: true })
        })
        const tour: [number, number][] = []
        for (let i = x - 3; i < x + l + 3; i += 4) tour.push([i, 1])
        for (let i = x + l + 1; i > x - 4; i -= 4) tour.push([i, mh - 2])
        p.piece({ x: x - 4, y: my, l: l + 8, h: mh, images: 3, ips: 5 }, (q, i) => {
          tour.forEach(([bx, by], k) => (k % 3 === i ? q.brille(bx - x + 4, by, 1, 1, '#ffffff') : q.brille(bx - x + 4, by, 1, 1, '#ffb03a')))
        })
        for (const f of [0.2, 0.5, 0.8]) p.halo(x + l * f, my + 8, 32, '#ffd890', 0.2)
        enseigne(p, x + l / 2, plancher(moi, 1) - 13, { texte: 'CINEMA', couleur: '#ff4d6d' })
      })
    },
  },
})
