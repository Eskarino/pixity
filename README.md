# Pixity

Une ville vivante en pixel art, générée à partir d'une graine. Tout ce qui la peuple (bâtiments, habitants, véhicules, décors) est un **truc** : un fichier autonome dans `src/trucs/`.

## Lancer

```
npm install
npm run dev      # la ville ; catalogue : /catalogue.html
npm test         # vérifie la simulation et tous les trucs
npm run build    # version à publier, dans dist/
```

L'adresse de la page retient la graine, le moment et la météo : `?graine=1798&moment=nuit&meteo=pluie&galeries=beaucoup&passants=5`. Sans graine, la ville est tirée au hasard à chaque visite. Sans rien préciser d'autre, elle s'ouvre au crépuscule, avec le jour et la météo en cycle ; un lien qui fixe `moment` ou `meteo` le garde, sauf si on ajoute `cycle` ou `cycle-meteo`.

`passants` vaut 0.5, 1, 2 (normal), 3 ou 5 : il multiplie la `frequence` déclarée. Le réglage agit sur tout ce qui se déplace et porte l'étiquette `humain`, sauf ceux qui ont un chez-soi.

`style` choisit le dessin des passants : `elances` (normal), `detailles` ou `manga`. Il ne change que l'image : la ville vit exactement de la même façon.

## Naviguer

Glisse la ville à la souris ou au doigt ; la molette ou deux doigts zooment là où tu vises. Certains habitants réagissent quand on clique dessus ou qu'on les touche. Le menu se replie par son en-tête ; sur téléphone, c'est une barre en haut.

## L'écran de chargement

Il est écrit directement dans `index.html`, pour s'afficher avant le code, et disparaît à la première image de la ville. La page est figée pendant que la ville se construit : n'y animer que `transform` et `opacity`, sinon tout s'arrête.

## La musique

Elle vient de [Lofity](https://lofity.tibop.fr), chargée en direct : ce qu'on y ajoute s'entend ici sans rien changer. Elle est coupée à l'ouverture ; le haut-parleur, en haut à droite, la lance et l'arrête (absent avec `sansmenu`). Le menu permet de passer au morceau suivant. La graine de la ville choisit le premier morceau, les suivants s'enchaînent sans fin. Le titre affiché ouvre ce morceau dans Lofity. La pluie, la nuit et le brouillard changent le son : tout est dans `ecouterVille` (`src/pages/musique.ts`). Si Lofity est injoignable, la ville continue sans musique.

## Ajouter un truc

1. Copie `src/trucs/_modele.ts` dans le bon dossier, sans le `_` au début du nom.
2. Change l'`id`, puis le reste.
3. C'est tout : il est dans la ville et dans le catalogue.

S'il contient une erreur (zone inconnue, état qui n'existe pas...), il est écarté et un bandeau rouge explique pourquoi. Le reste de la ville continue de tourner.

Exemple complet, une borne à boissons où les passants viennent se servir parce qu'elle offre un `repas` (version simplifiée de `distributeur.ts`, qui en aligne jusqu'à trois) :

```ts
// src/trucs/decors/borne.ts
import { definirTruc } from '@/kit'

export default definirTruc({
  id: 'borne',
  nom: 'Borne à boissons',
  categorie: 'decor',
  apparition: { ou: ['trottoir'], frequence: 1 },
  creer: (alea) => ({ couleur: alea.choisir(['#e0465f', '#4a8af0']) }),
  taille: { l: 14, h: 26 },
  offre: [{ service: 'repas', x: 7, y: 27, pour: ['humain'] }],
  apparence: {
    dessiner(p, moi) {
      p.rect(0, 0, 14, 26, moi.couleur)
      p.brille(2, 3, 10, 12, '#c8f4ff')
      p.halo(7, 9, 20, '#8fd8ff', 0.4)
    },
  },
})
```

### Les champs

| Champ | Rôle |
|---|---|
| `id`, `nom`, `categorie` | `batiment`, `habitant`, `vehicule` ou `decor` |
| `etiquettes` | Mots libres (`humain`, `petit`, `volant`...) qui ouvrent l'accès aux offres réservées |
| `apparition` | Où, à quelle fréquence, combien au maximum |
| `creer(alea)` | Ce qui rend chaque exemplaire unique. Le résultat est passé partout sous le nom `moi`. À écrire avant les champs qui l'utilisent. N'utiliser que `alea`, jamais `Math.random()` |
| `taille` | Largeur et hauteur en pixels |
| `apparence` | Dessin par code ou planche PNG |
| `offre` | Ce qu'il propose aux autres |
| `chemins` | Surfaces où l'on peut marcher ou grimper (bâtiments, décors) |
| `eclaire` | La lumière qu'il jette sur les passants la nuit (voir `musicien.ts` ; `eclaireBoutique` pour une vitrine) |
| `accroches` | Bâtiment : points de la façade où tendre un câble ou une banderole (`accrochesImmeuble` les place entre les fenêtres) |
| `recherche` | Ses besoins, et le service qui répond à chacun |
| `deplacement` | `chemins` (avec la liste de ceux qu'il emprunte) ou `vol`. Absent : il ne bouge pas |
| `comportement` | États et transitions |
| `reactions` | Ce que la météo ou l'heure changent pour lui |
| `enDuo` | Chance d'arriver accompagné : les deux ont les mêmes envies et restent ensemble |
| `auToucher` | Sa réaction quand le visiteur le touche : `{ dit: ['lolz'] }` affiche une bulle, une phrase à chaque fois ; `etat` lui fait prendre un état de son comportement (voir `robot-en-chantier.ts`) ; `marque` est transmise au dessin tant que la bulle est là (voir `salameche.ts`) |
| `fete` | Tant qu'il est là, tout le monde le sait par `contexte.fete` (voir `feu-artifice.ts`) |
| `laisse` | Lien dessiné jusqu'à la main de celui qu'il suit (voir `chien.ts`) |
| `rencontre` | Avec qui il s'arrête discuter quand ils se croisent, et quelle part il en connaît. `toujours: true` pour des amis : à tous les coups, même pressés |
| `chezSoi` | La pièce `apparition.piece` est sa maison : il en sort, y revient toujours, et personne d'autre n'y entre (voir plus bas) |

### Où apparaître

`rue` (bâtiments), `trottoir`, `toit`, `balcon`, `escalier`, `aerien` (suspendu devant les façades), et trois profondeurs de ciel : `ciel` (au-dessus de la rue, seul endroit d'où l'on peut se garer), `ciel-moyen`, `ciel-lointain` (entre les immeubles du fond). `voie` est le rail aérien du quartier du fond (voir `metro.ts`). `horizon` est si loin qu'il ne défile pas : on le voit de partout (voir `feu-artifice.ts`).

`creer(alea, place)` reçoit `place.zone` : un même truc peut ainsi être grand de près et petit au loin (voir `voiture-volante.ts`). La vitesse peut aussi en dépendre : `vitesse: (moi) => [10, 20]`.

`galerie` et `liaison` sont réservés aux passerelles et à ce qui y monte (voir `galerie.ts` et `tube-ascenseur.ts`).

`largeur: [17, 54]` réserve à un décor une place de cette largeur, tirée au sort et transmise dans `place.largeur`, sans gêner portes, sièges ni pieds d'escalier (voir `distributeur.ts`).

`toit-libre` installe un décor sur le toit d'un immeuble (voir `bar-rooftop.ts`). Le bâtiment choisi reçoit `place.toitLibre` : il garde un toit plat, vide, desservi par un ascenseur, et déclare sa surface dans `toitLibre`. Avec `planImmeuble` et `toitLibreImmeuble`, c'est automatique. Le décor reçoit la largeur disponible dans `place.largeur`.

`min: 1` garantit au moins un exemplaire par ville, `max` en limite le nombre. Avec `frequence: 0, min: 1, max: 1`, un bâtiment est unique et toujours là, au-dessus des galeries s'il y en a (voir `atelier.ts`).

`interieur` est le sol d'une pièce, derrière une vitrine. Le bâtiment le déclare dans ses `chemins`, et nomme la pièce d'un mot libre : `piece: 'couture'`. Un chemin qui a une `piece` n'est ouvert qu'à ceux qui demandent la même dans `apparition.piece`. Qui n'emprunte que `interieur` n'en sort jamais (voir `chat-de-boutique.ts`).

Pour qu'un habitant puisse sortir de sa pièce, trois choses :
- le bâtiment la relie à la rue avec `accesPiece(plan, etage, 'couture')`, que l'immeuble ait un escalier, un ascenseur ou seulement un hall. Un `couloir` est un passage derrière un mur : on y disparaît le temps de le traverser ;
- l'habitant déclare `chezSoi: { absence: [70, 140], retour: 'rentrer' }` : passé ce temps, il finit ce qu'il faisait et prend l'état `retour`, d'action `rentrer` ;
- `etatsDehors`, `ENVIES_DEHORS`, `CHEMINS_DEHORS` et `REACTIONS_DEHORS` (`src/kit/sortie.ts`) lui donnent la vie d'un passant une fois dehors (voir `couturiere.ts` et `bidouilleur.ts`).

`installe: 'chantier'` pose un décor là où un bâtiment offre ce service (voir `robot-en-chantier.ts`). Si l'offre nomme une `piece`, le décor porte la marque `occupe` tant que son habitant est chez lui (voir `ecriteau.ts`).

`avec: 'humain'` attache chaque exemplaire à quelqu'un qui porte cette étiquette : il le suit partout, l'attend dehors, et part avec lui (voir `chien.ts`). Pour suivre quelqu'un qui a un chez-soi, il doit déclarer la même `piece` ; `auRepos` nomme alors, dans sa `recherche`, l'endroit où il s'installe quand l'autre est occupé à la maison (voir `salameche.ts`).

`profondeur` place un décor entre la façade (0) et la chaussée (40). À partir de 25, il est au bord de la chaussée et ne gêne plus les boutiques. `ecart: 500` éloigne les exemplaires les uns des autres (voir `musicien.ts`).

`espacement: 125` pose un exemplaire tous les 125 pixels du trottoir, au lieu de places au hasard.

`tendu: [55, 190]`, avec `aerien`, tend le truc entre les `accroches` de deux bâtiments distants de 55 à 190 pixels. `creer` reçoit la distance (`place.largeur`), le `denivele` et le `degagement` sous le câble ; `tendreCable`, `yCable` et `crochet` s'occupent du reste (voir `cables-lanternes.ts`).

`degage: true` garde l'avant d'un bâtiment libre : aucun décor ne se pose devant, sauf au bord de la chaussée (voir `jardin.ts`).

`frequence` est un poids face aux autres bâtiments ; pour tout le reste, c'est le nombre moyen par écran. Pour un visiteur rare, `toutesLes: [70, 160]` le fait passer toutes les 70 à 160 secondes (voir `dirigeable.ts`). `quand: (c) => c.moment === 'nuit'` le fait attendre le bon moment.

### Offres et recherches

Personne ne connaît personne. Le ramen offre un `repas`, le passant recherche un `repas` : le moteur trouve une place libre et accessible, la réserve, l'y conduit et la libère ensuite.

```ts
offre: [{ service: 'repas', x: 20, y: 120, pour: ['humain'], pose: 'assis' }]
recherche: { faim: 'repas', sieste: { service: 'perchoir', etiquettes: ['hauteur'], rayon: 900 } }
```

Les noms de services sont libres. Déjà utilisés : `repas`, `achats`, `verre`, `jeu`, `logement`, `point-de-vue`, `abri`, `perchoir`, `gamelle`, `lecture`, `ordinateur`, `lit`, `panier`, `compagnie`, `stationnement`, `spectacle`, `lessive`, `banc`, `recueillement`, `couture`, `essayage`, `decoupe`, `code`, `sieste`, `soudure`, `fenetre`, `chantier`, `ecriteau`, `affiche`, `film`.

Options d'une offre : `places`, `etiquettes`, `pour` (réservé à), `pose` (conseillée, ou des poids : `{ debout: 3, fumer: 2 }`), `cache` (on disparaît à l'intérieur), `vers` (côté où l'on se tourne), `quand` (offre valable sous condition), `attrait` (au-dessus de 1, on vient de plus loin), `geste` (ce que deux voisins font parfois ensemble, comme `TRINQUER`).

### Comportement

| Action | Effet |
|---|---|
| `attendre` | Reste sur place |
| `marcher` | Flâne sur les chemins `sur` (le trottoir par défaut) |
| `voler` | Croise dans le ciel |
| `rouler` | File tout droit, à hauteur constante |
| `rentrer` | Retourne dans sa pièce, d'aussi loin qu'il soit |
| `utiliser` | Cherche de quoi satisfaire `besoin`, y va, en profite pendant `duree` |

`puis` donne l'état suivant, ou des poids : `{ flaner: 3, dormir: 1 }`. `'partir'` fait quitter la ville. `sinon` sert quand rien n'a été trouvé.

### Réactions

```ts
reactions: [
  { quand: (c) => c.pluie > 0.2, probabilite: 0.6, marque: 'parapluie' },
  { quand: (c) => c.pluie > 0.2, saufSi: 'parapluie', vitesse: 2.1 },
]
```

Le contexte `c` contient `moment`, `meteo`, `heure` (0 à 24), puis `nuit`, `pluie`, `brume`, `vent`, `orage`, `mouille` et `fete` (de 0 à 1). Une `marque` est transmise au dessin (`marques.has('parapluie')`), `vitesse` multiplie l'allure, `dehors: true` la réserve à celui qui est sorti de chez lui, `etat` interrompt l'activité en cours, sauf pour ceux qui sont occupés si `saufOccupe` vaut `true`.

### Dessiner

Par code, avec les couleurs **du plein jour** : la lumière du moment s'applique toute seule.

| Outil | Usage |
|---|---|
| `p.rect(x, y, l, h, couleur)` | Pixels normaux. Aussi `ligne`, `ellipse`, `texte` |
| `p.brille(...)` | Pixels qui brillent la nuit |
| `p.lueur(...)` | Visible seulement la nuit |
| `p.halo(x, y, rayon, couleur, force)` | Lueur douce |
| `p.ombre(x, y, l, h, force)` | Assombrit ce qui est déjà peint |
| `p.piece({ x, y, l, h, images, ips, vie }, (q, i) => ...)` | Élément animé. `vie` : `neon`, `casse`, `fenetre` |
| `p.devant(() => ...)` | Passe devant les personnages (rambardes) |
| `p.vapeur(x, y)` | Source de vapeur |
| `p.gerbe(x, y, rayon, couleurs, periode)` | Fusée de feu d'artifice, qui recommence sans fin |

Pour proposer plusieurs dessins au choix, déclarer `apparence.styles: [{ id, nom }]` : le menu affiche les boutons, et `dessiner` reçoit le style choisi dans `vue.style`. Seul le style affiché occupe la mémoire.

Pour un humain, `tirerPersonne` et `dessinerPersonne` (`src/kit/personne.ts`) fournissent corps, tenues, coiffures, accessoires et toutes les poses (`POSES_PERSONNE`), dans les trois styles (voir `passant.ts`). Une pose peut être réservée à certains : `si: (moi) => moi.fumeur`.

Pour un personnage unique, on complète `tirerPersonne` à la main : `boucles`, `metre`, `ouvrage`, la coiffure `soleil`, et les gestes de `POSES_ARTISAN` ou `POSES_BIDOUILLEUR` (voir `couturiere.ts` et `bidouilleur.ts`). Si ses deux profils diffèrent, `apparence.asymetrique: true` transmet dans `vue.sens` le côté où il se tourne.

Avec un PNG posé à côté du fichier : une ligne par pose, une colonne par image, cases de la taille du truc.

```ts
apparence: { png: 'robot.png', pngLumineux: 'robot-nuit.png', poses: { debout: {}, marcher: { images: 4, ips: 6 } } }
```

Poses que le moteur demande : `debout`, `marcher`, `courir`, `grimper`, `sauter`, `voler`. Une pose non déclarée est remplacée par la plus proche.

### Un nouveau bâtiment

`src/kit/immeuble.ts` fournit étages, balcons, avancées, escalier extérieur et toits (`terrasse`, `tuiles`, `gradin`, `piste`), avec leurs chemins et leurs offres. Il reste à dessiner le rez-de-chaussée dans `moi.boutique` : les fichiers de `src/trucs/batiments/` servent d'exemples.

Deux bâtiments identiques ne se touchent jamais, ni côte à côte, ni l'un sur l'autre : le générateur s'en charge (`attribuer`, dans `src/moteur/generateur.ts`). Celui qui se retrouve à côté de son double cède la place au suivant sur la liste.

Un tiers environ des rez-de-chaussée ne sont pas des commerces : hall, laverie, jardin, temple. Un test le vérifie, et un autre que ceux qui ont faim ou soif trouvent encore de la place : après avoir ajouté un bâtiment, ajuster les `frequence` s'il le faut.

### Un lieu sans immeuble

`planEnclos` (`src/kit/enclos.ts`) sert aux jardins, aux temples et à tout ce qui vit à l'air libre. Il prend la parcelle entière, avec le ciel au-dessus. Sous une galerie, il devient une alcôve à côté de l'escalier. Il reste à dessiner dans `moi.lieu`, en tenant compte de sa hauteur `h`. `feuillage`, `banc` et `lanternePierre` aident à le remplir (voir `jardin.ts` et `temple.ts`).

### Les films du cinéma

Le cinéma (`cinema.ts`) est unique et toujours là. Ses affiches sont dans `FILMS` (`src/kit/films.ts`) : pour ajouter un film, y écrire son titre (14 lettres au plus), le mot de l'affiche (6 lettres au plus, sans chiffres) et son dessin de 24 × 36 pixels. Films inventés seulement.

Le programme change à chaque ouverture de la page, même pour une ville déjà vue : c'est la seule exception à « même graine, même ville ». Il vient de `vue.visite`, un numéro que `dessiner` reçoit et que la simulation ignore (`src/pages/visite.ts`). `?visite=0` dans l'adresse l'impose, dans la ville comme dans le catalogue.

### Un nouveau restaurant

`definirRestaurant` (`src/kit/restaurant.ts`) apporte l'immeuble, le comptoir, les tabourets et les offres de `repas`. Il reste les couleurs, l'enseigne et deux dessins : `salle` (derrière le comptoir) et `facade` (devant). `cuisinier`, `noren` et `lanterne` aident à les remplir. Le plus court exemple est `sushi.ts` ; `izakaya.ts` montre un `geste` partagé entre voisins.

Tous les restaurants se partagent une `frequence` totale de 1 : en ajouter un, c'est baisser celle des autres. La ville a alors plus de choix, pas plus de restaurants. Un test le vérifie.

## Ajouter une météo ou un moment

Même principe : un fichier dans `src/meteos/` ou `src/moments/`, et le bouton apparaît.

Le bouton « Cycle » de la météo tire un temps au sort toutes les 40 à 80 secondes (`DUREE_TEMPS` dans `src/moteur/ambiance.ts`). La `chance` de chaque météo est son poids face aux autres : le total n'a pas besoin de faire 1.

Chaque moment déclare son `heure`. Il cède la place au suivant pendant les trois heures qui le précèdent. Le soleil et la lune suivent l'horloge. Une journée complète dure 240 secondes en cycle automatique (`DUREE_JOUR` dans `src/moteur/ambiance.ts`).

## La boucle

La ville boucle sur elle-même au bout d'environ 26 immeubles : `LONGUEUR` (`src/moteur/generateur.ts`). Tout y vit en permanence, même hors de l'écran : l'allonger coûte du calcul. Le `max` d'une apparition vaut pour la ville entière.

## Les galeries

Par endroits, une passerelle court devant les façades au niveau du 2e étage, avec ses propres boutiques, et parfois une seconde au-dessus. Le réglage « Galeries » en choisit la quantité. Le relief est tiré au sort par `relief` (`src/moteur/generateur.ts`), mais ne monte ou ne descend que d'un niveau à la fois : rue, 1er, 2e, 1er, rue...

Une passerelle est faite de tronçons, un par parcelle. `place.jonctions` dit de quel côté elle continue, et `place.serie` est commun à tous ses tronçons. Rien de posé ne doit dépasser `LARGEUR_MAX` (280 pixels) : la ville boucle, et un truc plus large disparaîtrait avant d'être sorti de l'écran. Une `liaison` reçoit dans `place.hauteur` un ou deux niveaux de `GALERIE` pixels à desservir. On y monte par les escaliers extérieurs, les tubes ascenseurs, ou les gouttières pour les chats.

Un bâtiment peut servir de socle à une galerie, ou être posé dessus, s'il déclare `apparition.superposable: true`. Avec `planImmeuble(alea, place)`, c'est automatique. Sinon, il doit respecter `place.socle` (s'arrêter net à 90 pixels, sans toit, avec un chemin vers le haut) et `place.etagesMax`.

## Organisation

```
src/trucs/     la bibliothèque
src/kit/       ce qu'un truc peut importer (définitions, couleurs, enseignes, immeuble, personne)
src/moteur/    la simulation, sans affichage : générateur, chemins, comportements, ambiance
src/rendu/     l'affichage PixiJS : plans, mégalopole de l'horizon, lumière, météo, pinceau, debug
src/pages/     la ville et le catalogue
```

Une capacité vraiment nouvelle (nager, danser à deux) s'ajoute une seule fois dans `ACTIONS` (`src/moteur/comportement.ts`). Tous les trucs peuvent ensuite l'utiliser.

## Archives

Ce qui a été retiré de la ville, mais gardé au cas où, sous une étiquette git :

- `archive/rave` : rave party sur un toit (DJ, lasers, passants qui dansent). Pour la remettre : `git cherry-pick archive/rave`.
- `archive/lampadaires` : lampadaires au bord du trottoir. Pour les remettre : `git cherry-pick archive/lampadaires`.
