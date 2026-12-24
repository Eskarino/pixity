import { definirMoment } from '@/moteur/types'

export default definirMoment({
  id: 'crepuscule', nom: 'Crépuscule', ordre: 3, heure: 19.5,
  ciel: ['#2a2462', '#5a3585', '#a9478c', '#ee6f72', '#ffb35c'],
  ambiante: '#b47f9c', lointain: '#8a4d8c', moyen: '#583a78', nuages: '#ff9a86',
  lumieres: 0.8, etoiles: 0.25,
})
