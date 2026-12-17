---
id: EVO-032
titre: Contrôles moins stricts sur les options dynamiques
statut: fait 2026-12-17
version: 1.0
qualificatif: final
derniere_exigence: EVO-032-022
depend_de: [EVO-001, EVO-031]
---

# EVO-032 — Contrôles moins stricts sur les options dynamiques

## Contexte

Non normatif. L’outil sert à des utilisateurs métier : il ne doit signaler que ce qui posera réellement problème. Fiche littérale : [EVO-032 (fiche littérale)](https://claude.ai/artifact/4jpVDzqMw4Yio6U7FL9Z99).

**Aujourd’hui** (docs/existant, jusqu’à EVO-031) : le moteur traite déjà une source à valeur unique comme une liste d’un élément, mais l’éditeur avertit « La source de l’option dynamique n’est pas une liste ». Le contrôle « … n’est pas posée sur tous les chemins menant ici » ignore la condition d’affichage de l’entrée qui cite la clé.

**Demain** : une source à valeur unique est acceptée sans avertissement ; une entrée de choix dont la condition d’affichage est exclue sur un chemin n’y est pas contrôlée.

**Exemple RC.** Question « À qui appartient le bien ? » (`proprietaire_bien`) : entrée `$sys.ud` ; entrée `$nom_amicale` sous condition `responsable = 'amicale'`. `nom_amicale` n’est posée que si l’arête `responsable = 'amicale'` est suivie ; l’autre chemin quitte `responsable` par le « sinon ». Aujourd’hui, trois faux positifs : « n’est pas une liste » pour `sys.ud` et `nom_amicale`, « « nom_amicale » n’est pas posée sur tous les chemins menant ici ».

**Glossaire.**

- *Entrée de choix* : option statique, entrée dynamique ou groupe d’une question à choix (champ choix de structure compris).
- *Arêtes candidates* : arêtes parmi lesquelles le moteur choisit en quittant un nœud : même origine ; à la sortie X d’un fragment, celles de la sortie X et celles sans sortie ; pour une arête sans sortie, les arêtes sans sortie de la même origine. Plus large que les « arêtes sœurs » de la pastille.
- *Condition exclue sur un chemin* : définie par EVO-032-008 à EVO-032-010.

**Hors périmètre** : filtre sur une source à valeur unique ; mise en forme de la valeur (date, nombre) ; autres points du contrôle « n’est pas posée » (intitulé, aide, arêtes) ; équivalence logique entre conditions (`a = 1` ≠ `1 = a`).

## Exigences

Seules les exigences font foi. Les problèmes cités relèvent des vérifications du graphe et du panneau des problèmes (`docs/ERREURS.md`).

### Source à valeur unique

| ID | Exigence |
| --- | --- |
| EVO-032-001 | Quand la source d’une entrée dynamique est une réponse texte, nombre, date, choix unique, mail, téléphone ou civilité, l’éditeur ne signale pas l’avertissement « La source de l’option dynamique n’est pas une liste : ‹source› ». |
| EVO-032-002 | Quand la source d’une entrée dynamique est une variable système texte, nombre, date ou énumération, l’éditeur ne signale pas l’avertissement « La source de l’option dynamique n’est pas une liste : ‹source› ». |
| EVO-032-003 | Quand la source d’une entrée dynamique est une réponse booléen, une réponse adresse ou une variable système booléen, l’éditeur signale l’avertissement « La source de l’option dynamique n’est pas une liste : ‹source› ». |
| EVO-032-004 | Quand la source d’une entrée dynamique est une réponse choix multiple, une structure (répétable ou non) ou une variable système liste, l’éditeur ne signale pas l’avertissement « La source de l’option dynamique n’est pas une liste : ‹source› ». |
| EVO-032-005 | Quand, dans la prévisualisation, la source à valeur unique d’une entrée dynamique est renseignée, l’éditeur propose une seule option dont la valeur et le libellé sont cette valeur telle quelle (`sys.ud` = « UDSP 31 » → option « UDSP 31 »). |
| EVO-032-006 | Quand, dans la prévisualisation, la source d’une entrée dynamique est une réponse choix unique, l’éditeur propose une option dont le libellé est la valeur (et non le libellé) de l’option choisie. |
| EVO-032-007 | Quand, dans la prévisualisation, la source à valeur unique d’une entrée dynamique est vide, non renseignée ou « Ne sais pas », l’éditeur ne propose aucune option pour cette entrée. |
| EVO-032-022 | Quand, dans la prévisualisation, la source d’une entrée dynamique est une réponse choix unique valant « Autre », l’éditeur ne propose aucune option pour cette entrée. |

### Condition d’affichage protectrice

| ID | Exigence |
| --- | --- |
| EVO-032-008 | Un chemin exclut une condition C quand il quitte un nœud du graphe de la question par une arête A alors qu’une arête candidate B, autre que A, porte C, et que B est évaluée avant A ou que A est le « sinon ». |
| EVO-032-009 | Deux conditions sont identiques quand leurs textes sont égaux une fois retirés les espaces, tabulations et retours à la ligne situés hors des chaînes littérales. |
| EVO-032-010 | Quand une réponse citée par C est posée sur le chemin après le nœud où l’exclusion est constatée, boucle comprise, ce chemin n’exclut pas C. |
| EVO-032-011 | Quand chaque chemin menant à la question sur lequel une clé citée par une entrée de choix (références définies par EVO-032-012) n’est pas posée exclut la condition d’affichage de cette entrée, l’éditeur ne signale pas l’avertissement « « ‹clé› » n’est pas posée sur tous les chemins menant ici » pour cette clé dans l’entrée. |
| EVO-032-012 | La protection d’EVO-032-011 couvre la source, le filtre, le libellé et la valeur d’une entrée dynamique, le libellé d’une option statique et le libellé d’un groupe. |
| EVO-032-013 | Pour une entrée d’un groupe, un chemin qui exclut la condition d’affichage du groupe compte comme excluant celle de l’entrée, que l’entrée ait ou non sa propre condition. |
| EVO-032-014 | Quand la question est un champ choix d’une structure, l’éditeur applique EVO-032-011 en comparant les conditions de ses entrées aux arêtes du graphe où se trouve la structure. |
| EVO-032-015 | Les références de la condition d’affichage d’une entrée restent contrôlées comme avant : EVO-032-011 ne s’applique pas à elles. |
| EVO-032-016 | Quand aucune arête candidate ne porte une condition identique à celle de l’entrée (ex. entrée `responsable != 'udsp'`, arête `responsable = 'amicale'`), l’éditeur signale l’avertissement « … n’est pas posée sur tous les chemins menant ici » comme avant. |
| EVO-032-017 | Les arêtes internes à un fragment appelé n’excluent aucune condition ; les arêtes sortant d’un nœud fragment du graphe de la question le peuvent. |
| EVO-032-018 | Une variable système citée par C n’empêche jamais l’exclusion : EVO-032-010 ne vise que les réponses. |
| EVO-032-019 | Quand l’entrée et son groupe n’ont pas de condition d’affichage, l’éditeur signale l’avertissement « … n’est pas posée sur tous les chemins menant ici » comme avant. |
| EVO-032-020 | Les autres emplacements contrôlés par « … n’est pas posée sur tous les chemins menant ici » (intitulé, aide, conditions d’arêtes, etc.) restent signalés comme avant. |

### Non-régression

| ID | Exigence |
| --- | --- |
| EVO-032-021 | Sur un questionnaire reproduisant le cas RC (arête `responsable = 'amicale'` vers `nom_amicale`, « sinon » sans elle, puis `proprietaire_bien` avec `$sys.ud` et `$nom_amicale` sous condition `responsable = 'amicale'`), l’éditeur ne signale aucun des trois avertissements du contexte. |

## Impacts attendus

- **Format JSON** : aucun changement, pas de migration.
- **Moteur de parcours** : aucun changement attendu (EVO-032-005 à 007 et 022 sont déjà le comportement actuel, à couvrir par des tests).
- **Vérifications** : avertissement « n’est pas une liste » restreint ; contrôle « n’est pas posée sur tous les chemins » des entrées de choix. Tests EVO-031 existants conservés.
- **EVO-031-015** (fiche finale) contredit EVO-032-001 et 002 : elle est abrogée dans EVO-031 (version 1.1, « Remplacée par EVO-032-001 à EVO-032-004 ») et son test est réécrit pour citer ces ID.
- **Tests de référence** : si le cas RC (EVO-032-021) entre dans le questionnaire d’exemple, les fichiers attendus sont mis à jour.
- **Matrice de couverture** : EVO-032-008 à 010 et 018 sont des règles testées à travers EVO-032-011 ; leurs tests citent les deux ID.
- **Spec** : § des vérifications du graphe et § des options dynamiques.
- **GUIDE.md** : §7 « Ajouter une option dynamique » (une valeur unique donne une option, ex. `$sys.ud`, `$nom_amicale` ; pour un choix unique, c’est la valeur de l’option choisie qui s’affiche, non son libellé) ; §7 « Afficher une option sous condition » (la condition protège les réponses que l’entrée cite) ; §15 (quand « n’est pas posée sur tous les chemins » et « n’est pas une liste » apparaissent).

## Analyse demandée avant de coder

- EVO-032-008, EVO-032-010 : vérifier que le calcul des clés garanties peut suivre, chemin par chemin, les arêtes sortantes et les clés posées après le branchement, boucles comprises, sans explosion du nombre de chemins.
- EVO-032-014, EVO-032-017 : confirmer comment les champs de structure et les nœuds fragment apparaissent dans ce calcul.
- EVO-032-007 : confirmer que « Ne sais pas » sur un choix unique ne donne aucune option.

## Analyse

Conclusion : réalisable sans arbitrage, sans changement de format ni de moteur.

- **EVO-032-008, 010 (calcul par chemin)** : l'analyse existante (`guaranteedBefore`, intersection sur les prédécesseurs) ne garde pas la mémoire des arêtes suivies. Elle reste le premier filtre : une clé garantie n'est jamais signalée. Pour une clé non garantie citée par une entrée de choix sous condition, un parcours d'états (nœud, ensemble des conditions exclues — au plus deux : entrée et groupe) part du départ du graphe (`src/core/validation/protection.ts`). Une arête qui pose la clé coupe le chemin ; une arête qui pose une réponse citée par une condition remet son exclusion à faux (réponse posée au nœud quitté : comptée avant l'exclusion constatée en le quittant) ; une arête suivie qui laisse de côté une candidate portant la condition (évaluée avant, ou arête suivie « sinon ») l'exclut. La question est signalée si un état « aucune exclusion » l'atteint. Nombre d'états ≤ 4 × nœuds : pas d'explosion, boucles comprises (états déjà vus ignorés).
- **EVO-032-014, 017** : un champ choix de structure est contrôlé au nœud de la structure, dans le graphe où elle se trouve (même parcours). Un nœud fragment est un pas unique : les clés qu'il pose sont celles garanties à ses sorties (`generated`, préfixées par l'alias) ; ses arêtes internes ne sont pas parcourues ; ses arêtes sortantes excluent selon les candidates du glossaire (sortie X : celles de X et celles sans sortie).
- **EVO-032-007** : « Ne sais pas » sur un choix unique enregistre la réponse `null` (`dontKnowAnswer`) : `choiceOptions` n'en tire aucun élément, donc aucune option. « Autre » vaut `other`, écartée (EVO-032-022). Les EVO-032-005 à 007 et 022 étaient déjà le comportement du moteur : couverts par des tests.
- **Conditions citées** : les conditions d'affichage de l'entrée et de son groupe sont transmises aux expressions de l'entrée (`ExprLocation.entryWhen`, `core/references`) ; la condition elle-même n'en reçoit pas (EVO-032-015). Libellé et valeur d'une entrée dynamique sont évalués sur chaque élément et n'étaient déjà pas soumis à « n'est pas posée » : la protection les couvre sans effet visible.
- **« pas une liste »** : avertissement limité aux réponses booléen et adresse et aux variables système booléen (désignées directement) ; un champ de structure ou une expression calculée n'est toujours pas contrôlé.
- **Critère « projet Déclaration de sinistres »** : le projet de l'utilisateur n'est pas dans le dépôt ; le cas RC est reproduit (Vitest, test de fumée). Exemple du dépôt et tests de référence inchangés.

| ID | Test(s) |
| --- | --- |
| EVO-032-001 | `src/core/validation/dynamic-source.test.ts` « EVO-032-001 EVO-032-002 EVO-032-003 EVO-032-004 … » |
| EVO-032-002 | idem |
| EVO-032-003 | idem |
| EVO-032-004 | idem |
| EVO-032-005 | `src/core/runtime/single-source.test.ts` « EVO-032-005 … » ; `tests/smoke/evo-032.spec.ts` « EVO-032-021 EVO-032-005 EVO-032-007 … » |
| EVO-032-006 | `src/core/runtime/single-source.test.ts` « EVO-032-006 … » |
| EVO-032-007 | `src/core/runtime/single-source.test.ts` « EVO-032-007 … » ; `tests/smoke/evo-032.spec.ts` |
| EVO-032-008 | `src/core/validation/entry-protection.test.ts` « EVO-032-008 EVO-032-011 … » |
| EVO-032-009 | `entry-protection.test.ts` « EVO-032-009 EVO-032-011 … » |
| EVO-032-010 | `entry-protection.test.ts` « EVO-032-010 EVO-032-018 EVO-032-011 … », « EVO-032-010 EVO-032-011 — boucle … » |
| EVO-032-011 | `entry-protection.test.ts` (tests des règles 008 à 010, 012, 018) |
| EVO-032-012 | `entry-protection.test.ts` « EVO-032-012 EVO-032-011 … » |
| EVO-032-013 | `entry-protection.test.ts` « EVO-032-013 … » |
| EVO-032-014 | `entry-protection.test.ts` « EVO-032-014 … » |
| EVO-032-015 | `entry-protection.test.ts` « EVO-032-015 … » |
| EVO-032-016 | `entry-protection.test.ts` « EVO-032-016 … » |
| EVO-032-017 | `entry-protection.test.ts` « EVO-032-017 … » |
| EVO-032-018 | `entry-protection.test.ts` « EVO-032-010 EVO-032-018 EVO-032-011 … » |
| EVO-032-019 | `entry-protection.test.ts` « EVO-032-019 … » |
| EVO-032-020 | `entry-protection.test.ts` « EVO-032-020 … » |
| EVO-032-021 | `entry-protection.test.ts` « EVO-032-021 … » ; `tests/smoke/evo-032.spec.ts` « EVO-032-021 … » |
| EVO-032-022 | `src/core/runtime/single-source.test.ts` « EVO-032-022 … » |

## Exigences abrogées

| ID | Remplacée par | Version |
| --- | --- | --- |

## Historique

| Version | Date | Ajoutées | Abrogées | Motif |
| --- | --- | --- | --- | --- |
| 1.0 | 2026-12-17 | EVO-032-001 à EVO-032-022 | — | Création d’après la fiche littérale v0.2 (relecture aMOA, relecture de couverture) ; validée le 2026-12-17 |
