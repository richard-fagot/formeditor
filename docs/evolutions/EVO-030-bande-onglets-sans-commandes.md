---
id: EVO-030
titre: Bande d'onglets sans commandes
statut: en cours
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
