# Pixity

Ville pixel art cyberpunk japonaise, vivante, dans le navigateur. TypeScript, PixiJS 8, Vite, Vitest. En ligne : https://pixity.tibop.fr

Le `README.md` explique comment ajouter un truc, une météo ou un moment : le lire avant d'ajouter quoi que ce soit, et le tenir à jour.

Les idées en attente sont dans `BACKLOG.md` : y ajouter ce que l'utilisateur garde pour plus tard, en retirer ce qui est fait. Ne rien y piocher sans lui en parler.

## Avec l'utilisateur

- Répondre en français, en tutoyant, sans jargon inutile. Il teste souvent depuis son téléphone.
- « Ajoute X » veut dire : le faire, le tester, regarder le résultat, le mettre en ligne, puis donner le lien.
- Envoyer sur `main` sans redemander si types, tests et build passent. Depuis une session cloud, pousser sur une branche `claude/...` : le pipeline la teste, la fusionne dans `main` et la met en ligne tout seul. Pas besoin de pull request.
- Demander avant : si un test casse, si la demande est ambiguë, si une info personnelle serait exposée, ou si ça touche autre chose que Pixity.
- Le dépôt est public. Ni mail personnel, ni mot de passe, ni adresse de webhook, y compris dans l'auteur des commits : utiliser une adresse `noreply`.

## Commandes

- `npm ci` puis `npm run dev` : le site sur http://localhost:5173
- `npx tsc --noEmit`, `npm test`, `npm run build` : les trois doivent passer avant tout envoi

## Mise en ligne

Un push sur `main` ou sur `claude/...` lance `.github/workflows/deployer.yml` : tests, build, puis `dist/` est rangé dans la branche `ovh`, que l'hébergeur récupère. Compter environ une minute, puis vérifier que https://pixity.tibop.fr/version.txt donne le commit envoyé. Ne jamais modifier la branche `ovh` à la main. `public/.htaccess` redirige http vers https.

## Principes à respecter

- **Un fichier = un truc**, dans `src/trucs/`. Il est découvert tout seul : aucune liste à modifier.
- **Personne ne connaît personne.** Un truc propose des `offre` et cherche des services ; il ne cite jamais l'`id` d'un autre. Un besoin nouveau devient une capacité générale du moteur (`eclaire`, `enDuo`, `rencontre`, `espacement`...), pas un cas particulier.
- **Même graine, même ville.** Dans `src/moteur` et dans `creer`, tout hasard passe par `Alea`, jamais `Math.random()`. Ajouter un bâtiment ne change que les parcelles qu'il remporte, et parfois leurs voisines : deux identiques ne se touchent jamais.
- **La simulation ignore l'affichage** : `src/moteur` n'importe rien de `src/rendu`, sauf des types.
- Textes visibles **dans la ville** (enseignes, publicités) : anglais ou japonais seulement. Interface, code et commentaires : français.
- Une seule version pour ordinateur et téléphone. Le menu est une barre en haut sur petit écran (`PETIT_ECRAN` dans `commandes.ts`, même condition dans `style.css`).

## Repères

- `src/moteur/` : `types.ts` (ce qu'un truc peut déclarer), `generateur.ts` (placement), `monde.ts` (boucle), `comportement.ts` (actions, duos, discussions), `ambiance.ts` (heure, météo, cycles)
- `src/rendu/` : `scene.ts` (plans, cadrage, lumière), `pinceau.ts` (outils de dessin), `megalopole.ts` (horizon)
- `src/kit/` : ce qu'un truc importe
- `src/pages/` : la ville, le catalogue, le menu et les gestes
- Personnages uniques : **CnC Girl** est la couturière de Cats'n'Cast (`couturiere.ts`, `atelier.ts`), **AI guy** le bidouilleur de l'AI Shop (`bidouilleur.ts`, `grotte.ts`), **Nono** l'ado qui vit au-dessus du cinéma avec son dragon **Salamèche** (`nono.ts`, `salameche.ts`, `cinema.ts`)
- Dessin : `rect` est teinté par l'heure, `brille` et `halo` s'allument la nuit. Le sol est à y = 250, une galerie 90 pixels plus haut.

## Vérifier à l'œil

Toujours regarder une capture avant d'envoyer un changement visible, de jour et de nuit, et en 390 × 844 si l'interface change. Playwright convient (l'installer hors du projet), avec `--use-angle=swiftshader --enable-unsafe-swiftshader` sans carte graphique.

- Adresse : `?graine=42&fixe&sansmenu&moment=nuit&meteo=pluie&passants=5&galeries=aucune&vue=220&x=900`. `fixe` arrête le défilement.
- Un truc seul : `catalogue.html?truc=distributeur`
- En développement, `window.ville` donne `{ scene, monde }`. `monde.pas()` avance d'un soixantième de seconde : pratique pour atteindre une situation rare.
