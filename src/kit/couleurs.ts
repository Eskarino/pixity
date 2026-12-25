/** Couleurs vues en plein jour : la lumière du moment fait le reste. */
export const NEONS = ['#ff4d6d', '#ff5ce1', '#4de8ff', '#ffb03a', '#9d7bff', '#5cff9d']

export interface Mur { base: string; clair: string; sombre: string }
export const MURS: Mur[] = [
  { base: '#7a6ea6', clair: '#9c92c8', sombre: '#544a7c' },
  { base: '#a5688a', clair: '#c98dad', sombre: '#74445f' },
  { base: '#5e7cae', clair: '#84a4d2', sombre: '#41567c' },
  { base: '#b3806a', clair: '#d6a48a', sombre: '#7e563f' },
  { base: '#64929c', clair: '#8cb8c0', sombre: '#44686f' },
  { base: '#aa9f92', clair: '#cec4b4', sombre: '#786e64' },
]
export const PEAUX = ['#f7d7b5', '#f2c29b', '#e0a878', '#c08457', '#8f5a3a', '#6b4230']
export const CHEVEUX = ['#2b2233', '#2b2233', '#3d2a3a', '#5a3520', '#8a4a2a', '#d0a24c', '#b8b4c8', '#ff5ce1', '#35c8e0', '#8f6bff', '#e0465f']
export const HABITS = ['#e0465f', '#3f7fe0', '#8a5ad6', '#2fae8a', '#e8a23a', '#d8d8ea', '#5a6090']

/** Éclaircit (f > 0) ou assombrit (f < 0) une couleur, de -1 à 1. */
export const nuance = (c: string, f: number) => '#' + [1, 3, 5].map((i) => {
  const v = parseInt(c.slice(i, i + 2), 16)
  return Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)).toString(16).padStart(2, '0')
}).join('')
