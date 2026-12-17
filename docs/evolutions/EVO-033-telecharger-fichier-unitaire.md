---
id: EVO-033
titre: Télécharger le fichier unitaire d'un formulaire, noms de fichiers sans statut ni date
statut: en cours
version: 1.0
qualificatif: final
derniere_exigence: EVO-033-011
depend_de: [EVO-004, EVO-022, EVO-029]
---

# EVO-033 — Télécharger le fichier unitaire d'un formulaire, noms de fichiers sans statut ni date

## Contexte

Non normatif.

**Aujourd'hui** (docs/existant, jusqu'à EVO-032) : le fichier unitaire d'un questionnaire ne s'obtient
qu'avec « Exporter les fichiers unitaires », qui télécharge tout le projet. Les noms des fichiers
téléchargés portent le statut et, pour l'image, la date :
`<clé> - <version> - <final|provisoire>.json`, `… .layout.json`, `… - inventaire.xlsx`,
`<projet> - <titre> - <version> - <final|provisoire> - AAAAMMJJ.png`.

**Demain** : depuis l'onglet d'un questionnaire, un bouton télécharge son seul fichier unitaire ;
aucun nom de fichier téléchargé ne contient plus le statut ni la date de génération.

**Hors périmètre** : contenu des fichiers (le statut reste dans le JSON et dans l'onglet « À propos »
de l'inventaire) ; nom du bundle ; mise en page et fichiers de bibliothèque dans le téléchargement unitaire.

## Exigences

Seules les exigences font foi.

### Télécharger le fichier unitaire

| ID | Exigence |
| --- | --- |
| EVO-033-001 | Quand l'utilisateur lance « Télécharger le fichier unitaire » sur le questionnaire actif, l'éditeur télécharge un seul fichier : le fichier unitaire de ce questionnaire, de contenu identique à celui produit pour ce questionnaire par « Exporter les fichiers unitaires ». |
| EVO-033-002 | En vue Logigramme d'un questionnaire, la barre propose un bouton « Fichier JSON » qui lance « Télécharger le fichier unitaire » ; la commande est aussi disponible dans la palette. |
| EVO-033-003 | Quand l'utilisateur télécharge le fichier unitaire d'un questionnaire, l'indicateur « Modifications non exportées » / « Tout est exporté » ne change pas. |
| EVO-033-004 | « Télécharger le fichier unitaire » n'est pas disponible quand l'onglet actif n'est pas un questionnaire. |

### Noms des fichiers téléchargés

| ID | Exigence |
| --- | --- |
| EVO-033-005 | Le fichier unitaire d'un questionnaire se nomme `<clé> - <version>.json`, ou `<clé>.json` si la version est vide, qu'il soit validé ou non ; c'est aussi le nom inscrit pour ce questionnaire dans `projet.json`. |
| EVO-033-006 | La mise en page d'un questionnaire exportée avec les fichiers unitaires se nomme comme son fichier unitaire, `.json` remplacé par `.layout.json`. |
| EVO-033-007 | L'inventaire RGPD se nomme `<clé> - <version> - inventaire.xlsx`, ou `<clé> - inventaire.xlsx` si la version est vide. |
| EVO-033-008 | L'image du logigramme se nomme `<projet> - <titre du questionnaire> - <version>.png`, ou `<projet> - <titre du questionnaire>.png` si la version est vide, sans date. |
| EVO-033-009 | Aucun nom de fichier téléchargé par l'éditeur ne contient « final », « provisoire » ni la date de génération (sauf s'ils figurent dans la clé, le titre ou la version saisis). |

### Non-régression

| ID | Exigence |
| --- | --- |
| EVO-033-010 | Quand l'utilisateur importe des fichiers unitaires nommés selon l'ancienne convention (avec `final` ou `provisoire`), l'éditeur les importe comme avant. |
| EVO-033-011 | Les caractères interdits dans un nom de fichier restent remplacés comme avant dans tous les noms ci-dessus. |

## Impacts attendus

- Format JSON : inchangé (seul le nom des fichiers et la valeur `questionnaires[].file` réécrite à l'export changent).
- Exemple `examples/declaration-sinistre/` : fichiers renommés selon la nouvelle convention, `projet.json` et tests de référence ajustés.
- `docs/FORMAT.md`, `docs/spec.md` (§ export), `docs/GUIDE.md` (nouvelle commande, noms des fichiers), kit développeurs.

## Analyse demandée avant de coder

Aucune.

## Exigences abrogées

| ID | Remplacée par | Version |
| --- | --- | --- |

## Historique

| Version | Date | Ajoutées | Abrogées | Motif |
| --- | --- | --- | --- | --- |
| 1.0 | 2026-12-17 | EVO-033-001 à 011 | — | Création |
