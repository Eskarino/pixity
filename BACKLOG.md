# Backlog

Des idées, pas des promesses. Rien ici n'est à faire sans en avoir reparlé. Quand une idée est en ligne, on la retire de la liste.

**CnC Girl** est la couturière de Cats'n'Cast (`couturiere.ts`), **AI guy** le bidouilleur de l'AI Shop (`bidouilleur.ts`).

## Ordre conseillé

1. Étages plus hauts : tout ce qui se dessine dans une pièce en dépend, autant ne pas le dessiner deux fois.
2. CnC Girl et AI guy sortent : premier essai, à deux, d'une vie avec un chez-soi.
3. Planches d'images communes, si le téléphone en a besoin : à faire avant de remplir la ville davantage.
4. Une vie pour chacun, et de vrais gens aux fenêtres : le même chantier.

Les styles de Lofity sont indépendants : à faire n'importe quand.

## Pixity

### Étages plus hauts (moyen)
- Un étage fait 32 pixels, un passant 22 sans les cheveux, une fenêtre 16. Essayer 40.
- À revoir : `ETAGE` et `GALERIE` (qui vaut un rez-de-chaussée plus un étage), les fenêtres, les escaliers, les ascenseurs, et les pièces de `atelier.ts` et `grotte.ts`.
- La ville grandit de 8 pixels par étage. Avec deux galeries, elle sort déjà du cadre normal : peut-être limiter à trois étages.

### CnC Girl et AI guy sortent (moyen)
- Relier leur pièce à la rue : une porte et l'escalier de l'immeuble. Aujourd'hui, `interieur` n'est relié à rien, exprès.
- Capacité générale à créer : un chez-soi. On en sort par envie, on y revient toujours, et personne d'autre n'y entre.
- Ils cherchent alors `repas` et `verre` comme les passants. Un mot sur la vitrine quand ils sont absents (« BACK SOON »).
- Pourraient se croiser et discuter, ou se retrouver au même bar.

### Une vie pour chacun (gros)
- Chaque passant reçoit un logement, un travail et des horaires, tirés de la graine. Matin : il part. Soir : bar, courses ou maison.
- Les boutiques ont un vrai vendeur, qui arrive et repart.
- Une journée dure 240 secondes : il faudra peut-être l'allonger pour qu'on ait le temps de suivre quelqu'un.
- Toucher un passant pourrait dire où il va, ou le suivre avec la caméra.
- Risque : tout le monde dehors ou dedans en même temps. Décaler les horaires.

### De vrais gens aux fenêtres (petit, puis moyen)
- Petit : remplacer le bloc par une silhouette avec `dessinerPersonne`, et quelques scènes (lire, cuisiner, danser, regarder dehors, un chat au rebord).
- Moyen, avec « une vie pour chacun » : la fenêtre s'allume quand son habitant rentre, et c'est lui qu'on voit.

### Performances sur téléphone
Mesures du 2026-12-28, graine 42, de nuit, écran de téléphone simulé sur ordinateur, processeur bridé 6 fois (budget : 16,7 ms par image). Le travail de la carte graphique n'est pas compté.

| Passants | Simulation | Affichage | Affichage, 5 % les plus lents |
|---|---|---|---|
| Normal | 1,1 ms | 4,0 ms | 8,3 ms |
| Foule | 2,6 ms | 5,8 ms | 11,7 ms |

La scène contient environ 1 740 images séparées et 5 300 éléments, pour la ville entière. Du moins cher au plus radical :
1. Mesurer sur un vrai téléphone : un affichage du temps par image dans le menu Debug.
2. Réglage automatique : si ça rame, passer à 30 images par seconde, puis réduire pluie, halos et foule.
3. Ne garder dans la scène que les immeubles proches de l'écran.
4. Planches d'images communes : quelques grandes images au lieu de 1 740 petites.
5. Simuler en détail près de l'écran, et grossièrement au loin. Indispensable avant d'agrandir la ville.
6. Simulation dans un fil séparé (Web Worker) : gain limité, la simulation est la petite part.

### Toucher la ville
- Chats, chiens et passants répondent quand on les touche.
- Toucher déclenche une action : musicien, distributeur, fenêtres.
- Des surprises cachées.

### En vrac
- Des motos tout en bas de l'écran.
- Des cercles de danse : deux ou trois couples, et des passants autour.

## Lofity

### D'autres styles musicaux (moyen)
- Le moteur convient, mais des réglages lofi sont écrits en dur dans `composer.ts` : tempo de 68 à 86, balancement, formes des morceaux, titres.
- Sortir tout ça dans un fichier par style, `src/styles/`, qui choisit aussi ses instruments, ses suites d'accords et ses textures. Garder à l'identique les morceaux lofi actuels.
- Candidats : synthwave, ambient, bossa ou jazz de bar, house douce, city pop.
- Dans Pixity ensuite : un choix dans le menu, ou un style selon l'heure ou le quartier.
