---
id: EVO-031
titre: Option dynamique filtrée et liste déroulante
statut: en cours
version: 1.0
qualificatif: final
derniere_exigence: EVO-031-042
depend_de: []
---

# EVO-031 — Option dynamique filtrée et liste déroulante

## Contexte

Non normatif. Fiche littérale : [EVO-031 — Option dynamique filtrée et liste déroulante](https://claude.ai/artifact/P5euAGGNvG7acPGyuv9ewR).

**Besoin.** Aujourd’hui, une entrée dynamique (ligne `$référence`) propose tous les éléments de sa source, et le choix unique ne s’affiche qu’en boutons radio (EXISTANT, `3-types.md` § Choix unique et choix multiple). Demain, la source accepte un filtre et le choix unique peut s’afficher en liste déroulante.

**Cas d’usage.** « Pour vous » / « Pour une amicale ». Pour une amicale, la liste déroulante propose les amicales de l’UD de l’utilisateur, puis « Autre (préciser) ».

**Exemple.** `sys.amicales` = liste de `{ ud, amicale }` ; `sys.ud` = « UDSP 31 » ; entrée dynamique `$sys.amicales[ud = sys.ud]`, libellé et valeur `amicale`.

**Glossaire.**

| Terme | Sens |
| --- | --- |
| Entrée dynamique | Ligne `$…` de la saisie rapide des options ; champ « Liste (réponse précédente ou variable système) ». |
| Filtre | Partie entre crochets qui suit la référence de la source. |
| Élément | Un élément de la liste source. |
| Présentation | Réglage du choix unique : « Boutons radio (par défaut) » ou « Liste déroulante ». |

**Hors périmètre.** Liste déroulante pour le choix multiple ; recherche ou saisie dans la liste ; tri des éléments ; texte d’invite dans la liste.

**Clavier.** La liste déroulante est la liste native du navigateur : selon le navigateur, elle s’ouvre par `Entrée`, `Espace` ou `Alt+↓`, se parcourt avec les flèches et se ferme par `Échap`.

## Exigences

### Filtre de la source

| ID | Exigence |
| --- | --- |
| EVO-031-001 | Quand la source d’une entrée dynamique est une référence suivie d’un filtre entre crochets, l’éditeur ne propose que les éléments pour lesquels le filtre vaut vrai, dans l’ordre de la source. |
| EVO-031-002 | Quand aucun élément de la source ne satisfait le filtre, l’entrée dynamique ne produit aucune option et le wizard n’affiche aucune erreur. |
| EVO-031-003 | Quand une entrée dynamique filtrée a un « Libellé affiché » ou une « Valeur retenue », l’éditeur les évalue sur chaque élément retenu, comme pour une source non filtrée. |
| EVO-031-004 | Quand la condition d’affichage d’une entrée dynamique filtrée est fausse, l’éditeur ne propose aucun de ses éléments, quel que soit le filtre. |
| EVO-031-005 | Dans un filtre, un nom nu désigne un champ de l’élément. |
| EVO-031-006 | Dans un filtre, `sys.<nom>` désigne la variable système `<nom>`, et non un champ `sys` de l’élément. |
| EVO-031-007 | Dans un filtre, `$$.<clé>` désigne la réponse à la question de clé `<clé>`. |
| EVO-031-008 | Quand une réponse ou une variable système citée par le filtre change, l’éditeur recalcule les options proposées au prochain affichage de la page. |

### Édition de la source

| ID | Exigence |
| --- | --- |
| EVO-031-009 | Le champ « Liste (réponse précédente ou variable système) » d’une entrée dynamique affiche et édite la source complète, filtre compris. |
| EVO-031-010 | Quand une ligne `$…` de la saisie rapide contient un filtre, l’éditeur crée une entrée dynamique dont la source est le texte complet qui suit `$`. |
| EVO-031-011 | Quand l’utilisateur saisit un nom dans le filtre, l’autocomplétion propose d’abord les champs de l’élément, puis `sys.` et `$$.`. |
| EVO-031-012 | Quand la source contient une erreur de syntaxe, l’éditeur la souligne en rouge dans le champ « Liste ». |

### Vérifications

| ID | Exigence |
| --- | --- |
| EVO-031-013 | Quand un nom nu du filtre ne correspond à aucun champ connu des éléments de la source, l’éditeur signale l’erreur « Référence inconnue « `<nom>` » ». |
| EVO-031-014 | Les champs connus des éléments sont les champs déclarés de la variable système liste source, ou les champs de la structure source ; quand ils ne sont pas connus, l’éditeur ne vérifie pas les noms nus du filtre. |
| EVO-031-015 | Quand le type de la source est connu et n’est pas une liste, l’éditeur signale l’avertissement « La source de l’option dynamique n’est pas une liste : `<source>` ». |
| EVO-031-016 | Quand le filtre cite `$$.<clé>` d’une question posée après, l’éditeur le signale comme pour toute expression (module commun des vérifications). |

### Réglage « Présentation »

| ID | Exigence |
| --- | --- |
| EVO-031-017 | La section du choix unique porte une liste « Présentation » : « Boutons radio (par défaut) », « Liste déroulante ». |
| EVO-031-018 | Le réglage « Présentation » est proposé pour une question de type choix unique et pour un champ de structure de type choix unique. |
| EVO-031-020 | Quand une question est en liste déroulante, son nœud du logigramme porte une icône de liste déroulante, avec l’info-bulle « Liste déroulante ». |
| EVO-031-021 | Quand un champ de structure est en liste déroulante, sa ligne dans l’aperçu du nœud de structure porte la même icône et la même info-bulle. |

### Rendu en liste déroulante

| ID | Exigence |
| --- | --- |
| EVO-031-022 | Quand le choix unique est en liste déroulante, le wizard affiche une liste fermée qui montre une entrée vide tant que rien n’est choisi. |
| EVO-031-041 | Tant que rien n’est choisi dans la liste déroulante, la réponse reste vide, comme des boutons radio non cochés. |
| EVO-031-023 | La liste déroulante propose, dans l’ordre : les options statiques et dynamiques (filtre appliqué) dans l’ordre de saisie, groupes compris à leur place, puis « Autre (préciser) » si l’option est activée, puis « Ne sais pas » si l’option est activée. |
| EVO-031-024 | Dans la liste déroulante, chaque groupe visible est un intertitre non sélectionnable au-dessus de ses options ; un groupe sans option visible n’apparaît pas. |
| EVO-031-025 | Dans la liste déroulante, un trait sépare « Autre (préciser) » des entrées qui le précèdent, dès qu’au moins une entrée le précède. |
| EVO-031-026 | Quand « Autre (préciser) » est choisie dans la liste déroulante, le wizard affiche le champ de précision juste sous la liste, avec les règles actuelles de la précision. |
| EVO-031-027 | Quand une autre entrée est choisie après « Autre (préciser) », le wizard masque le champ de précision et retire la précision des réponses (absente de « Valeurs courantes »). |
| EVO-031-028 | Quand le choix n’a aucune option visible et que « Autre (préciser) » est activée, la liste déroulante ne propose que « Autre (préciser) ». |
| EVO-031-042 | Quand le choix n’a aucune option visible et que « Autre (préciser) » n’est pas activée, la liste déroulante ne contient que l’entrée vide. |
| EVO-031-029 | La liste déroulante est la liste native du navigateur et se manie au clavier comme elle (flèches pour changer d’entrée). |
| EVO-031-030 | Pour un même choix et les mêmes actions, la liste déroulante produit les mêmes valeurs, les mêmes contrôles (obligatoire, obligatoire si…) et les mêmes résultats d’expressions que les boutons radio. |
| EVO-031-031 | Un champ de structure en liste déroulante suit sa condition d’affichage (module commun), comme en boutons radio. |

### Changement de type

| ID | Exigence |
| --- | --- |
| EVO-031-032 | Quand le type d’une question ou d’un champ passe du choix unique à un autre type, l’éditeur supprime le réglage « Présentation ». |
| EVO-031-033 | Quand le type repasse en choix unique, « Présentation » vaut « Boutons radio (par défaut) ». |

### Prévisualisation et export

| ID | Exigence |
| --- | --- |
| EVO-031-034 | Quand le panneau « Débogage » montre la page courante, il affiche une ligne « source filtrée → n éléments retenus » par entrée dynamique de cette page. |
| EVO-031-035 | L’export JSON conserve la source d’une entrée dynamique telle que saisie, filtre compris, et l’import la restitue à l’identique. |
| EVO-031-036 | L’export JSON conserve le réglage « Liste déroulante », et l’import le restitue. |

### Non-régression

| ID | Exigence |
| --- | --- |
| EVO-031-037 | Une entrée dynamique sans filtre propose les mêmes options qu’avant cette évolution. |
| EVO-031-038 | Un choix unique sans réglage « Présentation » s’affiche en boutons radio comme avant (ordre des entrées, trait avant « Autre » seulement si un groupe est affiché). |
| EVO-031-039 | Un projet enregistré avant cette évolution s’ouvre sans modification ni migration visible. |
| EVO-031-040 | Le choix multiple ne propose pas de réglage « Présentation ». |

## Impacts attendus

- **Format JSON** : nouveau réglage de présentation du choix unique (question et champ de structure), absent = boutons radio ; la source d’une entrée dynamique peut contenir un filtre. `formatVersion` incrémentée seulement si le schéma l’exige ; `docs/FORMAT.md`, schéma et exemple à jour.
- **Règles existantes touchées** : options d’un choix (moteur), références d’expressions (`sys.` dans un filtre), vérifications des références, changement de type, aperçu des nœuds du logigramme (icône de liste déroulante).
- **Spec** : § du choix unique et des options dynamiques.
- **Guide** : §6 « Choix unique » (réglage « Présentation ») ; §7 « Ajouter une option dynamique » (filtre) et « Ajouter « Autre (préciser) » » (rendu en liste déroulante) ; §8 « Désigner une valeur » (`sys.` dans un filtre) ; §15 (nouveaux messages).

## Analyse demandée avant de coder

- EVO-031-006 : `sys.` est relu, dans un filtre, comme un champ de l’élément. Choisir la réécriture (racine du contexte) qui préserve les autres expressions.
- EVO-031-013, EVO-031-014 : réutiliser le diagnostic existant des références de filtre ; préciser d’où viennent les champs connus.
- EVO-031-024, EVO-031-025, EVO-031-029 : liste native du navigateur ; vérifier le rendu des intertitres et du trait sous Chromium et Firefox.

## Exigences abrogées

| ID | Remplacée par | Version |
| --- | --- | --- |

## Historique

| Version | Date | Ajoutées | Abrogées | Motif |
| --- | --- | --- | --- | --- |
| 1.0 | 2026-12-17 | EVO-031-001 à EVO-031-042 (EVO-031-019 retirée en relecture, numéro non réutilisé) | — | Création |
