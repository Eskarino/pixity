import { definirMoment } from '@/moteur/types'

export default definirMoment({
  id: 'jour', nom: 'Jour', ordre: 2, heure: 12,
  ciel: ['#3f8fd8', '#62abe6', '#8cc6f0', '#b9e0f5', '#e2f3f3'],
  ambiante: '#fffaf0', lointain: '#a4c4de', moyen: '#7f9dc2', nuages: '#ffffff',
  lumieres: 0.08, etoiles: 0,
})
