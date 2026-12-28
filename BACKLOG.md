# Backlog

Des idées, pas des promesses. Rien ici n'est à faire sans en avoir reparlé. Quand une idée est en ligne, on la retire de la liste.

**CnC Girl** est la couturière de Cats'n'Cast (`couturiere.ts`), **AI guy** le bidouilleur de l'AI Shop (`bidouilleur.ts`).

## Ordre conseillé

1. Planches d'images communes, si le téléphone en a besoin : à faire avant de remplir la ville davantage.
2. Une vie pour chacun, et de vrais gens aux fenêtres : le même chantier.

Les styles de Lofity sont indépendants : à faire n'importe quand.

## Pixity

### CnC Girl et AI guy se donnent rendez-vous (petit)
- Ils sortent chacun de leur côté, et discutent s'ils se croisent. Ils pourraient aussi se retrouver au même bar.

### Une vie pour chacun (gros)
- La capacité `chezSoi` existe déjà : CnC Girl et AI guy s'en servent.
- Chaque passant reçoit un logement, un travail et des habitudes, tirés de la graine : travail, sortie, maison, et on recommence.
- Piste retenue pour en parler : des durées propres à chacun, pas des horaires. L'heure ne fait que pencher la balance (on dort plutôt la nuit). Ça marche aussi quand le visiteur bloque la ville sur « Nuit », et personne ne bouge en même temps.
- Les boutiques ont un vrai vendeur, qui arrive et repart.
- Allonger aussi la journée, de 4 à 10 minutes environ (`DUREE_JOUR`). L'utilisateur est d'accord sur le principe.
- Toucher un passant pourrait dire où il va, ou le suivre avec la caméra.
- Risque : des rues vides si trop de monde est chez soi. Garder une part minimale dehors.

### D'autres rez-de-chaussée sans boutique (petit chacun)
- Hall, laverie, jardin et temple existent : un tiers des rez-de-chaussée. À venir : garage, mur peint, en partageant ce même tiers.

### D'autres restaurants (petit par restaurant)
- Ramen, sushi, thaï et izakaya existent. À venir : tacos, pizza, café à bubble tea, avec `definirRestaurant` et en partageant le même poids.
- Des chariots de rue, qui nourrissent sans prendre un immeuble.
- Plus tard : chacun son plat préféré.

### De vrais gens aux fenêtres (petit, puis moyen)
- Petit : remplacer le bloc par une silhouette avec `dessinerPersonne`, et quelques scènes (lire, cuisiner, danser, regarder dehors, un chat au rebord).
- Moyen, avec « une vie pour chacun » : la fenêtre s'allume quand son habitant rentre, et c'est lui qu'on voit.

### Performances sur téléphone
Au démarrage, la ville met 5 à 10 secondes à apparaître (constaté par l'utilisateur le 2026-12-28). Un écran de chargement fait patienter. Sur un téléphone simulé (processeur bridé 4 fois), il faut 6,5 secondes, dont 2,7 pour faire vivre la ville 20 secondes avant qu'on la découvre (`genererVille`) et 3 pour dessiner d'un coup tous les immeubles et passants. À traiter avec la grosse optimisation.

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
