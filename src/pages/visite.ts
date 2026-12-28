const CLE = 'pixity-visite'

/**
 * Numéro de cette visite : un de plus à chaque ouverture de la page. La première part au hasard.
 * `voulue` (dans l'adresse : `?visite=3`) l'impose, pour montrer ou vérifier un dessin précis.
 */
export function compterVisite(voulue: string | null): number {
  if (voulue && /^\d{1,6}$/.test(voulue)) return Number(voulue)
  const hasard = Math.floor(Math.random() * 1000)
  try {
    const avant = localStorage.getItem(CLE), n = avant === null ? hasard : (Number(avant) + 1) % 1e6 || 0
    localStorage.setItem(CLE, String(n))
    return n
  } catch {
    return hasard // navigation privée : rien n'est retenu
  }
}
