import type { Pinceau } from '@/rendu/pinceau'

/** Taille d'une affiche. Le bas, à partir de y = 29, est pour son mot. */
export const AFFICHE = { l: 24, h: 36 }

type Trait = (x: number, y: number, l: number, h: number, couleur: string) => void
export interface Film {
  /** Écrit au fronton : 14 lettres au plus. */
  titre: string
  /** Écrit en bas de l'affiche : 6 lettres au plus. */
  mot: string
  /** Couleur du mot */
  encre: string
  /** (0,0) est le coin de l'affiche ; ce qui dépasse est coupé. */
  dessiner(t: Trait): void
}

/** Lettres de 3 × 5, une ligne par chiffre : de quoi écrire sur une affiche. */
const LETTRES: Record<string, string> = {
  A: '25755', B: '65656', C: '34443', D: '65556', E: '74647', F: '74644', G: '34553', H: '55755', I: '72227', J: '11152', K: '55655', L: '44447', M: '57755',
  N: '65555', O: '25552', P: '65644', Q: '25563', R: '65655', S: '34216', T: '72222', U: '55557', V: '55552', W: '55775', X: '55255', Y: '55222', Z: '71247', ' ': '00000',
}

const rond = (t: Trait, cx: number, cy: number, r: number, c: string) => {
  for (let y = -r; y <= r; y++) { const d = Math.round(Math.sqrt(r * r + r - y * y)); t(cx - d, cy + y, d * 2 + 1, 1, c) }
}
/** Ciel en dégradé, du haut jusqu'au bas de l'image. */
const ciel = (t: Trait, ...couleurs: string[]) => couleurs.forEach((c, i) => t(0, Math.floor((i * 36) / couleurs.length), 24, 36, c))
const points = (t: Trait, c: string, ...xy: [number, number][]) => xy.forEach(([x, y]) => t(x, y, 1, 1, c))
/** Dessin lettre par lettre : chaque lettre est une couleur, un point laisse voir le fond. */
const motif = (t: Trait, x: number, y: number, couleurs: Record<string, string>, lignes: string[]) =>
  lignes.forEach((ligne, j) => [...ligne].forEach((k, i) => { if (couleurs[k]) t(x + i, y + j, 1, 1, couleurs[k]) }))

/** Films inventés, dans l'ordre où ils passent. Pour en ajouter un, l'écrire ici suffit. Aucun vrai titre, aucun personnage connu. */
export const FILMS: Film[] = [
  {
    titre: 'DRAGON KING', mot: 'DRAGON', encre: '#ffe27a',
    dessiner(t) {
      ciel(t, '#2a0a24', '#4a1028', '#7a1c2c', '#b8402c')
      rond(t, 16, 9, 6, '#ffb03a'); rond(t, 16, 9, 4, '#ffd86a')
      // Le corps serpente derrière la tête, puis remonte
      motif(t, 1, 1, { g: '#2fae6a', d: '#1a6a4a', v: '#8af09a', j: '#ffe27a', r: '#e0465f', b: '#ffffff', n: '#10101c', o: '#ff8a2a' }, [
        '..j..j................',
        '..jj.jj...............',
        '...gggggg.............',
        '..ggvvvggg............',
        '.rgggngggggg..........',
        'rrgggggggvggg.........',
        '.rgggggggggggg........',
        '..rggggbgbggbd........',
        '.rrgggrrrrrrr.........',
        '...rgggbggb....rr.....',
        '...rgvggggg...rrdgg...',
        '....rggvd.....rdgvgg..',
        '....rggvd......dggvgg.',
        '.....rggvd......dggvg.',
        '.....rgggvd......dggvg',
        '......rgggvvd....dggvg',
        '.......rgggggvvvvgggvg',
        '........rrggggggggggg.',
        '..........rrggggggg...',
        '......j.....jj..jj....',
      ])
      // Le feu, et le chevalier tout petit
      motif(t, 13, 8, { o: '#ff8a2a', j: '#ffe27a', b: '#ffffff' }, ['.ooo......', 'bjjjoo....', '.jjoo.....'])
      t(0, 25, 24, 4, '#2a0c18'); t(3, 24, 8, 1, '#2a0c18')
      motif(t, 4, 18, { a: '#c8d4f0', b: '#ffffff', r: '#ff4d6d', n: '#5a6a98' }, ['..r....b', '..aa..b.', '..an.b..', 'r.aaab..', 'rraa....', 'r.a.a...', '..a.a...'])
      t(0, 29, 24, 7, '#2a0c18')
    },
  },
  {
    // Deux amoureux sous le même parapluie, l'automne, à Central Park
    titre: 'NEW YORK RAIN', mot: 'N Y C', encre: '#ffe2b0',
    dessiner(t) {
      ciel(t, '#3c4a80', '#5a6498', '#8a86b0', '#c4a8bc', '#e8c4b4')
      // Les tours, dans la brume ; la plus haute porte une flèche
      const tour = (x: number, y: number, l: number, c: string) => { t(x, y, l, 17 - y, c); for (let j = y + 1; j < 11; j += 2) for (let i = x + 1; i < x + l - 1; i += 2) if ((i + j) % 3) t(i, j, 1, 1, '#ffe09a') }
      tour(10, 7, 4, '#565c90'); tour(18, 6, 5, '#4c5286'); tour(0, 8, 3, '#565c90'); tour(14, 4, 4, '#444a7c')
      t(6, 0, 1, 3, '#343a68'); t(5, 2, 3, 2, '#343a68'); tour(4, 4, 5, '#343a68'); tour(3, 8, 7, '#343a68')
      t(0, 15, 24, 1, '#7a78a4'); t(0, 16, 24, 1, '#a090b0')
      // Les arbres roux de Central Park
      t(1, 20, 1, 9, '#6a3a30'); t(22, 20, 1, 9, '#6a3a30')
      for (const [x, y, r, c] of [[0, 18, 3, '#c8501f'], [1, 16, 2, '#f08a30'], [23, 18, 3, '#d8601f'], [22, 16, 2, '#ffa83a']] as const) rond(t, x, y, r, c)
      t(0, 27, 24, 9, '#3c3258'); t(5, 28, 14, 1, '#6a5a84')
      // Le parapluie rouge, elle et lui, les yeux dans les yeux
      motif(t, 5, 10, { r: '#ff3a50', k: '#b81f38', h: '#ff8a90', b: '#5a4a5a', p: '#ffd8b8', c: '#e8a83a', n: '#2a1c28', m: '#fff2dc', o: '#d8c0a0', v: '#2c4478', w: '#1e3058', j: '#3a3450', s: '#1c1828', e: '#e0465f' }, [
        '......b.......',
        '....rrrrrr....',
        '..rrhrrrrrkk..',
        '.rrhrrrrrrrkk.',
        'rrrrrrrrrrrrkk',
        'k..k..b..k...k',
        '..ccc.b.nnn...',
        '.cccp.b.pnnn..',
        '.ccpp.b.ppnn..',
        '.c.pp.b.pp....',
        '..eee.bvvvv...',
        '.mmmmpppvvvv..',
        '.mmom..wvvvv..',
        '.mmom..wvvvv..',
        '.mmmm...vvvv..',
        '.mmmm...j.jj..',
        '..j.j...j.jj..',
        '..s.s...s.ss..',
      ])
      // La pluie, et des feuilles qui tombent
      for (const [x, y] of [[2, 3], [11, 2], [20, 2], [22, 9], [1, 12], [13, 1], [3, 22], [20, 23], [17, 8], [4, 25], [20, 13]] as const) { t(x, y, 1, 1, '#ffffff'); t(x - 1, y + 1, 1, 1, '#c8d8ff') }
      points(t, '#ff8a2a', [3, 20], [20, 20], [21, 27], [3, 28], [12, 28])
    },
  },
  {
    titre: 'ROBOT VS KAIJU', mot: 'KAIJU', encre: '#8dff9a',
    dessiner(t) {
      ciel(t, '#1c1c4a', '#4a2a6a', '#a8406a', '#ff8a5a')
      motif(t, 0, 4, { r: '#e84a4a', b: '#f0f4ff', g: '#8a9ac0', j: '#ffe27a', c: '#4de8ff', n: '#3a4468' }, [
        '..j..j.....', '..jbbj.....', '..bccb.....', '...bb......', '.rrrrrr....', 'rrrjjrrggb.', 'gg.rr..gbbb', 'gg.bb......', 'bb.rr......', '..nggn.....', '..bb.bb....', '..gg.gg....', '..bb.bb....', '..bb.bb....', '..rr.rr....', '..rr.rr....', '.rrr.rrr...',
      ])
      motif(t, 11, 2, { v: '#3aa86a', d: '#1f6a4c', c: '#8dff9a', j: '#ffe27a', b: '#ffffff', r: '#ff4d6d' }, [
        '...vvvvv.....', '..vvvvvvv.c..', '.vvjvvvvvc...', 'vvvvvvvvvvc..', 'bvbvbvvvv....', 'rrrrvvvvvvc..', 'vvvvvvvvvc...', '...vvccvvvvc.', '.vvvcccvvvv..', 'v..vcccvvvvvc', '...vccccvvvv.', '...vccccvvvvv', '...vvccvvvvvv', '..dvvvvvvvvvv', '..dvvv.dvvvv.', '..dvv...dvvv.', '..dvv...dvvv.', '.dvvv..dvvvv.', '.bvbv..bvbvv.',
      ])
      // L'étincelle du coup, et la ville à leurs pieds
      points(t, '#ffffff', [11, 10], [11, 8], [11, 12], [10, 7], [12, 13])
      for (const [x, h] of [[0, 5], [3, 3], [6, 6], [10, 4], [14, 5], [18, 3], [21, 6]] as const) { t(x, 29 - h, 3, 9, '#18143a'); t(x + 1, 30 - h, 1, 1, '#ffd86a') }
      t(0, 28, 24, 8, '#18143a')
    },
  },
  {
    titre: 'CRIMSON RONIN', mot: 'RONIN', encre: '#ffffff',
    dessiner(t) {
      ciel(t, '#14162e', '#20244a', '#303a66')
      rond(t, 12, 10, 8, '#d82a44'); rond(t, 12, 10, 6, '#ff4458')
      // La samouraï, de face, le sabre tiré
      motif(t, 3, 5, { n: '#14101e', p: '#ffdcc0', r: '#c8283c', k: '#7a1428', b: '#f4f6ff', j: '#ffd86a', g: '#c0ccec', d: '#2c3050' }, [
        '........n.........', '.......nnn........', '......nnnnn.......', '......npppn.......', '......npppnnn....b', '.......ppp..nn..bb', '.....rrbpbrr...bb.', '....rrrrbrrrr.bb..', '....rrrrrrrrrbb...', '...rrkrrrrrkjj....', '...rr.rrrrrppj....', '..rrr.jjjjj.......', '..pp..kkkkk.......', '..g...ddddd.......', '.g...ddddddd......', 'g....ddddddd......', '.....dddkddd......', '....ddd..dddd.....', '....ddd...ddd.....', '....nn.....nn.....',
      ])
      for (const [x, y] of [[1, 2], [5, 16], [20, 14], [22, 4], [2, 9], [19, 22], [6, 25], [17, 1], [1, 20], [22, 27]] as const) t(x, y, 1, 3, '#8aa4dc')
      t(0, 26, 24, 10, '#0e1022'); t(3, 26, 17, 1, '#7a2038')
    },
  },
  {
    titre: 'SPACE CAT', mot: 'SPACE', encre: '#4de8ff',
    dessiner(t) {
      ciel(t, '#0a0a24', '#141440', '#2a1c60')
      points(t, '#ffffff', [2, 3], [7, 1], [20, 2], [22, 9], [1, 13], [4, 21], [21, 20], [15, 1], [18, 26])
      points(t, '#8f9aff', [5, 6], [12, 2], [23, 15], [2, 25])
      rond(t, 20, 6, 3, '#ff9a5a'); t(15, 6, 9, 1, '#ffe0a0'); t(18, 4, 2, 1, '#ffc88a')
      // Un chat roux dans un scaphandre
      motif(t, 4, 5, { b: '#f4f6ff', g: '#a8b4d8', v: '#5a7ad0', o: '#ff9a3a', c: '#ffd8a8', n: '#1c1430', r: '#ff4d6d', w: '#ffffff', j: '#ffe27a' }, [
        '.....bbbbb......', '...bbvvvvvbb....', '..bvovvvvovwb...', '..bvoovvvoovwb..', '.bvooooooooovb..', '.bvonoooonoovb..', '.bvoooccooovvb..', '.bvocccnccovvb..', '..bvoccccovvb...', '..gbvvvvvvvbg...', '...gbbbbbbbg....', '..bbbbbbbbbbb...', '.bbbbrjvbbbbbb..', 'bbgbbbbbbbbgbb..', 'bb.bbbbbbbb.bbb.', '...bbbbbbbb..bb.', '...gbbbbbbg.....', '...bbbggbbbooo..', '...bbb..bbb..oo.', '...ggg..ggg.oo..',
      ])
      rond(t, 12, 41, 14, '#c8cce8'); t(5, 30, 4, 1, '#8a90b8')
      t(0, 29, 24, 7, '#1c1444')
    },
  },
  {
    titre: 'MIDNIGHT CASE', mot: 'CASE', encre: '#ffcf6e',
    dessiner(t) {
      ciel(t, '#1a1e34', '#22283e', '#2e3448')
      // Un store, et la lumière d'un réverbère
      for (let i = 0; i < 6; i++) t(i, 2 + i * 4, 24, 1, '#3c4662')
      for (let i = 0; i < 24; i++) t(18 - (i >> 1), 4 + i, 4 + (i >> 1), 1, '#58583f')
      t(18, 2, 4, 2, '#ffe27a'); t(20, 0, 1, 2, '#0e1020')
      motif(t, 2, 5, { h: '#7a5a40', k: '#33241f', p: '#f0c8a0', o: '#b88868', m: '#b08a5c', d: '#6a4c34', b: '#f4f2ff', r: '#e0465f', n: '#141220', s: '#c8d0e8', f: '#ffb03a' }, [
        '.....hhhhhh.......', '....hhhhhhhh......', '....kkkkkkkk......', '..hhhhhhhhhhhh....', '....ooppppp.......', '....ondpnnp.......', '....oopppppp......', '....ooppnnbbf.....', '.....oppp.........', '...mmmbrbmmm......', '..mmmmdrdmmmm.....', '.mmmmmdrdmmmmm....', '.mmdmmmrmmmdmmm...', '.mmdmmmmmmmd.mmm..', '.mmdmmmmmmmd..pp..', '.mmdkkkkkkkd......', '.mmdmmmmmmmd......', '..ppmmmmmmmd......', '...dmmmdmmmd......', '...dmmmdmmmd......', '...dmmmdmmmd......',
      ])
      // Fumée
      points(t, '#c8d0e8', [15, 11], [16, 9], [15, 7], [16, 5])
      t(0, 27, 24, 9, '#10121e')
    },
  },
  {
    titre: 'SAKURA LOVE', mot: 'SAKURA', encre: '#e0466f',
    dessiner(t) {
      ciel(t, '#8fd0ff', '#b8e0ff', '#ffe0ec', '#ffc8dc')
      // Le cerisier
      t(19, 9, 3, 20, '#7a4a44'); t(15, 11, 5, 1, '#7a4a44'); t(12, 9, 3, 2, '#7a4a44')
      for (const [x, y, r, c] of [[20, 4, 6, '#ff9ac0'], [11, 4, 4, '#ff9ac0'], [4, 1, 4, '#ff9ac0'], [18, 3, 4, '#ffbcd8'], [10, 3, 3, '#ffd0e4'], [22, 7, 2, '#ffd0e4'], [3, 0, 3, '#ffbcd8']] as const) rond(t, x, y, r, c)
      // Ils se regardent, main dans la main
      motif(t, 2, 12, { n: '#33202c', c: '#8a4a2a', p: '#ffdcc0', v: '#3a5a9a', b: '#ffffff', r: '#e0466f', j: '#2c3458', o: '#ff9a9a' }, [
        '..nnn....ccc....', '.nnnnn..ccccc...', '.nnpp....ppcc...', '.nnpo....opccc..', '..npp....ppccc..', '...pp....pp.cc..', '..vvv....bbb.c..', '.vvvvv..bbbbb...', '.vvvvv..bbbbb...', '.v.vvvpppbbb....', '...vvv...rrr....', '...jjj..rrrrr...', '...jjj..rrrrr...', '...jjj...p.p....', '...j.j...p.p....', '...n.n...n.n....',
      ])
      points(t, '#ff8ab4', [3, 9], [9, 12], [16, 15], [1, 18], [10, 17], [17, 22], [2, 25], [15, 26], [22, 18])
      t(0, 28, 24, 8, '#fff0f6'); t(0, 28, 24, 1, '#8ac878')
    },
  },
  {
    titre: 'GHOST HOTEL', mot: 'GHOST', encre: '#b8f0ff',
    dessiner(t) {
      ciel(t, '#0e1c2c', '#14303c', '#1c464c')
      rond(t, 19, 5, 3, '#e8f4d8')
      // L'hôtel penché, une seule fenêtre allumée
      t(3, 7, 14, 22, '#0a1018'); t(5, 4, 10, 3, '#0a1018'); t(8, 1, 4, 3, '#0a1018'); t(9, 0, 1, 1, '#0a1018')
      for (const [x, y] of [[5, 9], [9, 9], [13, 9], [5, 14], [13, 14]] as const) t(x, y, 2, 3, x === 9 ? '#ffcf4a' : '#1f3440')
      // Le fantôme
      motif(t, 6, 11, { b: '#e8fcff', g: '#a0d4e4', n: '#101828', r: '#ff8ab0' }, [
        '....bbbbb.....', '..bbbbbbbbb...', '.bbbbbbbbbbg..', '.bbnnbbnnbbg..', '.bbnnbbnnbbg..', '.brbbbbbbrbgb.', 'bbbbbnnbbbbbbb', 'bbbbbnnbbbbbg.', '..bbbbbbbbbg..', '..bbbbbbbbbg..', '...bbbbbbbbg..', '...bbbbbbbbgg.', '....bbgbbgbbg.', '....b..bb..bg.', '.............g',
      ])
      points(t, '#4a8a8c', [1, 26], [2, 25], [21, 26], [20, 25], [22, 24])
      t(0, 28, 24, 8, '#0a1018')
    },
  },
  {
    titre: 'NEON RIDERS', mot: 'RIDERS', encre: '#ff5ce1',
    dessiner(t) {
      ciel(t, '#1a0a3a', '#3a1064', '#7a1a8a', '#ff4a9a')
      rond(t, 12, 12, 7, '#ffb03a'); rond(t, 12, 10, 5, '#ffe27a')
      for (const y of [12, 14, 16, 18]) t(4, y, 17, 1, '#a02a90')
      for (const [x, h] of [[0, 9], [3, 5], [18, 6], [21, 11]] as const) t(x, 19 - h, 3, h, '#1c0c3c')
      // La route file vers l'horizon
      t(0, 19, 24, 17, '#160c30')
      for (let i = 0; i < 10; i++) { t(10 - i, 19 + i, 1, 1, '#4de8ff'); t(13 + i, 19 + i, 1, 1, '#4de8ff') }
      motif(t, 4, 5, { r: '#ff3a5a', k: '#c01c48', n: '#0c0818', c: '#4de8ff', b: '#ffffff', g: '#8a90c0', j: '#fff0a0', v: '#e8ecff', s: '#9aa4d4', o: '#5a609a' }, [
        '......rrr.......', '.....rrbrr......', '....rrrrrrr.....', '....rccccbr.....', '....rccccck.....', '.....rrrrk......', '...vvvrrvvvs....', '..vvvvvvvvvvs...', '..vvsvrrrvsvs...', '..vv.vrrrvs.vs..', '.gvv.rrrrrk.vsg.', 'gg.nrrrrrrrkn.gg', '....rrjjjrrk....', '....rjjbjjrk....', '....rrjjjrrk....', '...vvrrrrrkvs...', '..vvs.onno.svs..', '...ss.onno.ss...', '......onno......', '......onno......', '.......nn.......',
      ])
      t(0, 29, 24, 7, '#160c30')
    },
  },
  {
    titre: 'ZOMBIE RAMEN', mot: 'ZOMBIE', encre: '#c8ff6a',
    dessiner(t) {
      ciel(t, '#3a1030', '#5a1838', '#8a2c3c')
      // Un zombie affamé devant son bol
      motif(t, 3, 1, { v: '#8ac86a', d: '#5a9a4c', n: '#201828', b: '#ffffff', r: '#e0465f', c: '#4a3a5a', m: '#6a5a80', j: '#ffe08a' }, [
        '.....nn.n.n......', '....nnnnnnnn.....', '...nnvvvvvvnn....', '...nvvvvvvvvn....', '...vbbbvvbbbv....', '...vbnbvvbnbv....', '...vbbbvvbbbv....', '..dvvvvddvvvvd...', '...vvnnnnnnvv....', '...vvnbnbbnvv....', '...dvrrjrjnvd....', '....dvvjvjvd.....', '...ccc.j.jccc....', '..cccc.j.jcccc...', '.ccmcc.j.jccmcc..', '.cc.cc.j.jcc.cc..', '.vv..........vv..',
      ])
      t(2, 18, 20, 2, '#ffe8c0'); t(4, 17, 16, 1, '#e8a050'); t(6, 17, 3, 1, '#ffffff'); t(7, 17, 1, 1, '#ff5c8a'); t(14, 17, 3, 1, '#ffb03a'); t(17, 14, 3, 4, '#2c4a3a')
      t(2, 20, 20, 3, '#e0465f'); t(3, 23, 18, 2, '#e0465f'); t(5, 25, 14, 2, '#b8304a'); t(8, 27, 8, 1, '#ffe8c0')
      for (let i = 3; i < 21; i += 4) t(i, 21, 2, 1, '#ffe8c0')
      t(0, 28, 24, 8, '#2a0c22')
    },
  },
  {
    titre: 'SHARK CITY', mot: 'SHARK', encre: '#ffffff',
    dessiner(t) {
      ciel(t, '#ff9a6a', '#ffb87a', '#ffd89a')
      for (const [x, h] of [[0, 8], [4, 12], [17, 13], [21, 7]] as const) { t(x, 16 - h, 4, h, '#a85a6a'); for (let y = 18 - h; y < 15; y += 2) t(x + 1, y, 1, 1, '#ffe8a0') }
      // La gueule sort de l'eau, droit vers nous
      motif(t, 4, 3, { g: '#6a84a8', d: '#46607f', b: '#f0f6ff', n: '#141828', r: '#c82a44', k: '#7a1430' }, [
        '.......g........', '......ggg.......', '.....ggggd......', '....ggggggd.....', '...ggggggggd....', '...gnggggngd....', '..gggggggggggd..', '..ggbbbbbbbggd..', '..gbrbrbrbrbgd..', '.ggrrrrrrrrrggd.', '.gbrrkkkkkrrbgd.', '.gbrkkkkkkkrbgd.', '.gbrkkkkkkkrbgd.', '.ggrrkkkkkrrggd.', '.ggbrbrbrbrbggd.', '..gbbbbbbbbbgd..',
      ])
      t(0, 18, 24, 18, '#2a6ab0')
      for (const [x, y, l] of [[0, 18, 5], [18, 18, 6], [3, 19, 5], [15, 19, 5], [7, 19, 3], [12, 18, 2]] as const) t(x, y, l, 1, '#ffffff')
      // Une nageuse sur sa bouée, qui n'a rien vu
      motif(t, 7, 21, { r: '#ff4d6d', b: '#ffffff', p: '#ffd8b8', n: '#5a3020', j: '#ffe27a' }, ['....nn....', '...npp....', '....pp.p..', '.brrjjrpb.', 'rbbrrrbbrr', '.rrbbbrrb.'])
      t(1, 24, 4, 1, '#6aa8e0'); t(19, 26, 4, 1, '#6aa8e0'); t(0, 29, 24, 7, '#1c4a8a')
    },
  },
  {
    titre: 'UFO SUMMER', mot: 'UFO', encre: '#8dff9a',
    dessiner(t) {
      ciel(t, '#14103c', '#2a1c5a', '#4a2c74')
      points(t, '#ffffff', [2, 2], [21, 3], [4, 12], [20, 14], [1, 18], [22, 20], [6, 1])
      // Le rayon, puis la soucoupe
      for (let i = 0; i < 18; i++) t(9 - (i >> 1), 10 + i, 6 + (i >> 1) * 2, 1, i % 4 ? '#8a9a5a' : '#a8b868')
      motif(t, 3, 2, { v: '#8fe8ff', b: '#ffffff', g: '#b8c0dc', d: '#6a7098', j: '#ffe27a', r: '#ff5ce1', a: '#5cff9d', n: '#101020' }, [
        '......vvvvvv......', '.....vvaaaabv.....', '.....vananavv.....', '....vvaaaavvvv....', '..gggggggggggggg..', 'ggrgggjgggrgggjggg', '.dddddddddddddddd.', '....ddjjjjjjdd....',
      ])
      // Une vache s'envole, un gamin la retient
      motif(t, 7, 13, { b: '#ffffff', n: '#201828', r: '#ff9ab0' }, ['.........n.', 'n.bbnnbbbbb', '.bbbnnbbnbr', '.bnbbbbb...', '.b.b..b.b..'])
      motif(t, 8, 20, { n: '#5a3020', p: '#ffd8b8', r: '#ff4d6d', j: '#3a5aa8' }, ['p...p', 'pnnnp', 'rnnnr', '.rrr.', '.rrr.', '.jjj.', '.j.j.', '.j.j.'])
      t(0, 27, 24, 9, '#1c3a34'); t(0, 27, 24, 1, '#3a6a4a')
    },
  },
  {
    titre: 'WITCH EXPRESS', mot: 'WITCH', encre: '#ffd86a',
    dessiner(t) {
      ciel(t, '#1c1444', '#3a2468', '#6a3a8a', '#a85a9a')
      rond(t, 14, 11, 9, '#ffeeb8'); rond(t, 16, 9, 2, '#ecd48c'); rond(t, 11, 16, 1, '#ecd48c')
      // Sur son balai, un chat noir en passager
      motif(t, 1, 4, { n: '#1a1230', v: '#6a3aa8', o: '#ff8a3a', p: '#ffdcc0', m: '#a8683a', j: '#ffcf4a', y: '#8dff9a', r: '#ff4d6d' }, [
        '..........n...........', '.........nn...........', '........nnnn..........', '........rrrr..........', '......nnnnnnnn........', '.......oopppo.........', '......ooopnpo.........', '.....ooo.ppp..........', '....o..vvvv...........', '......vvvvvv..........', '.n.n..vvvvppp.........', '.nnn.vvvvv..p.........', 'nyny.vvvvvv.p.........', '.nnn.vvvvvvv..........', 'jj.nnnvvvvv...........', 'jjjmmmmmmmmmmmmmmmm...', 'jjj.nn...nnn..........', 'jj........nn..........', '..........nn..........',
      ])
      for (const [x, h] of [[0, 3], [4, 5], [9, 2], [13, 4], [18, 6], [22, 3]] as const) { t(x, 29 - h, 4, 9, '#140e30'); t(x + 1, 30 - h, 1, 1, '#ffcf4a') }
      t(0, 28, 24, 8, '#140e30')
    },
  },
  {
    titre: 'DISCO GRANNY', mot: 'DISCO', encre: '#ffe27a',
    dessiner(t) {
      ciel(t, '#4a0a5a', '#7a1080', '#b81a8a')
      // Projecteurs et boule à facettes
      for (let i = 0; i < 27; i++) { t(2 + (i >> 1), 2 + i, 1 + (i >> 2), 1, '#d84aa8'); t(21 - (i >> 1) - (i >> 2), 2 + i, 1 + (i >> 2), 1, '#8a4ad8') }
      t(18, 0, 1, 2, '#ffffff'); rond(t, 18, 5, 3, '#a8b8e8'); points(t, '#ffffff', [17, 3], [19, 4], [16, 5], [18, 6], [20, 6], [17, 7]); points(t, '#ff8ae0', [18, 4], [17, 5], [19, 7])
      // Mamie, un bras en l'air
      motif(t, 3, 4, { g: '#e8e4f4', p: '#ffd4b0', n: '#ff5ce1', j: '#ffe27a', d: '#c89a2a', b: '#ffffff', r: '#ff3a6a' }, [
        '..p...............', '..p....ggg........', '..jj..ggggg.......', '..jj..ggggg.......', '...jj.gpppg.......', '...jjgnnpnng......', '....jj.pppp.......', '....jjjprrp.......', '.....jjjpp........', '......jjjjjj......', '......jdjjjjj.....', '......jjjdj.jj....', '......bbbbb..jj...', '......jjdjj.pp....', '.....jjjjjjj......', '.....jdjjjdj......', '....jjjj.jjjj.....', '....jjj...jjjj....', '...jjjj....jjjj...', '...jjj......jjjj..', '..bbb........bbb..', '..bbb........bbb..',
      ])
      t(0, 27, 24, 9, '#2a0a3a'); for (let i = 0; i < 24; i += 4) t(i, 27, 2, 1, ['#4de8ff', '#ff5ce1', '#ffe27a'][(i / 4) % 3]!)
    },
  },
]

/**
 * Les `n` films à l'affiche pour cette visite. Le programme avance de cinq films à chaque fois :
 * jamais deux fois les mêmes de suite, et tous finissent par passer.
 */
export function programme(visite: number, n: number): Film[] {
  const total = FILMS.length, debut = visite * 5
  return Array.from({ length: Math.min(n, 4) }, (_, i) => FILMS[(debut + i) % total]!)
}

/** Peint l'affiche au coin (x, y) du dessin en cours. */
export function dessinerAffiche(p: Pinceau, film: Film, x = 0, y = 0) {
  const t: Trait = (a, b, l, h, c) => {
    // Rien ne dépasse du papier
    const x1 = Math.max(0, a), y1 = Math.max(0, b), x2 = Math.min(AFFICHE.l, a + l), y2 = Math.min(AFFICHE.h, b + h)
    p.brille(x + x1, y + y1, x2 - x1, y2 - y1, c)
  }
  film.dessiner(t)
  const gauche = Math.round((AFFICHE.l - film.mot.length * 4 + 1) / 2)
  ;[...film.mot].forEach((c, i) => [...LETTRES[c]!].forEach((ligne, j) => { for (let k = 0; k < 3; k++) if (+ligne & (4 >> k)) t(gauche + i * 4 + k, 30 + j, 1, 1, film.encre) }))
}
