/** Petite police 5×7 pour les lettres latines : chaque lettre = 5 colonnes, bit de poids faible en haut. */
const BRUT = `A7E1111117E B7F49494936 C3E41414122 D7F4141221C E7F49494941 F7F09090901 G3E4149497A H7F0808087F I00417F4100
J2040413F01 K7F08142241 L7F40404040 M7F020C027F N7F0408107F O3E4141413E P7F09090906 Q3E4151215E R7F09192946 S4649494931
T01017F0101 U3F4040403F V1F2040201F W3F4038403F X6314081463 Y0708700807 Z6151494543 03E5149453E 100427F4000 24261514946
32141454B31 41814127F10 52745454539 63C4A494930 70171090503 83649494936 9064949291E -0808080808 !00005F0000 &3649552250 .0060600000 '0000070000`
const LETTRES = new Map<string, number[]>([[' ', [0, 0, 0, 0, 0]]])
for (const m of BRUT.split(/\s+/)) LETTRES.set(m[0]!, [1, 3, 5, 7, 9].map((i) => parseInt(m.slice(i, i + 2), 16)))

export const connaitTexte = (t: string) => [...t.toUpperCase()].every((c) => LETTRES.has(c))
export const largeurPixels = (t: string) => t.length * 6 - 1

export function ecrirePixels(g: CanvasRenderingContext2D, t: string, x: number, y: number) {
  ;[...t.toUpperCase()].forEach((c, i) => LETTRES.get(c)!.forEach((col, dx) => {
    for (let dy = 0; dy < 7; dy++) if ((col >> dy) & 1) g.fillRect(x + i * 6 + dx, y + dy, 1, 1)
  }))
}
