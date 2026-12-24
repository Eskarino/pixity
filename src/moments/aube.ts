import { definirMoment } from '@/moteur/types'

export default definirMoment({
  id: 'aube', nom: 'Aube', ordre: 1, heure: 6.5,
  ciel: ['#3a4a86', '#6d6bab', '#b583b4', '#f0a3a0', '#ffd0a0'],
  ambiante: '#c2a4bc', lointain: '#a589b8', moyen: '#7c6a9e', nuages: '#ffc4c0',
  lumieres: 0.4, etoiles: 0.15,
})
