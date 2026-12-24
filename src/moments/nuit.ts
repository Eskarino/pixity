import { definirMoment } from '@/moteur/types'

export default definirMoment({
  id: 'nuit', nom: 'Nuit', ordre: 4, heure: 22.5,
  ciel: ['#0a0a26', '#0f0f33', '#1a1848', '#2f2468', '#4a3274'],
  ambiante: '#6a64a8', lointain: '#1f2358', moyen: '#262150', nuages: '#3a3a78',
  lumieres: 1, etoiles: 1,
})
