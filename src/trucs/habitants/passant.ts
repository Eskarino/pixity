import { CHEVEUX, definirTruc, HABITS, PEAUX } from '@/kit'

export default definirTruc({
  id: 'passant',
  nom: 'Passant',
  categorie: 'habitant',
  etiquettes: ['humain'],
  apparition: { ou: ['trottoir'], frequence: 13, max: 55 },

  creer: (alea) => ({
    peau: alea.choisir(PEAUX),
    cheveux: alea.choisir(CHEVEUX),
    longs: alea.chance(0.4),
    haut: alea.choisir(HABITS),
    bas: alea.choisir(['#3a4270', '#5a4a78', '#35354c', '#7080a8']),
    sac: alea.chance(0.35),
    chapeau: alea.chance(0.15) ? alea.choisir(HABITS) : null,
    parapluie: alea.choisir(['#e0465f', '#4a8af0', '#ffcf4a', '#b0e0ff', '#5cbf8a', '#3a3a5a']),
  }),
  taille: { l: 14, h: 22 },

  offre: [{ service: 'compagnie', x: 14, y: 23, pour: ['chat'] }],
  recherche: {
    faim: 'repas',
    amusement: 'jeu',
    envies: 'achats',
    soif: 'verre',
    repos: 'logement',
    reverie: { service: 'point-de-vue', rayon: 900 },
    abri: { service: 'abri', rayon: 250 },
  },

  deplacement: { mode: 'chemins', vitesse: [9, 20], emprunte: ['trottoir', 'escalier', 'toit', 'ascenseur'] },
  comportement: {
    depart: 'flaner',
    etats: {
      flaner: { action: 'marcher', duree: [10, 35], puis: { flaner: 3, observer: 3, manger: 2.5, jouer: 1.5, acheter: 3.5, boire: 1.5, rentrer: 1.5, rever: 1.5 } },
      observer: { action: 'attendre', duree: [2, 6], puis: 'flaner' },
      manger: { action: 'utiliser', besoin: 'faim', duree: [15, 40], puis: 'flaner' },
      jouer: { action: 'utiliser', besoin: 'amusement', duree: [12, 35], puis: 'flaner' },
      acheter: { action: 'utiliser', besoin: 'envies', duree: [8, 22], puis: 'flaner' },
      boire: { action: 'utiliser', besoin: 'soif', duree: [15, 40], puis: 'flaner' },
      rentrer: { action: 'utiliser', besoin: 'repos', duree: [15, 45], puis: 'flaner' },
      rever: { action: 'utiliser', besoin: 'reverie', duree: [12, 30], puis: 'flaner' },
      abriter: { action: 'utiliser', besoin: 'abri', duree: [15, 40], puis: { flaner: 1, rentrer: 2 } },
    },
  },
  enDuo: 0.18,
  rencontre: { avec: 'humain', connait: 0.08, duree: [6, 16] },
  reactions: [
    { quand: (c) => c.pluie > 0.2, probabilite: 0.6, marque: 'parapluie' },
    { quand: (c) => c.pluie > 0.2, saufSi: 'parapluie', vitesse: 2.1 },
    { quand: (c) => c.pluie > 0.2, saufSi: 'parapluie', probabilite: 0.4, etat: 'abriter' },
  ],

  apparence: {
    poses: { debout: {}, marcher: { images: 4, ips: 6 }, courir: { images: 4, ips: 7 }, assis: { images: 2, ips: 1.5 }, jouer: { images: 2, ips: 5 }, dos: { images: 4, ips: 0.9 }, parler: { images: 8, ips: 2 } },
    dessiner(p, moi, { pose, image, marques }) {
      const marche = pose === 'marcher' || pose === 'courir'
      const dos = pose === 'assis' || pose === 'jouer' || pose === 'dos'
      const assis = pose === 'assis'
      const y = (assis ? 1 : 0) + (marche && image % 2 ? 1 : 0) - (assis && image ? 1 : 0)
      if (!assis) p.rect(3, 21, 8, 1, '#00000040')
      // Jambes
      const [a, b] = marche ? ([[4, 8], [6, 7], [8, 4], [6, 7]][image] as [number, number]) : [5, 8]
      if (assis) { p.rect(4, 15, 2, 5, moi.bas); p.rect(8, 15, 2, 5, moi.bas) }
      else {
        p.rect(a, 15, 2, 6, moi.bas)
        p.rect(b, 15, 2, 6, moi.bas)
        p.ombre(b, 15, 2, 6, 0.2)
        p.rect(a, 20, 3, 1, '#2a2436')
        p.rect(b, 20, 3, 1, '#2a2436')
      }
      // Buste
      p.rect(4, 8 - y, 6, 8, moi.haut)
      p.ombre(4, 8 - y, 1, 8, 0.3)
      p.rect(4, 15 - y, 6, 1, '#2a2436')
      if (moi.sac) p.rect(dos ? 5 : 2, 9 - y, dos ? 4 : 2, 5, '#5a4a40')
      // Bras
      const parapluie = marques.has('parapluie') && !dos
      const parle = pose === 'parler' && image < 4 // puis il écoute, le temps que l'autre réponde
      if (parle && !parapluie) p.rect(9, image % 2 ? 7 : 9, image % 2 ? 2 : 3, 2, moi.peau)
      else if (pose === 'jouer') { p.rect(3 - image, 9 - y, 1, 4, moi.peau); p.rect(10, 9 - y - image, 1, 4, moi.peau) }
      else if (pose === 'dos') p.rect(10, image === 1 ? 6 : 9, 1, image === 1 ? 4 : 5, moi.peau)
      else if (assis) p.rect(10, 9 - y - image, 1, 4, moi.peau)
      else if (parapluie) p.rect(9, 8 - y, 3, 2, moi.peau)
      else p.rect(marche && image === 0 ? 9 : 7, 9 - y, 1, 5, moi.peau)
      // Tête
      p.rect(4, 2 - y, 6, 6, dos ? moi.cheveux : moi.peau)
      p.rect(4, 1 - y, 6, 2, moi.cheveux)
      p.rect(4, 2 - y, 1, moi.longs ? 7 : 4, moi.cheveux)
      if (moi.longs) p.rect(3, 3 - y, 1, 6, moi.cheveux)
      if (!dos) p.rect(8, 4 - y, 1, 1, '#241c2c')
      if (moi.chapeau) { p.rect(4, -y, 6, 2, moi.chapeau); if (!dos) p.rect(9, 2 - y, 3, 1, moi.chapeau) }
      if (parapluie) {
        p.rect(11, -4 - y, 1, 13, '#d8d8ea')
        p.rect(7, -10 - y, 7, 1, moi.parapluie)
        p.rect(4, -9 - y, 13, 2, moi.parapluie)
        p.rect(2, -7 - y, 17, 2, moi.parapluie)
        for (const x of [2, 7, 12, 17]) p.rect(x, -5 - y, 2, 1, moi.parapluie)
        p.rect(8, -9 - y, 4, 1, '#ffffff')
        p.ombre(14, -8 - y, 5, 4, 0.25)
      }
      if (parle) {
        // Bulle, dont les points arrivent un à un
        const by = parapluie ? -21 : -10
        p.brille(2, by, 11, 6, '#f4f2ff')
        p.brille(3, by - 1, 9, 8, '#f4f2ff')
        p.brille(6, by + 7, 2, 1, '#f4f2ff')
        for (let i = 0; i < Math.min(3, image + 1); i++) p.brille(4 + i * 3, by + 2, 1, 2, '#4a3f8a')
      }
    },
  },
})
