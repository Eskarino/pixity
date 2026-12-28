import { definirTruc } from '@/kit'

const L = 31, H = 28

/** Pendu dans la vitrine de celui qui est sorti. Tant qu'il est chez lui, on ne voit rien. */
export default definirTruc({
  id: 'ecriteau',
  nom: 'Écriteau « Back soon »',
  categorie: 'decor',
  apparition: { ou: ['interieur'], installe: 'ecriteau', frequence: 0 },
  taille: { l: L, h: H },

  apparence: {
    dessiner(p, _moi, { marques }) {
      if (marques.has('occupe')) return
      p.devant(() => {
        // Une ficelle, un clou, un carton
        for (let i = 0; i < 7; i++) for (const s of [-1, 1]) p.brille(15 + s * i * 1.5, i, 1, 1, '#d8c8b0')
        p.brille(15, 0, 1, 1, '#ffe08a')
        p.brille(0, 7, L, 21, '#5a3a34')
        p.brille(1, 8, L - 2, 19, '#fff4dc')
        p.brille(1, 26, L - 2, 1, '#e0c8a0')
        p.texte('BACK', 4, 6, '#b8324a', { brille: true })
        p.texte('SOON', 4, 15, '#b8324a', { brille: true })
      })
    },
  },
})
