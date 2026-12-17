# Kit développeurs — format des questionnaires, version 15

Documentation à joindre aux fichiers JSON des questionnaires livrés par l'équipe métier.

## Contenu

- `FORMAT.md` : le format (structure et sens de chaque propriété, navigation, expressions, validation).
- `schemas/` : un JSON Schema (2020-12) par type de fichier, plus `schemas/common.schema.json` (définitions partagées).
- `exemple/` : projet d'exemple complet (`exemple/projet.json`, `exemple/bibliotheque.json`, un fichier par questionnaire).
- `exemple/chemins/` : parcours attendus par scénario, à rejouer par le moteur (FORMAT.md §15).

Version du format : **15** (propriété `formatVersion` de chaque fichier).

## Fichiers à joindre par l'équipe métier

Dans l'éditeur, « Exporter les fichiers unitaires », puis joindre `projet.json`, `bibliotheque.json` et les
fichiers des questionnaires (`<clé> - <version>.json`, FORMAT.md §4.1 ; le statut est dans le fichier), **sans** les fichiers de mise en page (`.layout.json`, propres à l'outil).

Seuls les questionnaires validés (`"status": "validated"`) sont livrables ; un questionnaire sans `status`
ou en `"draft"` est un brouillon.
