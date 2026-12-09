---
id: EVO-030
titre: Bande d'onglets sans commandes
statut: fait 2026-12-09
version: 1.0
qualificatif: final
derniere_exigence: EVO-030-027
depend_de: [EVO-027, EVO-028]
---

# EVO-030 — Bande d'onglets sans commandes

## Contexte

*Section non normative : elle explique, les exigences font foi.*

Aujourd'hui, la bande d'onglets mélange onglets et commandes : onglets ouverts, bouton « + », boutons grisés des questionnaires fermés, liens « Bibliothèque », « État du système », « Commentaires ». Avec beaucoup de questionnaires, elle déborde (EXISTANT « Onglets (`Tabs`) et navigation entre onglets »). La barre de projet porte des boutons isolés : Nouveau projet, Ouvrir / importer…, Exporter, Exporter les fichiers unitaires (EXISTANT « Barre de projet (`TopBar`) »).

Demain, la bande ne contient que des onglets ouverts et défile quand elle déborde. Tout ce qui ouvre ou crée passe dans trois menus de la barre de projet : « Fichier », « Questionnaire », « Outils ». Les vues Bibliothèque, État du système, Paramètres, Commentaires et les fragments restent des onglets une fois ouverts.

### Glossaire

| Terme | Définition |
| --- | --- |
| Bande d'onglets | Rangée sous la barre de projet qui porte les onglets ouverts. |
| Barre de projet | Barre du haut : nom du projet, indicateur d'export, menus, langues, palette. |
| Menu « Fichier » | Menu de la barre de projet : créer, importer, exporter. |
| Menu « Questionnaire » | Menu de la barre de projet : un item par questionnaire du projet. |
| Menu « Outils » | Menu de la barre de projet : ouverture des vues Bibliothèque, État du système, Paramètres, Commentaires. |
| Vue outil | Bibliothèque, État du système, Paramètres ou Commentaires. |
| Items de « Fichier » | Correspondance avec le catalogue : Nouveau → Nouveau questionnaire ; Nouveau projet → Nouveau projet ; Importer → Ouvrir / importer… ; Exporter le bundle → Exporter ; Exporter les fichiers unitaires → Exporter les fichiers unitaires. |

### Disposition cible de la barre de projet

```
[Q] [Nom du projet] [indicateur d'export]  Fichier ▾  Questionnaire ▾  …  Outils ▾  [langue contenu] [langue interface] [Palette Ctrl+K]
```

Hors périmètre : sous-onglets « Logigramme » / « Prévisualisation », contenu des vues outils, format JSON, nouveaux raccourcis.

## Exigences

### Bande d'onglets

| ID | Exigence |
| --- | --- |
| EVO-030-001 | La bande d'onglets ne contient que des onglets ouverts : questionnaires, fragments et vues outils. |
| EVO-030-002 | La bande d'onglets ne contient ni bouton « + », ni bouton de réouverture d'un questionnaire fermé, ni lien « Bibliothèque », « État du système » ou « Commentaires ». |
| EVO-030-003 | Quand les onglets ouverts dépassent la largeur de la bande, l'éditeur la fait défiler horizontalement à la molette, sans déborder de la fenêtre. |
| EVO-030-004 | Quand les onglets dépassent la largeur de la bande, l'éditeur affiche une flèche au bord où des onglets sont cachés ; un clic sur la flèche fait défiler la bande de ce côté. |
| EVO-030-005 | Quand un onglet devient actif (clic, menu, commande, raccourci), l'éditeur fait défiler la bande pour qu'il soit entièrement visible. |
| EVO-030-006 | Quand tous les onglets tiennent dans la bande, l'éditeur n'affiche aucune flèche de défilement. |

### Menu « Fichier »

| ID | Exigence |
| --- | --- |
| EVO-030-007 | La barre de projet porte un menu « Fichier » dont les items sont, dans cet ordre : « Nouveau », « Nouveau projet », « Importer », « Exporter le bundle », « Exporter les fichiers unitaires ». |
| EVO-030-008 | Quand l'utilisateur choisit « Nouveau », l'éditeur exécute la commande « Nouveau questionnaire ». |
| EVO-030-009 | Quand l'utilisateur choisit « Nouveau projet », « Importer », « Exporter le bundle » ou « Exporter les fichiers unitaires », l'éditeur exécute la commande correspondante (Nouveau projet, Ouvrir / importer…, Exporter, Exporter les fichiers unitaires). |
| EVO-030-010 | La barre de projet ne porte plus de bouton isolé Nouveau projet, Ouvrir / importer…, Exporter ou Exporter les fichiers unitaires. |
| EVO-030-027 | La barre de projet présente, après l'indicateur d'export, le menu « Fichier » puis le menu « Questionnaire ». |

### Menu « Questionnaire »

| ID | Exigence |
| --- | --- |
| EVO-030-011 | La barre de projet porte un menu « Questionnaire » qui contient un item par questionnaire du projet, ouvert ou fermé, dans l'ordre du projet. |
| EVO-030-012 | Un item du menu « Questionnaire » affiche seulement le titre du questionnaire (dans la langue du contenu, sinon la langue par défaut, sinon sa clé), sans marqueur ni étiquette. |
| EVO-030-013 | Quand l'utilisateur choisit l'item d'un questionnaire fermé, l'éditeur rouvre son onglet et l'active. |
| EVO-030-014 | Quand l'utilisateur choisit l'item d'un questionnaire déjà ouvert, l'éditeur active son onglet sans en ouvrir un second. |
| EVO-030-015 | Quand l'utilisateur fait un clic droit sur un item du menu « Questionnaire », l'éditeur propose « Dupliquer » et « Supprimer », comme le clic droit sur un onglet de questionnaire. |
| EVO-030-016 | Quand un questionnaire est créé, dupliqué, supprimé ou renommé, le menu « Questionnaire » reflète le changement à sa prochaine ouverture. |

### Menu « Outils »

| ID | Exigence |
| --- | --- |
| EVO-030-017 | La barre de projet porte, à droite avant les sélecteurs de langue, un menu « Outils » dont les items sont, dans cet ordre : « Bibliothèque », « État du système », « Commentaires », « Paramètres ». |
| EVO-030-018 | Quand l'utilisateur choisit un item du menu « Outils », l'éditeur ouvre l'onglet de cette vue dans la bande, ou l'active s'il est déjà ouvert. |
| EVO-030-019 | Quand des éléments de bibliothèque sont inutilisés, l'item « Bibliothèque » du menu « Outils » porte la pastille de leur nombre. |
| EVO-030-020 | La barre de projet ne porte plus l'engrenage Paramètres ; l'onglet Paramètres s'ouvre par l'item « Paramètres » du menu « Outils ». Le bouton « Palette de commandes » reste inchangé. |
| EVO-030-026 | Quand des éléments de bibliothèque sont inutilisés et que l'onglet Bibliothèque n'est pas ouvert, le bouton du menu « Outils » porte la pastille de leur nombre. |

### Accessibilité et langues

| ID | Exigence |
| --- | --- |
| EVO-030-021 | Les menus « Fichier », « Questionnaire » et « Outils » s'ouvrent et se parcourent au clavier (Entrée ou Espace pour ouvrir, flèches pour parcourir, Échap pour fermer). |
| EVO-030-022 | Les libellés des menus et de leurs items fixes suivent la langue de l'interface (français, anglais). |

### Non-régression

| ID | Exigence |
| --- | --- |
| EVO-030-023 | Les commandes du catalogue, la palette et les raccourcis existants restent inchangés. |
| EVO-030-024 | Les onglets gardent leur comportement : fermeture par la croix, clic droit (Dupliquer, Supprimer), marqueur « Validé », icône des fragments, pastille sur l'onglet Bibliothèque. |
| EVO-030-025 | « Onglet suivant » et « Onglet précédent » parcourent circulairement les onglets de la bande, et eux seuls. |

## Impacts attendus

- Format JSON : aucun.
- Règles existantes touchées : EVO-015 (marqueur « Validé » sur le bouton de réouverture, qui disparaît), EVO-027 (clic droit Supprimer sur un questionnaire fermé, repris par EVO-030-015), EVO-028 (pastille sur le lien « Bibliothèque », reprise par EVO-030-019 et 026). Barre de projet : l'engrenage Paramètres disparaît (EVO-030-020).
- Spec : § de la coque (barre de projet, bande d'onglets) mis à jour.
- Guide : entrées qui citent les boutons de la barre de projet, l'engrenage, le « + », les boutons grisés des questionnaires fermés et les liens de la bande ; chemins de clic remplacés par « Fichier > … », « Questionnaire > … », « Outils > … ».
- Tests de fumée qui cliquent les boutons ou liens retirés : à adapter aux menus.

## Analyse demandée avant de coder

- EVO-030-015 : faisabilité du clic droit sur un item de menu ; à défaut, proposer une autre voie pour dupliquer ou supprimer un questionnaire fermé sans le rouvrir (EVO-027 le permet aujourd'hui).
- EVO-030-026 : pastille sur le bouton du menu « Outils », à vérifier visuellement à côté des sélecteurs de langue.
- EVO-030-021 : réutiliser le composant de menu déjà dans la pile (le clic droit des onglets) plutôt qu'en ajouter un.

## Exigences abrogées

| ID | Remplacée par | Version |
| --- | --- | --- |

## Historique

| Version | Date | Ajoutées | Abrogées | Motif |
| --- | --- | --- | --- | --- |
| 1.0 | 2026-12-09 | EVO-030-001 à 027 | — | Création, d'après la fiche littérale validée (Q1 à Q7) ; validée le 2026-12-09. |

## Analyse

### 1. Faisabilité et modules impactés

Faisable sans ambiguïté bloquante, sans changement de format ni de catalogue de commandes. Modules (d'après `docs/MAP.md`) :
- `ui-kit` : `ContextMenu` (menu du clic droit) étendu — parcours au clavier (flèches, Début, Fin), focus sur le premier item et
  retour du focus à la fermeture (`autoFocus`), élément d'ancrage exclu du clic extérieur (`anchor`), clic droit sur un item
  (`onContextMenu`), pastille en `hint`, hauteur bornée avec défilement ; nouveau `MenuButton` (bouton qui ouvre ce menu sous lui).
- `ui/shell` : `TopBar` (menus « Fichier », « Questionnaire », « Outils » ; boutons isolés et engrenage retirés),
  `QuestionnaireMenu` (items, clic droit Dupliquer / Supprimer), `Tabs` (onglets ouverts seulement, bande défilante, flèches),
  `useTabScroll` (molette, flèches, onglet actif amené dans la vue).
- `app/i18n` : `messages-menus.ts` (libellés des menus, des items fixes, des flèches).
- Inchangés : `app/commands` (aucune commande ajoutée, modifiée ni retirée : les items appellent `questionnaire.new`,
  `project.new`, `project.open`, `project.export`, `project.exportFiles`, `tab.show`, `tab.library`, `tab.system`,
  `tab.comments`, `tab.settings`, `questionnaire.duplicate`, `questionnaire.delete`), raccourcis, palette, format.

### 2. EVO-030-015 — clic droit sur un item de menu

Faisable. Le menu « Questionnaire » est le `ContextMenu` du clic droit des onglets ; un clic droit sur un item referme le menu
et ouvre, au point du clic, le même menu contextuel que l'onglet d'un questionnaire : « Dupliquer »
(`questionnaire.duplicate`) et « Supprimer » (`questionnaire.delete`, confirmation inchangée). Un questionnaire fermé se
duplique ou se supprime donc sans être rouvert, comme le permettait le bouton de réouverture (EVO-027). Aucune autre voie
n'est nécessaire ; la palette (« Dupliquer le questionnaire », « Supprimer le questionnaire ») reste disponible sur le
questionnaire actif.

### 3. EVO-030-026 — pastille sur le bouton « Outils »

Vérifié visuellement (capture Chromium, 1280 px, exemple : 1 élément inutilisé) : la pastille ambre suit le libellé
« Outils », avant la flèche ▾, sans chevauchement avec les sélecteurs de langue ; la hauteur de la barre est inchangée.
Elle est masquée aux technologies d'assistance (comme sur l'onglet) : le nom accessible du bouton reste « Outils ». Dans le
menu, la pastille est à droite de l'item « Bibliothèque » (place des raccourcis), que l'onglet soit ouvert ou non.

### 4. EVO-030-021 — composant de menu

Réutilisation du `ContextMenu` d'`ui-kit` (clic droit des onglets, du logigramme, de la bibliothèque), complété du parcours au
clavier ; `@radix-ui/react-dropdown-menu`, présent dans `package.json` mais jamais importé, n'est pas utilisé (pas de second
composant de menu). Ouverture par clic, Entrée, Espace (comportement natif du bouton) ou flèche bas ; flèches haut / bas
circulaires, Début / Fin ; Entrée ou Espace exécute l'item ; Échap ou un clic extérieur ferme et rend le focus au bouton. Les
autres menus contextuels gardent leur comportement (le focus n'y est déplacé que pour `autoFocus`), en gagnant les flèches.

### 5. Choix (aussi dans `docs/DECISIONS.md`)

- Flèches de la bande : place toujours réservée aux deux bords (invisibles quand rien n'est caché de leur côté), pour que leur
  apparition ne réduise pas la bande et ne recache pas l'onglet qu'on vient d'amener dans la vue ; un clic fait défiler de
  80 % de la largeur visible ; barre de défilement native masquée.
- Un clic sur l'onglet déjà actif mais partiellement caché l'amène aussi entièrement dans la vue.
- Items du menu « Questionnaire » : `tab.show` (ouvre ou active), qui fait comme `tab.open` sans dépendre de l'existence d'un
  questionnaire fermé.
- Pas de rappel de raccourci dans les items de « Fichier » (la palette et les Paramètres les montrent).

### 6. Matrice de couverture

| ID | Test(s) |
| --- | --- |
| EVO-030-001 | `tests/smoke/evo-030.spec.ts` : « EVO-030-001, EVO-030-002 — la bande ne porte que des onglets ouverts… » |
| EVO-030-002 | idem |
| EVO-030-003 | « EVO-030-003, EVO-030-004, EVO-030-006 — défilement à la molette, flèches… » |
| EVO-030-004 | idem |
| EVO-030-005 | « EVO-030-005 — l'onglet activé (menu, raccourci, commande, clic) devient entièrement visible » |
| EVO-030-006 | « EVO-030-003, EVO-030-004, EVO-030-006 … » |
| EVO-030-007 | « EVO-030-007, EVO-030-008, EVO-030-009, EVO-030-010, EVO-030-027 — menu « Fichier »… » ; `evo-026.spec.ts` (EVO-026-002, ordre des items) |
| EVO-030-008 | idem |
| EVO-030-009 | idem |
| EVO-030-010 | idem |
| EVO-030-011 | « EVO-030-011, EVO-030-012, EVO-030-013, EVO-030-014 — menu « Questionnaire »… » |
| EVO-030-012 | idem |
| EVO-030-013 | idem |
| EVO-030-014 | idem |
| EVO-030-015 | « EVO-030-015, EVO-030-016 — clic droit sur un item… » ; `evo-027.spec.ts` (EVO-027-002, questionnaire fermé) |
| EVO-030-016 | « EVO-030-015, EVO-030-016 … » |
| EVO-030-017 | « EVO-030-017, EVO-030-018, EVO-030-020 — menu « Outils »… » |
| EVO-030-018 | idem |
| EVO-030-019 | « EVO-030-019, EVO-030-026 — pastille des éléments inutilisés… » ; `evo-028.spec.ts` |
| EVO-030-020 | « EVO-030-017, EVO-030-018, EVO-030-020 … » |
| EVO-030-021 | « EVO-030-021 — menus au clavier… » |
| EVO-030-022 | « EVO-030-022 — libellés des menus et items fixes en anglais » |
| EVO-030-023 | « EVO-030-023 — commandes, palette et raccourcis inchangés » ; `npm run guide:check` (catalogue) |
| EVO-030-024 | « EVO-030-024 — onglets : croix, clic droit, marqueur « Validé »… » ; `evo-015.spec.ts`, `evo-010.spec.ts` |
| EVO-030-025 | « EVO-030-025 — onglet suivant / précédent… » |
| EVO-030-026 | « EVO-030-019, EVO-030-026 … » ; `evo-028.spec.ts` (EVO-028-001) |
| EVO-030-027 | « EVO-030-007, … EVO-030-027 … » |
