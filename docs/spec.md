# Éditeur de questionnaires — Spécification

Oct 9, 2026 · @Richard

## 1. Objectifs

L'outil sert à **spécifier** des questionnaires métier (déclarations de sinistre, demandes de prestation…), pas à les produire. Il tient dans une page HTML, sans serveur.

- Représenter un questionnaire sous forme de logigramme : un graphe orienté, avec des arêtes conditionnées, des convergences et des boucles.
- Spécifier chaque question : type, valeurs proposées, contraintes, conditions, libellés multilingues.
- Produire un **format JSON propre et documenté**, destiné à une équipe de développement qui génère les formulaires avec l'IA. Il est livré avec un JSON Schema et une documentation lisible par une IA.
- Rouvrir un projet pour le poursuivre : le JSON est le format de sauvegarde. La mise en page du logigramme est stockée à part.
- Réutiliser des questions et des fragments de questionnaire entre questionnaires d'un même projet via une bibliothèque, par référence.

**Bonus, mais attendu.** Une prévisualisation en wizard (une question par page), claire et moderne, avec pages d'information, de synthèse et de fin. Elle sert aux démonstrations métier pour obtenir une validation fonctionnelle sur une base plus concrète qu'un logigramme. L'état du système y est simulable par saisie libre ou par scénarios nommés.

**Hors périmètre.** Le choix des composants d'affichage (UX/UI du formulaire final) reste à l'équipe de développement et à l'équipe UX. La prévisualisation n'est qu'une projection de démonstration. La forme des données produites par un questionnaire rempli relève aussi de l'équipe de dev.

## 2. Glossaire

| Terme | Définition |
| --- | --- |
| Projet | Conteneur de tout le reste : questionnaires, bibliothèque unique, dictionnaire de l'état du système, jeux de libellés, scénarios, langues. |
| Questionnaire | Graphe orienté de nœuds reliés par des arêtes conditionnées. Peut converger et boucler. |
| Nœud | Élément du graphe : question, appel de fragment, page d'information, page de synthèse, fin de parcours. Chaque nœud correspond à une ou plusieurs pages du wizard. |
| Arête | Transition d'un nœud vers un autre. Elle porte une condition facultative, un ordre d'évaluation et un libellé facultatif de lecture (EVO-005). |
| Question | Élément de saisie : intitulé, type, clé, caractère obligatoire, options, contraintes. |
| Fragment | Morceau de parcours réutilisable (EVO-008), défini dans la bibliothèque et édité exactement comme un questionnaire, mais **sans départ ni fin** : il commence à son entrée et rend la main à l'appelant à chacune de ses sorties. Un questionnaire (ou un autre fragment) l'appelle par référence au moyen d'un nœud fragment portant un alias. Il remplace le « bloc » des versions antérieures. |
| Bibliothèque | Unique par projet. Contient les questions, fragments et jeux de libellés réutilisables. Les questionnaires y font **référence** (pas de copie). |
| État du système | Variables fournies par le logiciel hôte (profil connecté, résultats de services…). Déclarées une fois au niveau du projet et partagées par tous les questionnaires. Typées, éventuellement listes d'objets. Chaque variable (et chaque champ d'une liste d'objets) peut porter un libellé facultatif de lecture (EVO-005). |
| Référence | Désignation d'une valeur : réponse à une question, sous-champ, variable système. Utilisable dans les conditions, les libellés et les sources de valeurs. Remplace le « champ paramétré » de la version initiale. |
| Expression | Formule booléenne ou calculée, écrite en texte, qui combine des références. |
| Scénario | Jeu de valeurs nommé de l'état du système, utilisé pour la prévisualisation. |
| Jeu de libellés | Libellés personnalisés d'un booléen (ex. « Oui / Non »), partagés via la bibliothèque. |

## 3. Spécifications fonctionnelles

Principe directeur : **rien n'est imposé au créateur**. L'ordre des nœuds est libre. On peut enchaîner des questions après une synthèse, placer plusieurs synthèses ou plusieurs fins. L'outil signale les incohérences (§4.6) sans bloquer.

### 3.1 Le graphe

- Un questionnaire a un **nœud de départ** unique. Il peut être un nœud fragment : le parcours commence alors sur l'entrée du fragment (EVO-008).
- Chaque nœud a zéro ou plusieurs arêtes sortantes. Chacune porte une condition facultative et un rang.
- **Libellé d'arête** (EVO-005) : toute arête, conditionnée ou non, issue ou non d'un nœud fragment, peut porter un libellé facultatif qui dit l'intention métier (« Ayant droit adhérent », « Sinon »). Texte libre sur une ligne, sans interpolation, en une seule langue : il sert à la lecture de la spécification et n'est jamais affiché à l'utilisateur final. Il n'a **aucun effet sur la navigation** (seuls la condition et le rang comptent) et ne s'utilise pas dans les expressions.
- Navigation : les arêtes sortantes sont évaluées par rang ; la première dont la condition est vraie est suivie. Une arête sans condition joue le rôle de « sinon ».
- **Convergence** : plusieurs arêtes peuvent pointer vers le même nœud.
- **Boucle** : une arête peut pointer vers un nœud déjà visité. Lors d'un nouveau passage, la réponse remplace la précédente : aucune itération n'est conservée. Pour saisir plusieurs victimes, on utilise une structure répétable (§3.4), pas une boucle.
- Une condition peut porter sur toute réponse déjà donnée et sur l'état du système.
- **Fragment** (EVO-008) : son **entrée** est le nœud sans arête entrante ; s'il n'y en a pas (le fragment boucle sur son premier nœud) ou s'il y en a plusieurs, l'outil le signale et une **entrée explicite** (« Définir comme entrée du fragment ») lève l'ambiguïté ; à défaut, le parcours entre par le premier de ces nœuds dans l'ordre des nœuds (le premier nœud s'il n'y en a aucun). Ses **sorties** sont tous ses nœuds sans arête sortante : quand le parcours en atteint une, il reprend sur les arêtes sortantes du nœud fragment dans l'appelant, évaluées par rang (celles sans nom de sortie). Une **sortie nommée** (nœud « Sortie », facultatif, hérité des blocs) reprend sur les arêtes de l'appelant marquées de son nom ou sans nom. Ces arêtes peuvent tester les réponses du fragment (`ident.majeur = false`). Un nœud fragment sans arête sortante, à l'intérieur d'un fragment, est lui-même une sortie de ce fragment.

### 3.2 Types de nœuds

| Nœud | Rôle |
| --- | --- |
| Question | Une page du wizard, une saisie. |
| Fragment (appel) | Référence à un fragment de la bibliothèque, avec un alias. Se déplie en plusieurs pages, enchaînées sans rupture. |
| Information | Page de texte sans saisie (introduction, avertissement, consigne). Texte conditionnable et interpolable. |
| Synthèse | Récapitulatif automatique des réponses du parcours effectif jusqu'ici. Chaque réponse est modifiable par retour à la question concernée. Plusieurs synthèses possibles, à n'importe quel endroit. |
| Fin | Terminaison du parcours avec un message conditionnable (soumission, non-éligibilité, réorientation…). Plusieurs fins possibles. |
| Renvoi (EVO-024) | Page de texte (titre facultatif, texte) avec une liste ordonnée de **boutons de renvoi** ; questionnaire seulement (ni création, ni collage, ni extraction en fragment). Un bouton porte un libellé multilingue obligatoire, une cible obligatoire et une condition d'affichage facultative ; il n'a pas de type : son effet découle de sa cible. **Cible questionnaire** : un autre questionnaire du projet (déclaration : mauvais questionnaire, déclaration liée), avec deux toggles **documentaires** (exportés, non simulés), « Pré-remplissage de la cible » et « Annule et remplace », désactivés au choix de la cible. **Cible nœud** : question, information ou synthèse en amont du Renvoi (au moins un chemin en mène), question d'un fragment appelé en amont comprise, jamais le Renvoi lui-même (retour pour corriger). La cible est désignée par identifiant : renommer la cible ne la change pas ; supprimer la cible garde le bouton (signalé). Le Renvoi garde ses arêtes sortantes ; « Libellé du bouton Terminer » (multilingue, défaut « Terminer ») : bouton sans cible ni condition affiché à la place de « Suivant » quand le Renvoi est juste avant une fin (toutes ses arêtes sortantes, au moins une, mènent directement à une fin). Aucun bouton de renvoi n'est une référence d'expression. |

### 3.3 Question

Une question comporte :

- un **intitulé** multilingue, interpolable et conditionnable (§3.6) ;
- un **type** (§3.4) ;
- une **clé** (§3.5) ;
- un caractère **obligatoire** ou facultatif, éventuellement conditionné par une expression ;
- facultativement : texte d'aide, placeholder, valeur par défaut (littérale ou expression) ;
- facultativement, l'option **« Ne sais pas »** (EVO-006, tous types sauf structure) ;
- des **contraintes** (§3.7) selon le type.

### 3.4 Types de questions

| Type | Paramètres |
| --- | --- |
| Texte | Court ou long, longueur min/max, motif (expression régulière), suggestions (EVO-016). |
| Date | Bornes min/max, littérales ou calculées (aujourd'hui, une autre réponse, une variable système). |
| Nombre | Réel, entier naturel ou entier relatif. Bornes, nombre de décimales, unité affichée. |
| Choix unique | Liste d'options. Présentation (EVO-031) : « Boutons radio (par défaut) » ou « Liste déroulante ». |
| Choix multiple | Liste d'options, nombre de sélections min et max. |
| Booléen | « Oui / Non » par défaut, ou un jeu de libellés de la bibliothèque. |
| Mail (EVO-007) | Aucun. Contrôle intégré : adresse conforme à la RFC 5322 (`addr-spec`) restreinte par la RFC 5321 (`Mailbox`) : partie locale en `dot-atom` ou entre guillemets, domaine en noms de domaine (labels de 63 caractères au plus, sans tiret en bord) ou littéral IP (`[192.0.2.1]`, `[IPv6:2001:db8::1]`), 64 octets pour la partie locale et 254 caractères au total, ni commentaire ni espace repliable ; ASCII seulement (RFC 6531 / 6532 refusées). Valeur : domaine en minuscules, partie locale telle que saisie. |
| Téléphone (EVO-007) | Pays par défaut (France), pays autorisés (tous par défaut), type de ligne attendu (indifférent, mobile, fixe). Saisie : sélecteur d'indicatif (drapeau, pays, indicatif) et numéro ; espaces, points, tirets, parenthèses acceptés ; un numéro en `+` ou `00` fixe le pays et prime sur le sélecteur. Contrôles intégrés : numéro valide pour le pays (plan de numérotation) et pays autorisé ; type de ligne si exigé. Valeur : E.164 (`+33612345678`), réaffichée au format national à la sortie du champ. |
| Adresse (EVO-007) | Pays par défaut (France), pays autorisés, longueur min/max (5 / 200), indicateur « adresse à vérifier par un service de normalisation » (exporté, jamais exécuté : l'outil n'appelle aucun service). Saisie : sélecteur de pays (masqué si un seul pays est autorisé) et une seule ligne. Contrôles intégrés : au moins une lettre, longueur dans les bornes, ni retour à la ligne ni caractère de contrôle (tous alphabets acceptés) ; en France, un code postal à 5 chiffres. Valeur : la ligne saisie. |
| Civilité (EVO-007) | Choix unique prédéfini, codes fixes : Madame (`MME`), Monsieur (`M`), « Ne se prononce pas » (`NP`, facultative, désactivée par défaut, en dernier). Libellés longs ou courts (« Mme », « M. »), modifiables et multilingues. Pas de « Autre (préciser) », d'option ajoutée ni de source dynamique. Saisie : boutons radio sur une ligne. |
| Structure | Groupe de champs de tous types sauf structure. Chaque champ a sa clé, ses contraintes et sa condition d'affichage. Peut être **répétable** (min/max d'occurrences, ex. plusieurs victimes ou témoins), avec un bouton « Ajouter » pour créer une occurrence et la possibilité d'en supprimer une. Une instance d'une structure de bibliothèque peut masquer certains de ses champs (EVO-009, §3.8). |

**Oui / non / ne sait pas** (EVO-018) : un booléen avec l'option « Ne sais pas » activée. Le type tri-state est supprimé ; un projet qui en contient est converti à l'ouverture, à l'import et au rechargement de la page (migration de format, §6.2).

**Autre (préciser)**, applicable au choix unique, au choix multiple et au booléen : ajoute une option qui ouvre un champ texte. Libellé éditable, précision obligatoire ou facultative. Elle est toujours affichée en dernier.

**Ne sais pas** (EVO-006), applicable à toute question sauf la structure elle-même (ses champs peuvent l'avoir), désactivée par défaut : permet de répondre explicitement « je ne sais pas », distinct de « pas de réponse ». Son libellé (« Ne sais pas » par défaut) se comporte exactement comme celui d'une option : multilingue, interpolé, à variantes, traductions manquantes signalées. Choix unique ou multiple, booléen : dernière option, après « Autre (préciser) », hors de tout groupe. Texte, date, nombre : case à cocher sous le champ ; cochée, le champ est vidé et désactivé ; décochée, il revient vide. Elle est **exclusive** (la cocher décoche les autres options ; cocher une autre option ou saisir la décoche), **satisfait** une question obligatoire, et aucune contrainte (intégrée ou libre) ne s'applique quand elle est cochée. Ce n'est pas une option de la liste : absente de la saisie rapide, non réordonnable, non conditionnable. Réglée dans le panneau de propriétés juste après « Autre (préciser) » (en fin de section du type pour les saisies), ou par la palette (« Activer « Ne sais pas » », sans raccourci par défaut). L'outil n'a pas de table de décision : rien n'y est généré.

**Options d'un choix unique ou multiple** : une suite ordonnée d'**entrées**, affichées strictement dans l'ordre saisi. Chaque entrée est :

- une **option statique** (valeur, libellé multilingue) ;
- ou une **entrée dynamique** (ex-« champ paramétré ») : une référence qui fournit zéro, une ou plusieurs options, déployées **à sa position**, dans l'ordre de la source. Exemples : une réponse précédente (« Bleu » réapparaît dans une liste), une liste d'objets de l'état du système (dates des sinistres de la personne). Pour une liste d'objets, on définit dans le panneau de propriétés l'expression du libellé affiché et celle de la valeur retenue. Plusieurs entrées dynamiques peuvent coexister, à n'importe quelle position. **Source à valeur unique** (EVO-032) : une réponse texte, nombre, date, choix unique, mail, téléphone ou civilité, ou une variable système texte, nombre, date ou énumération (ex. `$sys.ud`, `$nom_amicale`) donne une seule option dont la valeur et le libellé sont cette valeur telle quelle (pour un choix unique : la valeur de l'option choisie, non son libellé) ; vide, non renseignée, « Ne sais pas » ou « Autre » (choix unique) : aucune option.
  La référence peut être suivie d'un **filtre** entre crochets (EVO-031) : `sys.amicales[ud = sys.ud]` ne propose que les éléments pour lesquels le filtre vaut vrai, dans l'ordre de la source ; aucun élément retenu → aucune option, sans erreur. « Libellé affiché » et « Valeur retenue » s'appliquent ensuite à chaque élément retenu ; la condition d'affichage de l'entrée est évaluée d'abord (fausse : aucun élément). Dans un filtre, un nom nu désigne un champ de l'élément, `sys.<nom>` la variable système (jamais un champ `sys` de l'élément) et `$$.<clé>` une réponse. Le champ « Liste (réponse précédente ou variable système) » affiche et édite la source complète, filtre compris ; dans le filtre, l'autocomplétion propose d'abord les champs de l'élément, puis `sys.` et `$$.` ; une erreur de syntaxe est soulignée en rouge. Les options sont recalculées à chaque affichage de la page.

Toute entrée peut être déplacée (boutons du panneau de propriétés ou ordre des lignes de la saisie rapide ; pas de glisser-déposer ni de raccourci dédié, comme pour les options statiques), supprimée, dupliquée et porter une **condition d'affichage** ; une entrée dynamique dont la condition est fausse n'affiche aucune valeur. Une valeur déjà proposée plus haut dans la liste n'est pas répétée.

**Présentation du choix unique** (EVO-031) : liste « Présentation » de la section du choix unique (question ou champ de structure) : « Boutons radio (par défaut) » ou « Liste déroulante ». Absente du choix multiple ; un changement de type depuis le choix unique la supprime, un retour au choix unique remet les boutons radio. En liste déroulante, le wizard affiche la liste native du navigateur (fermée, entrée vide tant que rien n'est choisi : réponse vide) qui propose, dans l'ordre, les options statiques et dynamiques (filtre appliqué) dans l'ordre de saisie, chaque groupe visible en intertitre non sélectionnable au-dessus de ses options (un groupe sans option visible n'apparaît pas), puis « Autre (préciser) » précédée d'un trait dès qu'une entrée la précède, puis « Ne sais pas ». Choisir « Autre (préciser) » affiche la précision juste sous la liste (règles habituelles) ; choisir ensuite une autre entrée la masque et la retire des réponses. Sans option visible : seulement « Autre (préciser) » si elle est activée, sinon l'entrée vide. Valeurs, contrôles et expressions identiques aux boutons radio. Logigramme : icône de liste déroulante (info-bulle « Liste déroulante ») sur le nœud de la question, ou sur la ligne du champ dans l'aperçu de la structure.

**Groupes d'options** (EVO-003) : les entrées peuvent être regroupées sous des intitulés de groupe. Le libellé d'un groupe se comporte exactement comme celui d'une option (multilingue, interpolation, variantes conditionnelles). Un groupe a en plus un **code** facultatif et une **condition d'affichage** facultative. Il contient des options statiques et des entrées dynamiques (pas de groupe dans un groupe). Les entrées placées avant le premier groupe n'appartiennent à aucun groupe. Un groupe dont la condition est fausse, ou dont aucune option n'est visible, n'est pas affiché. Une valeur est unique dans son groupe mais peut se répéter d'un groupe à l'autre : la réponse identifie l'option **et** son groupe. L'identifiant d'un groupe est son code s'il est défini, sinon son libellé dans la langue par défaut ; il est unique dans la question, et `AUTRE` est réservé. « Autre (préciser) » reste en dernier, hors de tout groupe. Dans la prévisualisation, chaque groupe est une section titrée ; si au moins un groupe est affiché, « Autre (préciser) » est séparée du dernier groupe par un trait, alignée sur les titres de groupe et hors de toute section (EVO-017, rendu seul ; sans groupe, rendu inchangé) ; dans le panneau de propriétés, chaque groupe a sa ligne de paramétrage (libellé, code, condition, traductions) juste avant celles de ses options ; monter ou descendre un groupe déplace ses options, le supprimer supprime ses options.

Saisie rapide (§4.3) : `# Libellé` ouvre un groupe (la ligne ne contient que le libellé) ; `* option` ou `- option` ajoute une option au groupe courant (une ligne sans puce reste acceptée) ; les lignes vides sont ignorées ; `\#`, `\*`, `\-` écrivent une option qui commence par ce caractère. Une ligne `$<référence>` (ex. `$sys.sinistres`, `$couleur_preferee`) crée une entrée dynamique ; toute autre ligne crée une option statique (une option qui commence par `$` s'écrit `\$…`). Une référence inconnue ou mal écrite est signalée par les vérifications (§4.6).

**Suggestions** (EVO-016), réservées au texte (question ou champ de structure ; pas aux nombres, dates, choix), désactivées par défaut : la case « Suggestions » du panneau de propriétés fait apparaître le champ « Expression des suggestions » (même aide à la saisie et même validation que les autres expressions) ; décochée, l'expression est masquée, ni utilisée ni exportée. L'expression renvoie une **liste** (§3.6) de textes proposés pendant la saisie (comportement « suggestbox ») : dans la prévisualisation, liste déroulante à la prise de focus, filtrée à la frappe (« contient », casse ignorée), choix à la souris ou au clavier (flèches, Entrée ; Échap ferme), **saisie libre toujours possible**. Les suggestions sont recalculées à l'affichage de l'étape avec les réponses courantes ; aucune suggestion → le champ se comporte comme un texte simple. La réponse reste le texte saisi (aucune contrainte d'appartenance à la liste) ; obligatoire, longueurs, motif et contraintes s'appliquent à l'identique ; les autres expressions qui référencent le champ lisent ce texte. Dans le logigramme, le nœud porte une petite icône de liste.

**Mail, téléphone, adresse, civilité** (EVO-007) : utilisables comme question et comme champ de structure. Les espaces de début et de fin de saisie sont retirés avant contrôle ; une saisie invalide est conservée telle quelle pour être corrigée. Une question facultative laissée vide n'est pas contrôlée. Obligatoire, contraintes libres, conditions d'affichage et « Ne sais pas » s'appliquent comme aux autres types. Dans le logigramme, le nœud affiche une icône du type, et pour le téléphone et l'adresse le pays par défaut s'il n'est pas la France et le type de ligne exigé. Dans la prévisualisation, les contrôles s'appliquent à la sortie du champ et à la validation de la page ; le panneau de débogage montre la valeur normalisée et le pays.

Le booléen n'a pas d'entrées : leurs libellés viennent du jeu de libellés (EVO-001, arbitrage A).

### 3.5 Clés et références (proposition)

Réponse à ta question ouverte. Chaque question a deux identifiants :

- un **id technique** immuable, généré, invisible à l'usage. Il sert au lien avec la mise en page et à la stabilité des références ;
- une **clé lisible** en snake\_case, proposée automatiquement à partir de l'intitulé (« Date du sinistre » → `date_sinistre`) et modifiable. C'est elle qu'on lit et qu'on écrit partout.

Le **renommage d'une clé est propagé** automatiquement à toutes les expressions qui l'utilisent. On peut donc choisir une clé parlante sans craindre de casser le questionnaire. Dans le JSON, les expressions sont écrites avec les clés lisibles : c'est ce qui les rend compréhensibles par l'IA de l'équipe de dev.

Portée et espaces de noms :

| Écriture | Désigne |
| --- | --- |
| `date_sinistre` | Réponse à une question du questionnaire courant. |
| `victime.nom` | Sous-champ d'une structure. |
| `temoins[0].nom`, `count(temoins)` | Occurrences d'une structure répétable. |
| `ma_question.groupe` | Groupe de la sélection d'un choix unique ou multiple (EVO-003) : code du groupe, sinon son libellé (langue par défaut) ; `AUTRE` pour « Autre (préciser) » ; vide hors groupe. Choix multiple : liste des groupes des options sélectionnées, dans l'ordre des valeurs. `groupe` est un mot réservé (aucune clé ne peut s'appeler `groupe`). |
| `ma_question.nsp` | « Ne sais pas » choisie (EVO-006) : `true` si oui, `false` sinon (jamais vide). `ma_question` est alors vide (absent ; liste vide pour un choix multiple), comme une question sans réponse ; `ma_question.groupe` vaut le code réservé `NSP`. Connu seulement sur une question dont l'option est activée (aussi `alias.cle.nsp`, `structure.champ.nsp`). `nsp` est un mot réservé. |
| `ma_question.pays` | Pays d'un téléphone ou d'une adresse (EVO-007) : code ISO 3166-1 alpha-2 (`FR`, `BE`), rangé à côté de la réponse ; vide si non répondu. Aussi `alias.cle.pays`, `structure.champ.pays`. Inconnu sur les autres types ; un champ de structure nommé `pays` reste désigné par `structure.pays` (`pays` n'est pas réservé). |
| `sys.profil` | Variable de l'état du système. |
| `ident.date_naissance` | Question d'un fragment appelé avec l'alias `ident`, vue depuis l'appelant (EVO-008). À l'intérieur du fragment, sa clé s'écrit sans préfixe. Fragment appelé par un fragment : `ident.adresse.ville` depuis l'appelant extérieur. |

Unicité : une clé (ou un alias) est unique dans son questionnaire, et unique dans son fragment pour les questions d'un fragment. Deux appels du même fragment ont deux alias distincts, donc des réponses distinctes (`assure.nom`, `conjoint.nom`).

### 3.6 Conditions et expressions

- Une condition est une expression booléenne qui combine des réponses et des variables système.
- Opérateurs attendus : égalité, comparaisons numériques et de dates, ET / OU / NON, « contient » (choix multiple, listes), « est renseigné », dénombrement (nombre d'éléments cochés, nombre d'occurrences), accès aux sous-champs, filtrage d'une liste d'objets.
- Les expressions s'écrivent **en texte**, avec autocomplétion des clés et des variables, coloration et validation en direct. Pas de constructeur visuel : l'utilisateur est seul et à l'aise avec une syntaxe.
- **Expressions renvoyant une liste** (EVO-016, suggestions d'un champ texte) : même syntaxe que les autres expressions — réponse d'un choix multiple (liste de ses **valeurs**, chacune proposée par le **libellé** de son option dans la langue courante — c'est ce libellé qui est inséré ; une valeur qui n'est pas celle d'une option d'un choix référencé reste telle quelle ; le choix référencé est la question de cette clé dans le questionnaire ou le fragment courant, sinon dans la bibliothèque ; la valeur `other` d'« Autre (préciser) » est écartée comme dans une entrée dynamique, la précision s'ajoute par `$append(cle, cle_other)`), variable système de type liste, champ d'une liste d'objets (`sys.sinistres.nature`), littéral (`["a", "b"]`). Valeur unique → liste d'un élément ; vide ou non renseignée → liste vide ; nombres et dates → texte (règle de l'interpolation) ; doublons supprimés, ordre conservé. Seules les questions situées avant le champ et les variables système sont permises (une question après est signalée, §4.6).
- **Libellés des variables système** (EVO-005) : l'autocomplétion affiche le libellé d'une variable (ou d'un champ de liste d'objets) à côté de sa clé, et sa recherche porte sur la clé **et** sur le libellé (taper « connecté » propose `sys.profil` libellée « Profil connecté » ; casse et accents ignorés) ; choisir la proposition insère la clé. Le survol d'une référence `sys.…` dans un éditeur d'expression affiche son libellé (et sa description) ; rien dans une chaîne littérale (`"sys.profil"`). Le libellé ne s'écrit jamais dans une expression : on écrit toujours la clé.
- **Libellés** (intitulé, aide, texte d'information, option, message de fin) : interpolation de valeurs (`Quelle est la date de naissance de {victime.prenom} ?`) et variantes conditionnelles (texte A si condition, sinon texte B).

### 3.7 Contraintes

- Chaque contrainte associe une **règle** et un **message d'erreur facultatif**, multilingue. Sans message, un message par défaut est généré.
- Les bornes peuvent être littérales ou des expressions : date postérieure à aujourd'hui, antérieure à une autre réponse ou à une variable système, etc.
- Une contrainte libre, sous forme d'expression booléenne, couvre les règles croisées entre plusieurs réponses.
- **Contrôles intégrés** (EVO-007) des types mail, téléphone, adresse et civilité : ce ne sont pas des contraintes à écrire. Chacun a un message par défaut, multilingue et surchargeable comme les autres : `email` (« Adresse mail invalide. »), `phone` (« Numéro de téléphone invalide. », aussi pour un pays non autorisé), `lineType` (« Numéro mobile attendu. » / « Numéro fixe attendu. »), `address` (« Adresse invalide : une ligne de 5–200 caractères, avec au moins une lettre. »), `postalCode` (« Code postal manquant. »), et pour la civilité `option` (code non proposé, par exemple dans une donnée importée).

### 3.8 Bibliothèque et fragments

- Une seule bibliothèque par projet. Elle contient des questions, des fragments et des jeux de libellés.
- Un questionnaire utilise un élément de bibliothèque **par référence** : une modification dans la bibliothèque s'applique partout. L'utilisateur reste garant de la cohérence. Le libellé est surchargeable localement, ex. « Date du sinistre » reformulée en « Date du décès » : la question, sa clé et son sens restent ceux de la bibliothèque, seule la formulation est adaptée.
- **Copier dans la bibliothèque** (EVO-009) : bouton du panneau de propriétés (et palette) sur une question locale ; absent sur une instance de bibliothèque. La définition complète (intitulé, type, aide, options et groupes, champs d'une structure, contraintes, messages, description) est copiée en bibliothèque ; le nœud devient une instance de cette question, **même id, même place, mêmes arêtes et conditions**. L'instance est désignée par la clé de la définition : la clé est conservée, les expressions qui référençaient la question restent inchangées. Si la clé existe déjà dans la bibliothèque, un dialogue demande une autre clé (libre dans la bibliothèque et dans le graphe) : la copie est bloquée tant qu'elle n'est pas valide ; la question est alors renommée, les références réécrites (renommage propagé, §3.5) et la liste des expressions réécrites affichée. Annulable en un pas.
- **Caractère obligatoire surchargé** (EVO-012) : là où une question est **utilisée**, son caractère obligatoire prend une valeur parmi **Hérité** (par défaut), **Obligatoire**, **Facultatif**, sans toucher à sa définition : sur une question de bibliothèque utilisée dans un questionnaire ou un fragment ; et, dans l'appelant d'un fragment (questionnaire ou fragment qui l'inclut), sur chacune des questions de ce fragment (locales ou de bibliothèque, fragments inclus compris), désignée par le chemin des identifiants de ses nœuds. Le **niveau le plus proche de l'utilisation l'emporte** : surcharge de l'appelant le plus externe, puis des niveaux d'inclusion intérieurs, puis de la question de bibliothèque utilisée dans le fragment, puis la définition. « Hérité » suit les modifications ultérieures de la bibliothèque ou du fragment ; une surcharge explicite reste figée, même égale à la valeur héritée au moment où elle est posée, et remplace aussi un « obligatoire si » de la définition. Seul le caractère obligatoire est surchargé (libellé : voir ci-dessus ; type, options et contraintes restent ceux de la définition). Une surcharge dont la question a disparu est conservée et ignorée, sans signalement. Panneau de propriétés : sélecteur « Caractère obligatoire » (« Hérité (Obligatoire|Facultatif, provenance) » : bibliothèque ou fragment, désigné par son titre ou, à défaut, sa clé ; « Obligatoire », « Facultatif ») sur une question de bibliothèque utilisée, avec la valeur effective et sa provenance affichées sous le sélecteur ; sur un nœud fragment, la liste de ses questions avec ce même sélecteur, les surchargées marquées « Surchargé » ; « Revenir à la valeur héritée » (bouton, palette) supprime la surcharge (toutes celles de l'appel sur un nœud fragment). La bibliothèque affiche toujours la définition.
- **Champs masqués** (EVO-009) : sur une instance d'une structure de bibliothèque, chaque champ a une case « affiché » (panneau de propriétés). Par défaut tous sont affichés ; le dernier champ affiché ne peut pas être décoché. On mémorise les champs **masqués** : un champ ajouté plus tard en bibliothèque apparaît affiché ; un champ masqué supprimé (ou devenu inconnu) est ignoré ; renommer un champ en bibliothèque suit dans le masquage. L'ordre reste celui de la bibliothèque. Le masquage ne modifie ni la définition ni les autres instances. Un champ masqué n'est ni présenté ni exigé, même obligatoire (le masquage l'emporte). Masquer un champ référencé par une expression du même graphe (dans un fragment, aussi par une expression `alias.cle.champ` de ses appelants) affiche un avertissement listant ces expressions ; la vérification « champ masqué » (§4.6) le signale ensuite.
- Un **fragment** (EVO-008) est un morceau de parcours qui s'édite **exactement comme un questionnaire** (même logigramme, mêmes raccourcis, même panneau de propriétés), dans son propre onglet, avec un bandeau qui indique qu'il s'agit d'un fragment et le nombre de ses appelants. Il peut contenir tous les types de nœuds **sauf le départ et la fin** (« Définir comme départ » et « Nouvelle fin » y sont indisponibles). Entrée et sorties : §3.1. C'est le questionnaire appelant qui décide où le parcours commence et se termine.
- Dans l'appelant, le fragment apparaît comme **un seul nœud** (le « nœud fragment ») ; ses arêtes sortantes reprennent le parcours après lui. Il est dépliable en lecture seule. Le départ d'un questionnaire peut être posé sur lui (fragment en première position).
- Un même fragment peut être appelé plusieurs fois dans un questionnaire et dans plusieurs questionnaires, chaque fois avec un **alias** unique dans l'appelant (refusé s'il est déjà pris) qui préfixe ses clés. Une modification du fragment s'applique à tous ses appelants.
- **Ouvrir l'objet lié depuis son badge** (EVO-013) : un double-clic sur le badge « référence bibliothèque » (« bib. ») d'une question de bibliothèque ou d'un nœud fragment ouvre l'objet lié, désigné par la référence du nœud (`ref`) : une question dans l'onglet Bibliothèque, sélectionnée (liste déroulée jusqu'à elle) et affichée ; un fragment dans son onglet (§3.8). Le badge capte ce double-clic : ni édition de l'intitulé du nœud, ni zoom du logigramme ; le simple clic reste celui du nœud. Infobulle « Double-clic pour ouvrir dans la bibliothèque ». Pas de retour automatique ; l'onglet du questionnaire et ses modifications non enregistrées sont conservés. Objet introuvable (lien rompu) : message « Objet de bibliothèque introuvable », aucune navigation.
- **Dupliquer** une question ou un fragment de la bibliothèque (EVO-010) : copie indépendante, sans appelant (§4.3) ; elle garde sa version et est provisoire (EVO-022).
- **Version et statut** (EVO-022) : chaque question et chaque fragment de la bibliothèque porte une **version** (texte libre géré à la main, sans contrôle de format ni comparaison ; convention recommandée `X.Y.Z` ; vide tant que l'élément est provisoire, si on veut) et un statut **Provisoire** (par défaut) ou **Validé**. En tête de la question (onglet Bibliothèque) ou dans le bandeau du fragment : champ « Version », indicateur de statut, bouton « Valider » / « Dévalider » (commandes `library.validate` / `library.unvalidate`, palette, sans confirmation), et la liste des questionnaires qui l'utilisent (directement ou par un fragment, récursivement ; les validés marqués). Valider est refusé si la version est vide (message). Un élément validé a sa **version figée** (champ grisé, infobulle « Désactiver la validation pour modifier la version ») ; son contenu reste modifiable (§3.10, éléments partagés). Dévalider rend la version modifiable sans obliger à la changer. Les jeux de libellés ne sont pas versionnés.
- **Éléments inutilisés** (EVO-028) : un élément de bibliothèque est **inutilisé** quand aucun autre élément du projet ne le référence directement : question qu'aucun questionnaire ni fragment ne référence, fragment qu'aucun questionnaire ni fragment n'appelle (un fragment qui s'appelle lui-même est utilisé, comme pour l'avertissement « Fragment inutilisé »), jeu de libellés qu'aucune question booléenne (locale, de bibliothèque, champ de structure) n'utilise. Seul l'usage direct compte (un élément utilisé par un fragment lui-même inutilisé est utilisé) ; le statut validé ou provisoire n'intervient pas. Dans l'onglet Bibliothèque, un élément inutilisé porte un indicateur ambre (couleur des avertissements) dont l'infobulle explique, selon le type : « Inutilisée : aucun questionnaire ni fragment ne l'utilise. » (question), « Inutilisé : aucun questionnaire ni fragment ne l'appelle. » (fragment), « Inutilisé : aucune question booléenne ne l'utilise. » (jeu de libellés, sur sa carte). Le titre de chaque rubrique de la liste (Jeux de libellés, Questions, Fragments) est suivi du nombre de ses éléments inutilisés (« (1 inutilisée) ») ; l'onglet « Bibliothèque » et l'item « Bibliothèque » du menu « Outils », ainsi que le bouton « Outils » tant que l'onglet est fermé (EVO-030), portent une pastille ambre du nombre total. Sans élément inutilisé, ni compteur ni pastille. Indicateurs et compteurs suivent aussitôt toute modification du projet (insertion, suppression, collage, annuler, rétablir, ouverture). « Utilisé dans » / « Utilisé nulle part. » d'une question et l'avertissement « Fragment inutilisé » sont inchangés.
- **Commentaires de révision** (EVO-011) : une question d'un fragment ou une question réutilisable se commente dans l'objet lui-même ; ses commentaires ne sont pas visibles depuis les questionnaires qui l'utilisent (§4.7).
- **Imbrication** : un fragment peut appeler un autre fragment ; un **cycle d'appels** (A appelle B qui appelle A, ou A s'appelle lui-même) est refusé à l'insertion et signalé.
- Les expressions d'un fragment accèdent librement à ses propres questions, à celles de l'appelant (par leur clé : ce sont ses **clés attendues de l'appelant**) et à l'état du système. En cas de clé identique, la question du fragment prime. Comme un même fragment peut être appelé par plusieurs questionnaires, ses références sont vérifiées chez chacun d'eux : une clé attendue absente est signalée **dans cet appelant**, sans bloquer (§4.6).
- **Fragment ou bloc** : le fragment remplace le bloc des versions antérieures (un seul concept). À l'ouverture d'un projet antérieur, chaque bloc devient un fragment (son départ devient l'entrée explicite seulement s'il n'est pas l'unique nœud sans arête entrante), ses sorties nommées sont conservées et chaque instance devient un nœud fragment.

### 3.9 Internationalisation

- Le projet déclare ses langues et une langue par défaut.
- Tout texte destiné à l'utilisateur final est multilingue : intitulés, options, aides, messages, pages.
- L'éditeur signale les traductions manquantes. La prévisualisation permet de changer de langue.
- Civilité (EVO-007) : libellés par défaut fournis en français et en anglais ; dans les autres langues du projet, ils sont signalés comme traductions manquantes. L'interpolation d'une civilité (`{civilite} {nom}`) affiche son libellé dans la langue courante, celle d'un téléphone son format international lisible (`+33 6 12 34 56 78`) ; pour les autres types (choix unique compris), la valeur. Le type retenu est celui de la question de cette clé dans le questionnaire ou le fragment courant, sinon dans la bibliothèque. Noms de pays : fournis par le navigateur (`Intl.DisplayNames`) dans la langue affichée, sans donnée embarquée.
- L'interface de l'outil lui-même est aussi internationalisable (français par défaut).

### 3.10 Validation d'un formulaire (EVO-015)

- Un questionnaire (formulaire) est **non validé** (par défaut) ou **validé** : relu et approuvé par les métiers, livrable aux développeurs. L'état porte sur un questionnaire, indépendamment des autres.
- **Valider le formulaire** (bouton de la barre du logigramme, palette) le passe à l'état validé et note la date. **Dévalider** (même place, palette) le repasse à l'état non validé après confirmation ; refuser la confirmation le laisse validé. Seule l'action possible selon l'état est proposée.
- **Lecture seule** : un formulaire validé ne peut plus être modifié, quel que soit le moyen (panneau de propriétés, logigramme, raccourcis, palette, glisser-déposer, collage, import d'un fichier unitaire, mise en page automatique, annuler / rétablir) : questions, réponses, propriétés, expressions, nœuds et arêtes (création, liaison, déplacement, suppression, rang), départ, titre, clé, description. Le verrou est appliqué au niveau du modèle : une modification qui changerait un formulaire validé est refusée en bloc et un message l'indique. Sa disparition (suppression, EVO-027, ou annuler / rétablir qui la refait) n'est pas une modification.
- **Consultation** inchangée : navigation, sélection, lecture des propriétés, prévisualisation, export, copie de nœuds vers un autre formulaire, duplication du formulaire (la copie n'est pas validée).
- **Commentaires de révision** (§4.7) : hors verrou, ils restent éditables et déplaçables.
- **Éléments partagés** : la bibliothèque et le dictionnaire de l'état du système restent modifiables ; leurs modifications s'appliquent par référence (§3.8). Une modification qui réécrirait un formulaire validé (renommage propagé d'une clé ou d'une variable qu'il utilise) est refusée en bloc.
- **Version** (EVO-022) : champ « Version » (texte libre, convention `X.Y.Z`) et indicateur « Validé » / « Provisoire » en tête du panneau de propriétés du questionnaire. Valider est refusé si la version est vide (message « Validation impossible ») ; un formulaire validé d'un projet antérieur, sans version, le reste. La version fait partie du contenu verrouillé : grisée tant que le formulaire est validé (infobulle « Désactiver la validation pour modifier la version ») ; dévalider puis revalider sans la changer est permis.
- **Versions de référence** (EVO-022) : à chaque validation, l'outil mémorise la version et le statut de chaque élément de bibliothèque utilisé (directement ou par un fragment, récursivement) ; dévalider les retire, revalider les relève à nouveau. Si un élément utilisé par un formulaire validé a une version différente de sa version de référence (élément sans référence : référence vide), une **alerte non bloquante** « Éléments de bibliothèque modifiés depuis la validation » liste « <élément> : ancienne → nouvelle version » en haut à gauche de son logigramme ; elle disparaît à la revalidation. Valider un formulaire qui utilise un élément provisoire affiche une alerte non bloquante qui les liste.
- **Annuler / rétablir** : valider et dévalider sont des points de l'historique du questionnaire ; annuler la validation le dévalide. Aucune annulation ne modifie le contenu d'un formulaire validé.
- **Affichage** : marqueur « Validé » (icône et badge) sur l'onglet du formulaire (l'item du menu « Questionnaire » n'en porte pas, EVO-030) et en surimpression en haut à gauche du logigramme ; le logigramme ne permet plus ni de déplacer, ni de relier, ni de déposer, ni d'éditer en place ; les champs du panneau de propriétés sont en lecture seule. Un formulaire non validé s'affiche comme avant.

## 4. IHM et ergonomie

Objectif : pas de clicodrome. Chaque action courante doit se faire au clavier ou en un geste, sans quitter le logigramme.

### 4.1 Structure de l'écran

- **Barre de projet** (EVO-030) : `[Q] [Nom du projet] [indicateur d'export]  Fichier ▾  Questionnaire ▾  …  Outils ▾  [langue du contenu] [langue de l'interface] [Palette Ctrl+K]`. Tout ce qui ouvre ou crée passe par ses trois menus, sans bouton isolé (ni Nouveau projet, ni Ouvrir / importer…, ni Exporter, ni Exporter les fichiers unitaires, ni engrenage Paramètres) :
  - **Fichier** : « Nouveau » (commande « Nouveau questionnaire »), « Nouveau projet », « Importer » (« Ouvrir / importer… » : projet, questionnaire, bibliothèque), « Exporter le bundle » (« Exporter »), « Exporter les fichiers unitaires », dans cet ordre. Ni ce menu ni aucune commande ne propose d'ouvrir l'exemple (EVO-026) : on l'ouvre comme tout autre projet avec « Importer ».
  - **Questionnaire** : un item par questionnaire du projet, ouvert ou fermé, dans l'ordre du projet, qui affiche seulement son titre (langue du contenu, sinon langue par défaut, sinon clé), sans marqueur. Le choisir rouvre l'onglet d'un questionnaire fermé ou active celui d'un questionnaire ouvert (jamais un second onglet). Clic droit sur un item : « Dupliquer », « Supprimer », comme sur l'onglet. Le menu reflète créations, duplications, suppressions et renommages à son ouverture.
  - **Outils** (à droite, avant les sélecteurs de langue) : « Bibliothèque », « État du système », « Commentaires », « Paramètres », dans cet ordre ; un item ouvre l'onglet de la vue, ou l'active s'il est ouvert. Éléments de bibliothèque inutilisés (§3.8) : pastille de leur nombre sur l'item « Bibliothèque », et sur le bouton « Outils » tant que l'onglet Bibliothèque n'est pas ouvert.
  - Les menus s'ouvrent et se parcourent au clavier (Entrée ou Espace pour ouvrir, flèches pour parcourir, Échap pour fermer) ; leurs libellés et ceux de leurs items fixes suivent la langue de l'interface. Le catalogue de commandes, la palette et les raccourcis sont inchangés ; le bouton « Palette de commandes » reste.
- **Bande d'onglets** (EVO-030) : ne contient que des onglets ouverts — questionnaires (plusieurs en même temps), fragments, vues outils (Bibliothèque, État du système, Paramètres, Commentaires) ; ni bouton « + », ni bouton de réouverture d'un questionnaire fermé, ni lien vers une vue outil. L'onglet d'un formulaire validé porte le marqueur « Validé » (§3.10), celui d'un fragment son icône, celui de la Bibliothèque la pastille des éléments inutilisés ; croix de fermeture, clic droit « Dupliquer » / « Supprimer » (questionnaire), « Dupliquer » (fragment). On passe de l'un à l'autre par onglet ou par raccourci (« Onglet suivant » / « Onglet précédent » : parcours circulaire des seuls onglets de la bande). Quand les onglets dépassent la largeur de la bande, elle défile horizontalement (molette), sans déborder de la fenêtre ; une flèche au bord où des onglets sont cachés la fait défiler de ce côté (aucune flèche quand tout tient) ; l'onglet qui devient actif (clic, menu, commande, raccourci) est amené entièrement dans la vue.
- **Vue côte à côte** (souhaitable) : deux questionnaires affichés en parallèle pour comparer.
- Dans un onglet de questionnaire, deux sous-onglets : **Logigramme** et **Prévisualisation**.
- Le logigramme est divisé en deux zones : à gauche le graphe, à droite le **panneau de propriétés** de l'objet sélectionné (question, arête, nœud fragment, champ de structure, page). Un panneau « Problèmes », repliable, liste les avertissements (§4.6).
- **Barre du logigramme** : mise en page automatique, ajuster la vue, **exporter le logigramme en image** (§6.4), exporter l'inventaire RGPD (§6.5), afficher / masquer les commentaires de révision (§4.7), valider / dévalider le formulaire (§3.10).
- **Page des commentaires** (EVO-011) : onglet « Commentaires » (§4.7), ouvert par « Outils > Commentaires ».

### 4.2 Représentation des nœuds

Une question est un rectangle : intitulé en gras en haut, clé en discret, puis un aperçu du type, aligné à gauche.

| Type | Aperçu |
| --- | --- |
| Booléen | Les libellés (« Oui / Non »). |
| Texte | `<texte>`, ou `<texte long>`. |
| Date | `<date>`. |
| Nombre | `<entier naturel>`, `<réel>`, etc. |
| Choix unique | Options avec boutons radio, tronquées par « … » si trop longues ; en liste déroulante (EVO-031), icône de liste déroulante sur le nœud (sur la ligne du champ pour un champ de structure), info-bulle « Liste déroulante ». |
| Choix multiple | Options avec cases à cocher, tronquées par « … ». |
| Groupe d'options (choix) | Intitulé du groupe en gras, ses options dessous ; même troncature « … ». |
| Entrée dynamique (choix) | La référence affichée **à sa position** parmi les options, ex. `<sys.sinistres : date>` ou `<couleur_preferee>`. |
| Structure | Miniature des champs, tronquée par « … ». Mention « × n » si répétable. |
| « Ne sais pas » (EVO-006) | Choix, booléen : son libellé en italique, en dernier. Texte, date, nombre : « + Ne sais pas » en italique après l'aperçu du type. |

Badges discrets : obligatoire, « Autre », condition, référence bibliothèque (« bib. », double-clic : ouvrir l'objet lié, EVO-013, §3.8), traduction manquante, nombre de champs affichés d'une instance de structure dont des champs sont masqués (« 3 / 7 champs », EVO-009), « surch. » sur une question de bibliothèque dont le caractère obligatoire est surchargé ou sur un nœud fragment qui surcharge celui d'au moins une de ses questions (EVO-012). Le badge obligatoire montre la valeur effective du graphe affiché. Les autres nœuds (fragment, information, synthèse, fin, Renvoi) ont chacun une forme distincte.

**Nœud Renvoi** (EVO-024) : forme propre (bordure rose épaisse à gauche) ; titre, texte, puis, dans l'ordre, chaque bouton avec son libellé et le nom de sa cible (clé, `alias.cle`, titre d'une page ou d'un questionnaire), une icône par toggle activé et une icône quand il a une condition d'affichage. Aucun lien n'est tracé vers les cibles. Panneau de propriétés : titre, texte, liste des boutons (libellé, cible choisie dans une liste fermée des cibles autorisées, toggles pour une cible questionnaire, condition d'affichage avec l'éditeur d'expression ; ajouter, monter / descendre, supprimer ; aucun choix de type), libellé du bouton Terminer.

**Nœud fragment** (EVO-008) : rectangle ambre en pointillés ; nom du fragment, alias, badge « référence bibliothèque » (« bib. »), nombre de questions (fragments appelés compris), bouton « Ouvrir le fragment » ; dépliable en lecture seule. Le départ d'un questionnaire porte le badge « Départ » ; dans un fragment, son entrée porte le badge « Entrée ». Panneau de propriétés du nœud fragment : fragment référencé, alias, liste des sorties du fragment, clés attendues de l'appelant (celles qu'il ne fournit pas sont marquées « absente »), caractère obligatoire de ses questions (EVO-012, §3.8). Les arêtes affichent leur condition en abrégé et leur rang si plusieurs sortent d'un nœud.

**Libellé d'arête** (EVO-005) : saisi dans le panneau de propriétés de l'arête, au-dessus de la condition. Avec libellé, l'arête affiche le libellé **à la place** de la condition (rang et nom de sortie nommée conservés), y compris pour une arête seule sans condition ; tronqué par « … » s'il dépasse la largeur de l'étiquette. Le survol de l'étiquette affiche le libellé complet et la condition telle que l'étiquette l'afficherait sans libellé (« ? » si elle est encore vide, « sinon » si elle n'en a pas parmi plusieurs sorties, rien pour une arête seule sans condition). Sans libellé, affichage inchangé. L'export en image (§6.4) montre l'étiquette telle qu'affichée. Saisie et effacement sont annulables.

### 4.3 Édition rapide

- **Création chaînée** : depuis le nœud sélectionné, un raccourci crée une nouvelle question reliée à la suite et ouvre directement la saisie de l'intitulé. Un second raccourci crée une branche (arête conditionnée) avec focus sur la condition.
- **Type au clavier** : un raccourci par type, appliqué au nœud sélectionné.
- **Édition en place** de l'intitulé (double-clic ou Entrée) ; la clé est dérivée automatiquement.
- **Saisie rapide des options** : une option par ligne, collage multi-lignes accepté ; `# Libellé` ouvre un groupe, `* ` ou `- ` en tête est une puce facultative (§3.4).
- **Palette de commandes** (Ctrl+K) : toutes les actions, la recherche de nœud par clé ou intitulé, l'insertion depuis la bibliothèque (questions et fragments ; dans un fragment, les fragments qui créeraient un cycle d'appels ne sont pas proposés).
- **Glisser depuis la bibliothèque** : panneau latéral filtrable (questionnaire et fragment).
- **Fragment** (EVO-008) : création depuis la bibliothèque (« Nouveau fragment ») ou par extraction d'une sélection d'un questionnaire ; ouverture dans un onglet ; insertion par la palette, le raccourci d'insertion (I) ou le glisser.
- **Mise en page automatique** à la demande, positions manuelles conservées sinon. Environ 30 nœuds par questionnaire.
- **Annuler / rétablir** illimité, par questionnaire (exception : suppression d'un questionnaire, annulable depuis tout onglet juste après, §4.3).
- **Copier-coller de nœuds** (EVO-010) : copier (Ctrl+C, menu contextuel) les nœuds sélectionnés, de tout type, avec les arêtes internes à la sélection (conditions, rang) ; coller (Ctrl+V, menu contextuel) dans l'onglet actif, questionnaire ou fragment, au pointeur (décalé de l'original si le pointeur est hors du logigramme), disposition relative conservée, nœuds non raccordés et sélectionnés ; un collage s'annule en un pas. Presse-papiers interne au projet ouvert ; aucun lien entre copie et original. Nouveaux identifiants ; une clé ou un alias pris dans la cible est suffixé (`_2`, `_3`…) et les références **internes à la sélection** sont réécrites (conditions, contraintes, libellés, entrées dynamiques) ; les références hors sélection sont conservées (signalées par les vérifications si absentes). Une instance (question ou fragment de bibliothèque) reste une référence au même élément. Le départ est un rôle : il n'est pas collé (la cible garde le sien ; un questionnaire vide prend le nœud qui était le départ dans la copie, à défaut le premier nœud collé). Dans un fragment, les fins et les nœuds Renvoi sont écartés (et leurs arêtes), ainsi qu'une instance qui créerait un cycle d'appels ; dans un questionnaire, les sorties nommées sont écartées ; un message liste ce qui est écarté. Boutons de renvoi (EVO-024) : copiés avec leur nœud ; une cible nœud copiée dans la même sélection est remplacée par sa copie, sinon la cible d'origine est conservée. Hors périmètre : couper, copie entre projets.
- **Dupliquer un questionnaire** (menu contextuel de son onglet ou de son item du menu « Questionnaire », palette) ou **un élément de la bibliothèque** (question, fragment : menu contextuel de la liste, de l'onglet d'un fragment, palette) (EVO-010) : copie complète placée juste après l'original, « Copie de <nom> » (puis « Copie 2 de… »), nouvel identifiant, clé unique, ouverte en édition. Les références qu'elle contient restent des références (pas de copie en cascade) ; la copie n'a aucun appelant. Les cibles nœud des boutons de renvoi d'un questionnaire dupliqué visent les nœuds de la copie (EVO-024).
- **Supprimer un questionnaire** (EVO-027) : menu contextuel de son onglet ou de son item du menu « Questionnaire » (« Supprimer », à côté de « Dupliquer » ; EVO-030), palette « Supprimer le questionnaire » (questionnaire actif), bouton « Supprimer » de Propriétés du questionnaire (actif même pour un formulaire validé, sans dévalidation préalable). Confirmation qui cite le titre, puis, seulement si le compte n'est pas nul : « Il est validé. », le nombre de commentaires de révision supprimés avec lui, le nombre de boutons de renvoi d'autres questionnaires qui le ciblent. Confirmé : questionnaire, mise en page et commentaires retirés du projet (onglets, menu « Questionnaire », palette, exports) ; bibliothèque inchangée ; s'il était l'onglet actif, l'onglet précédent devient actif (le suivant s'il était le premier, Bibliothèque s'il ne reste aucun onglet) ; sinon, s'il ne reste aucun questionnaire, la Bibliothèque s'active ; la vue côte à côte qui l'affichait se ferme ; les boutons de renvoi qui le ciblaient sont conservés et signalés « cible introuvable », un fragment qu'il était seul à appeler « Fragment inutilisé » (§4.6). **Annuler juste après** (aucune autre modification, annulation ou rétablissement effectif entre-temps), quel que soit l'onglet affiché, restaure le questionnaire à son rang, ses commentaires, son historique propre et son onglet (à sa place, actif s'il l'était ; un questionnaire fermé reste fermé) ; « Rétablir » juste après refait la suppression, de même. Passé ce moment, la suppression reste un point de l'historique du projet, annulable et rétablissable même pour un formulaire validé ; un questionnaire qui réapparaît par annuler / rétablir reprend son rang. Fermer l'onglet ne supprime pas.
- Duplication de nœuds dans le même graphe (Ctrl+D ; comme copier puis coller : références internes à la sélection réécrites), **extraction d'une sélection en fragment** (une seule entrée ; ni fin, ni sortie nommée, ni nœud Renvoi dans la sélection ; une sortie nommée par destination extérieure ; les références de l'appelant sont préfixées par l'alias).

### 4.4 Raccourcis

Tous les raccourcis sont **paramétrables** dans un écran dédié. Chaque action est déclarée une seule fois, et la palette, les menus et les raccourcis s'appuient tous sur cette déclaration. Proposition par défaut :

| Action | Défaut |
| --- | --- |
| Palette de commandes | Ctrl+K |
| Nouvelle question à la suite | N |
| Nouvelle branche conditionnée | Shift+N |
| Insérer depuis la bibliothèque | I |
| Nouvelle page d'information / synthèse / fin | Alt+I / Alt+S / Alt+F |
| Nouveau nœud Renvoi (EVO-024) | Alt+R |
| Type : texte, date, nombre, choix unique, choix multiple, booléen, structure | T, D, R, U, M, B, S |
| Type : mail, téléphone, adresse, civilité (EVO-007) | Shift+E, Shift+T, Shift+A, Shift+C |
| Basculer obligatoire | O |
| Activer « Autre (préciser) » | A |
| Éditer l'intitulé | Entrée |
| Éditer la condition de l'arête | C |
| Naviguer entre nœuds reliés | flèches |
| Extraire la sélection en fragment | Ctrl+G |
| Dupliquer | Ctrl+D |
| Copier / coller des nœuds (EVO-010) | Ctrl+C / Ctrl+V |
| Annuler / rétablir | Ctrl+Z / Ctrl+Shift+Z |
| Mise en page auto / ajuster la vue | L / F |
| Basculer logigramme ↔ prévisualisation | P |
| Exporter le logigramme en image | X |
| Onglet suivant / précédent | Ctrl+Tab / Ctrl+Shift+Tab |
| Exporter | Ctrl+S |

Les raccourcis à une lettre ne sont actifs que lorsque le focus est sur le graphe, jamais pendant une saisie. Un raccourci personnalisé d'une commande disparue (ex. l'ouverture de l'exemple, EVO-026), restauré avec la session, est ignoré sans message.

### 4.5 Dictionnaire de l'état du système

C'est un écran de projet. On y déclare chaque variable : nom, libellé, type (texte, nombre, date, booléen, énumération, liste d'objets avec son schéma), description, valeur d'exemple. L'autocomplétion des expressions s'appuie dessus.

**Libellé** (EVO-005) : facultatif, saisi à côté du nom (clé) de la variable, et à côté du nom de chaque champ d'une liste d'objets. Texte libre sur une ligne, en une seule langue, pour savoir de quoi il s'agit sans revenir à la documentation du logiciel hôte ; distinct de la description, qui explique. Il apparaît dans le dictionnaire, dans l'autocomplétion et au survol des expressions (§3.6), et dans l'éditeur de scénarios (ainsi que dans le panneau d'état du système de la prévisualisation) en face de chaque valeur à saisir. Jamais affiché à l'utilisateur final, sans effet sur le comportement. Saisie et effacement sont annulables.

### 4.6 Vérifications (non bloquantes)

- Référence inconnue ou cassée, clé en double.
- Entrée dynamique (EVO-031) : nom nu d'un filtre absent des champs connus des éléments (champs déclarés de la liste système source, ou champs de la structure source ; non vérifié quand ils ne sont pas connus) : « Référence inconnue « udd » » (nom nu du filtre) ; avertissement « La source de l'option dynamique n'est pas une liste : … » seulement quand la source désigne une réponse booléen ou adresse, ou une variable système booléen (EVO-032 ; une valeur unique — texte, nombre, date, choix unique, mail, téléphone, civilité, énumération — donne une option, un choix multiple, une structure ou une liste en donnent plusieurs) ; `$$.<clé>` d'une question posée après : signalé comme dans toute expression.
- Référence à un **champ masqué** d'une instance de structure (EVO-009, erreur : il ne sera jamais renseigné) : `identite.telephone` dans le graphe de l'instance, `alias.identite.telephone` chez l'appelant d'un fragment. Les références internes à la définition (champ frère) ne sont pas signalées.
- Groupes d'options : identifiant de groupe en double dans une question, code `AUTRE` ou `NSP` (réservés), groupe sans option.
- Nœud inaccessible, nœud sans sortie qui n'est pas une fin, boucle sans sortie possible.
- Nœud avec plusieurs sorties sans « sinon ».
- Référence à une question **qui n'est pas garantie d'avoir été posée** sur tous les chemins menant au nœud (question de bibliothèque : vérifiée dans chaque questionnaire et chaque fragment qui l'utilise). **Condition d'affichage protectrice** (EVO-032) : dans une entrée de choix (source, filtre, libellé et valeur d'une entrée dynamique, libellé d'une option statique, libellé d'un groupe ; champs choix d'une structure compris), une clé citée n'est pas signalée quand chaque chemin où elle n'est pas posée **exclut** la condition d'affichage de l'entrée ou celle de son groupe. Un chemin exclut une condition C quand il quitte un nœud du graphe de la question (nœud fragment compris, mais pas les arêtes internes d'un fragment appelé) par une arête A alors qu'une autre arête candidate B porte C, et que B est évaluée avant A ou que A est le « sinon » ; arêtes candidates : même origine (à la sortie X d'un fragment : celles de X et celles sans sortie ; pour une arête sans sortie : celles sans sortie). Deux conditions sont identiques quand leurs textes sont égaux une fois retirés les espaces, tabulations et retours à la ligne hors des chaînes littérales (pas d'équivalence logique : `a = 1` ≠ `1 = a`). Une réponse citée par C posée après le nœud de l'exclusion (boucle comprise) annule l'exclusion ; une variable `sys.` ne l'annule jamais. Les références de la condition d'affichage elle-même, et les autres emplacements (intitulé, aide, arêtes…), restent contrôlés comme avant.
- Expression invalide ou mal typée, traduction manquante, élément de bibliothèque introuvable.
- Nœud Renvoi (EVO-024) : erreurs « Le nœud Renvoi n'a aucun bouton. », « Le bouton n'a pas de libellé. », « Le bouton n'a pas de cible. », « La cible du bouton « {libellé} » est introuvable. » (questionnaire absent du projet ou égal au questionnaire en cours, nœud absent du questionnaire) ; avertissements « Plusieurs boutons de ce nœud visent la cible « {cible} ». », « Une déclaration liée doit précéder une fin : activez annule et remplace ou déplacez le nœud. » (cible questionnaire, « Annule et remplace » désactivé, Renvoi pas juste avant une fin), « La cible du bouton « {libellé} » n'est pas toujours parcourue avant ce nœud. » (cible nœud non traversée sur tous les chemins du départ au Renvoi). La condition d'affichage, les libellés, le titre et le texte sont vérifiés comme les autres expressions et textes (syntaxe, références, garantie, traductions).
- Fragments (EVO-008) : fragment sans entrée unique (sans entrée explicite), fragment sans sortie, cycle d'appels, alias en double (clé en double), clé attendue absente chez un appelant (signalée dans cet appelant, sur le nœud fragment), fragment inutilisé, fin dans un fragment (projet antérieur), sortie nommée non raccordée ou inconnue. Les nœuds sans arête sortante d'un fragment sont ses sorties, pas des impasses.

### 4.7 Commentaires de révision (EVO-011)

La revue d'un questionnaire se mène dans l'outil : on commente une question et on échange des réponses au plus près d'elle.

- **Rattachement** : un commentaire appartient à l'objet où il a été créé (questionnaire, fragment ou question réutilisable) et, dans un graphe, à un nœud question de cet objet ; une question en porte au plus un. Depuis un questionnaire, on commente ses nœuds question, instances de questions de bibliothèque comprises (le commentaire porte sur cet usage et reste dans le questionnaire) ; une question interne à un fragment se commente dans le fragment, pas depuis l'appelant. Les commentaires d'un fragment ou d'une question réutilisable ne sont visibles et éditables que dans l'objet d'origine et sur la page des commentaires.
- **Création** : clic droit sur une question (logigramme d'un questionnaire ou d'un fragment, liste de l'onglet Bibliothèque pour une question réutilisable), « Commenter » (aussi par la palette sur la question sélectionnée). Le nœud commentaire est créé à droite de la question, affiché, le curseur dans le texte initial. Si la question a déjà un commentaire, « Commenter » l'affiche sans en créer un second.
- **Fil** : un texte initial suivi de réponses successives, chacune dans sa carte, dans l'ordre de saisie ; pas de réponse à une réponse ; nombre illimité ; une nouvelle réponse s'ajoute en fin de fil. Texte brut multiligne, éditable à tout moment. Une réponse se supprime seule ; le texte initial ne se supprime qu'avec le commentaire entier. Éditions annulables (historique de l'objet).
- **Logigramme** : le commentaire est un nœud hors du graphe métier, déplaçable, dont la position est sauvegardée ; une branche en pointillés le relie au côté gauche ou droit de la question selon que son centre est à gauche ou à droite de celui de la question. La mise en page automatique ne place que les nœuds du graphe et déplace chaque commentaire avec sa question. L'image du logigramme (§6.4) montre les commentaires affichés.
- **Affichage** : une question commentée porte une icône *commentaire* (un clic affiche, un nouveau clic masque) ; le nœud commentaire porte une icône pour se masquer ; un bouton de la barre du logigramme (bandeau d'un fragment) affiche tous les commentaires de l'objet si l'un est masqué, sinon les masque tous. Masquer ne supprime pas. L'état affiché / masqué est propre à la session : tous masqués à l'ouverture d'un projet. Une question réutilisable n'a pas de logigramme : son commentaire est toujours affiché en tête de sa vue dans l'onglet Bibliothèque.
- **Suppression d'une question commentée** (logigramme ou bibliothèque) : confirmation, puis le commentaire est supprimé avec elle. Dupliquer ou coller des nœuds, dupliquer un questionnaire ou un fragment ne copie pas les commentaires ; l'extraction en fragment emporte ceux des nœuds extraits.
- **Page des commentaires** : onglet listant tous les commentaires du projet (questionnaires dans l'ordre du projet, fragments, questions réutilisables), avec l'objet, la question commentée, le texte initial et les réponses ; toutes les actions d'édition y sont disponibles et se reflètent dans le logigramme (et réciproquement). « Ouvrir » ouvre l'objet en vue logigramme, ses commentaires affichés, la vue centrée sur le commentaire, la question sélectionnée (une question réutilisable : sa vue dans l'onglet Bibliothèque).
- **Sans effet** sur le questionnaire : ni expressions, ni vérifications, ni navigation ; absents du wizard. Hors périmètre : auteur, date, statut « résolu », mentions, notifications.

## 5. Prévisualisation

La prévisualisation exécute le questionnaire avec le même moteur de parcours que celui décrit pour l'équipe de dev. Elle sert de référence comportementale, pas de maquette UX.

- **Wizard** : une question par page, barre de progression indicative, boutons précédent / suivant. Pages d'information, de synthèse et de fin rendues selon leur type.
- **Validation** des contraintes à la saisie, avec les messages spécifiés. « Ne sais pas » cochée : question considérée comme répondue, aucune contrainte vérifiée (EVO-006).
- **Synthèse** : récapitulatif automatique ; un clic sur une réponse ramène à la question. Si la modification change le parcours, les réponses des questions qui n'appartiennent plus au chemin sont effacées. Une réponse du chemin devenue invalide (ex. valeur dynamique disparue après un changement de réponse ou d'état du système) est conservée, mais le parcours ne peut pas atteindre une fin : le wizard ramène à la première question concernée, avec son message d'erreur, jusqu'à ce qu'elle soit corrigée.
- **Panneau d'état du système**, repliable, à côté du wizard :
  - choix d'un **scénario nommé** (« UD avec 2 sinistres », « Amicale sans sinistre ») ;
  - **édition libre** des valeurs, avec possibilité d'enregistrer le résultat comme nouveau scénario ;
  - changement d'état en cours de parcours, avec réévaluation immédiate.
- **Panneau de débogage** (facultatif) : chemin parcouru, valeurs courantes, conditions évaluées ; pour la page courante, une ligne « source → n élément(s) retenu(s) » par entrée dynamique (EVO-031 ; le nombre applique le filtre, pas la condition d'affichage de l'entrée).
- **Fragments** (EVO-008) : les pages d'un fragment s'enchaînent sans rupture avec celles de l'appelant ; le panneau de débogage indique qu'on est dans le fragment (chemin des alias et nom du fragment), montre ses réponses sous leur clé préfixée (`ident.nom`) et, sur la page qui en sort, les conditions des arêtes de l'appelant qui seront suivies ; le retour arrière traverse le fragment normalement ; un clic sur une page d'un fragment sélectionne le nœud fragment du questionnaire.
- **Champs masqués** (EVO-009) : les champs masqués d'une instance de structure ne sont pas présentés dans le wizard, ni dans la synthèse.
- **Contrôles de saisie** (EVO-014) : bouton bascule « Contrôles de saisie » toujours visible dans la barre, activé par défaut ; son état est celui de l'éditeur (conservé à la fermeture de la prévisualisation et au changement de questionnaire ou de projet, jamais enregistré dans le projet). Désactivés : aucun contrôle de surface (obligatoire, format, bornes, longueur, nombre de réponses, contraintes, contrôles intégrés) ne bloque « Suivant », « Revenir à la synthèse » ni l'arrivée sur une fin, aucun message d'erreur de saisie n'est affiché, les valeurs saisies sont conservées même invalides ; un bandeau « Contrôles de saisie désactivés » le rappelle. Les conditions de branchement et d'affichage s'appliquent toujours, sur les valeurs présentes, vides ou invalides comprises ; une condition non évaluable est fausse. Réactivés : la page courante est contrôlée à la prochaine tentative de navigation ; les pages quittées contrôles désactivés ne sont pas revérifiées. Le rendu des champs est inchangé.
- **Caractère obligatoire** (EVO-012, EVO-021, §3.8) : le wizard applique la valeur effective, surcharges comprises : l'astérisque est affiché si et seulement si la progression est bloquée quand la question est laissée vide, contrôles de saisie activés et « Ne sais pas » non coché (une seule résolution pour les deux) ; une question surchargée en « Facultatif » n'a pas d'astérisque, une question surchargée en « Obligatoire » en a un, une surcharge d'autre chose (libellé) ne change rien ; un « obligatoire si » hérité est évalué à chaque affichage de la page, comme le contrôle (non évaluable : facultative). Une question non présentée n'est jamais exigée.
- **Commentaires de révision** (EVO-011, §4.7) : jamais présentés dans le wizard.
- **Choix groupés** (EVO-017, §3.4) : « Autre (préciser) » est séparée du dernier groupe par un trait, alignée sur les titres de groupe, en dernier ; elle n'appartient à aucun groupe (`role="group"`) pour les lecteurs d'écran ; sa précision se comporte comme sans groupe. Choix unique et multiple ; une question sans groupe s'affiche comme avant.
- **Nœud Renvoi** (EVO-024, §3.2) : titre, texte, puis les boutons dans l'ordre, ceux sans condition ou dont la condition est vraie, avec les mêmes icônes de toggle que le logigramme ; un bouton en erreur (sans libellé, sans cible, cible introuvable) est affiché mais un clic ne fait rien. Bouton à cible questionnaire : message indiquant la cible et les options activées (ou qu'aucune ne l'est), la page et les réponses restent ; confirmation, sauvegarde, suppression et pré-remplissage ne sont pas simulés. Bouton à cible nœud parcourue dans la session : ce nœud est affiché, réponses conservées, comme pour un clic dans la synthèse (« Revenir au renvoi ») ; non parcourue : message, la page reste. Juste avant une fin : « Terminer » (ou son libellé) remplace « Suivant » et mène à la fin sous réserve de la garde de fin ; sinon « Suivant ». « Précédent » inchangé.
- Changement de langue.
- Un clic sur une page de la prévisualisation sélectionne le nœud correspondant dans le logigramme.
- **Outline** (EVO-019) : panneau latéral à droite du wizard, affiché / masqué par un bouton de la barre (masqué par défaut ; état conservé pendant la session, jamais enregistré dans le projet). Il montre le logigramme du questionnaire (mêmes nœuds, liens, libellés de conditions, rendu du §4.2) en **lecture seule** : ni sélection, ni déplacement, ni liaison, ni édition, ni menu ; le double-clic sur un badge « bib. » y est sans effet. À chaque changement de page (suivant, précédent, branche, saut, clic dans la synthèse), la vue se recentre sur le nœud de la page affichée, mis en évidence (pour une page d'un fragment : le nœud fragment), même après un zoom ou un déplacement manuel ; zoom le plus fort, entre 50 % et 100 %, qui laisse voir les voisins immédiats (un voisin éloigné peut sortir du cadre). Sont **actives** les questions déjà affichées depuis le début du parcours (« Recommencer » les oublie) et situées sur le parcours recalculé avec les réponses actuelles ; les autres questions sont grisées et sans effet au clic, aussitôt une réponse modifiée. Un clic sur une question active l'affiche dans le wizard, réponses conservées, l'historique de « Précédent » devenant le parcours jusqu'à elle ; un clic sur un autre nœud (fragment, information, synthèse, fin) ne change ni la page ni la vue. Sans outline, le wizard est inchangé ; avec, il occupe la largeur restante.

## 6. Format d'échange et livrables

Un format propre est retenu par défaut. Aucun standard existant (SurveyJS, Form.io, JSON Forms…) ne gère nativement un graphe à arêtes conditionnées avec boucles.

### 6.1 Fichiers

| Fichier | Contenu | Destinataire |
| --- | --- | --- |
| `projet.json` | Métadonnées, langues, dictionnaire de l'état du système, scénarios, liste des questionnaires. | Outil et dev |
| `bibliotheque.json` | Questions, fragments, jeux de libellés réutilisables. | Outil et dev |
| `<clé> - <version>.json` | Nœuds, arêtes, questions locales, références à la bibliothèque ; version, statut, versions des éléments de bibliothèque utilisés (EVO-022). | Outil et dev |
| `<nom du fichier du questionnaire>.layout.json`, `fragment_<clé>.layout.json`, `question_<clé>.layout.json` | Positions, tailles, état de repli, commentaires de révision (EVO-011 ; une question de bibliothèque n'a de fichier que si elle est commentée). Séparé pour ne pas polluer la spec. | Outil seulement |
| `<projet>.bundle.json` | Tous les fichiers ci-dessus dans un seul fichier, pour sauvegarde et partage. | Outil |

L'import accepte un bundle ou des fichiers unitaires (quel que soit leur nom, y compris l'ancienne convention avec `final` ou `provisoire`, EVO-033). L'export propose les deux.

**Télécharger le fichier unitaire** (EVO-033) : commande « Télécharger le fichier unitaire » (palette, bouton « Fichier JSON » de la barre de la vue Logigramme d'un questionnaire ; aucun raccourci par défaut), disponible seulement quand l'onglet actif est un questionnaire. Elle télécharge le seul fichier unitaire du questionnaire actif, de contenu identique à celui que produit « Exporter les fichiers unitaires » (ni mise en page, ni bibliothèque) ; l'indicateur « Modifications non exportées » / « Tout est exporté » ne change pas.

**Nom des fichiers de questionnaire** (EVO-022, EVO-033) : `<clé> - <version>.json`, validé ou non, par exemple `blessure - 1.0.5.json`, `dc - 1.0.4.json` ; version vide : segment omis (`blessure.json`) ; mise en page : même nom, `.json` remplacé par `.layout.json` ; aucun nom de fichier téléchargé par l'éditeur ne contient le statut (`final`, `provisoire`) ni la date de génération, sauf s'ils figurent dans la clé, le titre ou la version saisis ; caractères interdits dans un nom de fichier présents dans la version remplacés par `_`. `projet.json` exporté désigne ces noms. Les éléments de bibliothèque ne sont pas exportés en fichiers distincts : ils sont dans `bibliotheque.json`, avec leur version et leur statut.

### 6.2 Propriétés du format

- **Versionné** (`formatVersion`). L'outil migre automatiquement les anciennes versions à l'ouverture.
- **Lisible par une IA** : clés lisibles, expressions écrites avec les clés, descriptions facultatives sur chaque élément, aucune donnée de présentation.
- **Libellés de lecture** (EVO-005) : propriété facultative `caption` (chaîne simple sur une ligne, non traduite) sur l'arête, la variable de l'état du système et le champ d'une liste d'objets ; exportée pour l'équipe de dev, sans effet sur le comportement. Format version 4 ; un fichier antérieur se migre sans transformation.
- **Fragments** (EVO-008) : `bibliotheque.json` porte `fragments` (sans départ ; `entry` facultative) ; nœud d'appel `{ kind: "fragment", ref, alias }` ; le départ d'un questionnaire peut le viser. Format version 7 ; un fichier antérieur se migre (blocs → fragments, instances → nœuds fragment).
- **Caractère obligatoire surchargé** (EVO-012) : `required` (booléen) facultatif d'un nœud question qui référence la bibliothèque, `requiredOverrides` (chemin d'identifiants → booléen) facultatif d'un nœud fragment ; seule la surcharge est stockée, la valeur résolue n'est pas exportée (règle dans `docs/FORMAT.md` §6.1). Format version 10 ; un fichier antérieur se migre sans transformation (tout est hérité).
- **Champs masqués** (EVO-009) : propriété facultative `hiddenFields` (clés des champs masqués) d'un nœud question qui référence une structure de bibliothèque ; l'export conserve la référence et cette liste (pas de résolution). Format version 8 ; un fichier antérieur se migre sans transformation (propriété absente = tous les champs affichés).
- **Commentaires de révision** (EVO-011) : propriété facultative `comments` d'une mise en page (`{ node, x?, y?, text, replies[] }`), donc absents de `projet.json`, `bibliotheque.json` et `<questionnaire>.json` ; dans le bundle, sous `layouts[].comments`, à ignorer par le moteur. Pas d'export distinct pour les développeurs : l'export est la sauvegarde. Format version 9 ; un fichier antérieur se migre sans transformation (aucun commentaire).
- **État de validation** (EVO-015, §3.10) : propriétés facultatives `status` (`"draft"` | `"validated"`, absente = non validé) et `validatedAt` (date `AAAA-MM-JJ`) d'un questionnaire, exportées pour indiquer aux développeurs les formulaires livrables ; sans effet sur le parcours. Format version 11 ; un fichier antérieur se migre sans transformation (tous les formulaires non validés).
- **« Ne sais pas »** (EVO-006) : propriété facultative `dontKnow` (`{}` ou `{ "label": … }`) d'une question ou d'un champ de structure ; réponse « Ne sais pas » = valeur vide et marqueur `<clé>_nsp: true` (groupe `NSP` pour un choix). Format version 5 ; un fichier antérieur se migre sans transformation (propriété absente = désactivée).
- **Versionning** (EVO-022) : `version` facultative (texte libre) d'un questionnaire, d'une question et d'un fragment de bibliothèque ; statut d'un élément de bibliothèque `status` (`"draft"` | `"validated"`, absent = provisoire ; même propriété que l'état de validation d'un questionnaire, `validated` = « final ») ; `libraryVersions` d'un questionnaire (id de l'élément utilisé → `{ version, status }`). Le fichier exporté d'un questionnaire porte toujours `status` (`draft` écrit s'il est absent) et `libraryVersions` s'il utilise des éléments : versions de référence s'il est validé, versions actuelles sinon ; le bundle reste l'image du projet. Format version 14 ; un fichier antérieur se migre sans transformation (versions vides, statuts conservés, aucune alerte).
- **Nœud Renvoi** (EVO-024) : nœud `{ kind: "redirect", title?, text, buttons[], finishLabel? }`, bouton `{ label, target?, when? }`, cible `{ questionnaire, prefill, replace }` (id d'un questionnaire du projet) ou `{ node }` (chemin d'identifiants, `n_appel/n_question` pour une question de fragment). Format version 15 ; un fichier antérieur se migre sans transformation.
- **Suppression du tri-state** (EVO-018) : format version 13. Migration minimale : chaque question ou champ `type: "tristate"` devient `"boolean"` avec `dontKnow` (gardé s'il existait, sinon `{}`), `default: "unknown"` est retiré (oui / non conservés) ; chaque jeu de libellés `kind: "tristate"` devient `"boolean"` sans son troisième libellé `unknown`. Les expressions ne sont pas réécrites (`cle = "unknown"` est à remplacer à la main par `cle.nsp`). La conversion est silencieuse ; la session restaurée au rechargement passe par le même import, donc par la migration.
- **Livré avec** :
  - un **JSON Schema** par type de fichier ;
  - un document **FORMAT.md** qui explique le modèle, la sémantique de navigation, la grammaire des expressions et l'interpolation, avec des exemples ;
  - un **questionnaire d'exemple** complet (ex. déclaration de sinistre) qui sert aussi de jeu de test ;
  - réunis par `npm run kit-dev` (EVO-020) dans un répertoire `kit-dev/` prêt à joindre aux JSON des questionnaires : `FORMAT.md`, `schemas/`, `exemple/` (sans `*.layout.json`, avec `chemins/`) et un `LISEZMOI.md` (contenu, version du format, fichiers à joindre, seuls les questionnaires validés sont livrables).
- Facultatif à étudier : une implémentation de référence du moteur de parcours et de l'évaluateur d'expressions, réutilisable par l'équipe de dev.

### 6.3 Persistance

- **Sauvegarde automatique** dans le navigateur (IndexedDB), en continu.
- **Export** manuel en fichiers, qui reste la source de vérité partageable.
- Signalement des modifications non exportées.

### 6.4 Image du logigramme

Le logigramme d'un questionnaire s'exporte en **image PNG**, pour l'insérer dans des documents et le partager hors de l'outil.

- **Commande** « Exporter le logigramme en image » (palette, raccourci X, bouton de la barre du logigramme). Disponible dans la vue Logigramme d'un questionnaire non vide.
- **Dialogue d'options** : périmètre (logigramme entier, ou sélection seule si des nœuds sont sélectionnés : nœuds sélectionnés et arêtes entre eux), titre du questionnaire en en-tête (coché par défaut). Les derniers choix sont retenus dans le navigateur ; `Entrée` lance l'export.
- **Contenu** : tout le logigramme quels que soient le zoom et la portion visible, tel qu'affiché (aperçus, conditions abrégées, fragments repliés ou dépliés, badges), **sans** mini-carte, contrôles, fond quadrillé, poignées ni surbrillance de sélection.
- **Rendu** : fond blanc, thème clair, marge autour du contenu, résolution au moins 2× la taille à 100 %.
- **Fichier** téléchargé (EVO-023, EVO-033) : `<projet> - <questionnaire> - <version>.png`, sans statut ni date ; version vide → segment version omis (`<projet> - <questionnaire>.png`) ; les caractères interdits dans un nom de fichier, y compris dans la version, sont remplacés par `_`.
- **Titre dessiné** (option cochée, EVO-023) : titre du questionnaire, puis la version (si elle n'est pas vide) et le statut dans la langue de l'interface (« Validé » / « Provisoire », comme dans le panneau de propriétés), séparés par « — ». Option décochée : aucun titre.
- **Pas de SVG** : un SVG produit par capture du HTML n'est qu'un `foreignObject`, que les outils bureautiques n'affichent pas.

### 6.5 Inventaire des données (amorce RGPD, EVO-029)

Pour un questionnaire, l'éditeur exporte un fichier **xlsx** qui liste chaque donnée capturée ; il sert d'amorce au registre des traitements, à la mention d'information et à l'AIPD. L'éditeur ne qualifie rien : les colonnes RGPD sont laissées vides, à compléter par le métier ou le DPO.

- **Commande** « Exporter l'inventaire RGPD » (palette, bouton « Inventaire RGPD » de la barre de la vue Logigramme, à côté de « Image ») ; aucun raccourci par défaut, un raccourci personnalisé est possible (Paramètres). Disponible quand un onglet de questionnaire est actif, validé ou provisoire ; indisponible sur un fragment, la Bibliothèque, l'État du système, les Paramètres et les Commentaires. Seule cette commande produit un inventaire ; elle ne modifie ni le projet, ni l'historique d'annulation, ni l'indicateur « Modifications non exportées ».
- **Fichier** : nom du JSON exporté du questionnaire (§3.10, EVO-022), « .json » remplacé par « - inventaire.xlsx » (`declaration_sinistre - 1.0.5 - inventaire.xlsx`, sans statut, EVO-033 ; version vide → segment omis ; caractères interdits → `_`).
- **Onglet « Données »**, une ligne par donnée, dans l'ordre de parcours du logigramme : profondeur d'abord depuis le départ, arêtes sortantes dans leur ordre, chaque nœud une seule fois ; puis les questions non atteignables, dans l'ordre du graphe, sans signalement. Un appel de fragment est remplacé à sa place par les lignes du fragment (même règle depuis son entrée).
  - Question locale ou de bibliothèque : chemin = sa clé ; question d'un fragment : `alias.cle`, alias successifs pour un fragment imbriqué (`a.b.cle`).
  - Structure : une ligne par champ (`cle.champ`), aucune pour la structure elle-même ; champs masqués d'une référence de bibliothèque exclus.
  - « Autre (préciser) » activée : ligne supplémentaire `cle_other` (`cle.champ_other` pour un champ), intitulé « \<intitulé> — Autre (préciser) », type « Texte », obligatoire « Oui » si la précision est exigée, sinon « Non ».
  - Lignes des champs et ligne `_other` à la suite, à la place de la question.
  - Aucune ligne pour le pays d'un téléphone ou d'une adresse, les nœuds information, synthèse, fin, sortie nommée, Renvoi, ni les variables de l'état du système.
- **Colonnes pré-remplies** : Identifiant (`<clé du questionnaire>/<chemin>`, stable tant que clés et alias ne changent pas ; le rapprochement de deux exports revient à l'outil qui les reçoit), Chemin, Intitulé (texte français de l'intitulé de la question effective, non interpolé ; vide sans traduction française), Type (nom français affiché dans l'éditeur), Obligatoire (« Oui », « Non » ou « Si : \<expression> », question effective : surcharges EVO-012 comprises), Répétable (« Oui » pour un champ de structure répétable, sinon vide), Donnée personnelle présumée (« Oui » pour mail, téléphone, adresse, civilité, sinon vide), Description (question locale : la sienne ; référence de bibliothèque : celle du nœud, sinon celle de la définition).
- **Colonnes à compléter**, vides, en texte libre sans liste déroulante, en-têtes distingués visuellement (couleur de fond) : Catégorie de donnée, Donnée sensible (art. 9 / 10), Finalité, Justification (minimisation), Base légale, Durée de conservation, Destinataires, Observations.
- **Onglet « À propos »** : nom du projet, clé et titre du questionnaire, version, statut, date d'export, version du format JSON et la mention « Document d'amorce généré par l'éditeur : les colonnes RGPD sont à compléter et à valider par le DPO. »
- **Langue** : noms d'onglets, en-têtes et textes fixes toujours en français, quelle que soit la langue de l'interface.
- Aucun changement du format JSON.

## 7. Contraintes

- **Livrable** : une page HTML unique, ouverte sans serveur (double-clic, `file://`). Les librairies sont intégrées au fichier par le build : l'outil fonctionne aussi hors ligne.
- **Sources** : très modularisées, en autant de fichiers que nécessaire. Comme un navigateur refuse de charger des modules ES locaux en `file://`, une étape de build assemble les sources en un seul HTML. Cette étape concilie les deux exigences.
- **Moins de code possible** : une librairie existante est préférée dès qu'elle couvre un besoin. La pile est fixée au §8.1 ; tout écart est tracé en une ligne dans docs/DECISIONS.md.
- **Interface** claire, aérée, moderne, conforme à l'état de l'art de l'ergonomie, sans clicodrome.
- Plusieurs questionnaires ouverts en même temps, nombre illimité de questionnaires par projet.
- Volumétrie cible : environ 30 nœuds par questionnaire, sans dégradation jusqu'à une centaine.
- **Navigateurs cibles** : versions récentes de Firefox (obligatoire), Chrome et Edge. Uniquement des API web standard, aucun code propre à un navigateur. Chrome et Edge partageant le même moteur, on teste sur deux moteurs : Firefox et Chromium.
- **Maintenance par IA** : le code doit pouvoir être modifié par une IA en lisant peu de fichiers (§8).

## 8. Architecture technique

L'architecture combine un **noyau métier pur**, sans interface et testé en TDD, et des **plugins verticaux**, un dossier par type de question et par type de nœud. Ajouter ou corriger un type ne touche alors qu'un seul dossier. Une **cartographie** maintenue et vérifiée automatiquement indique à une IA quels fichiers lire.

### 8.1 Pile retenue (alternative si la librairie retenue bloque)

| Besoin | Candidat principal | Alternatives | Argument |
| --- | --- | --- | --- |
| Langage | TypeScript | — | Types partagés entre modèle, format et UI ; erreurs détectées tôt. |
| Build mono-fichier | Vite + vite-plugin-singlefile | esbuild | Sources multiples, sortie en un seul `index.html`. |
| UI | React | Preact, Svelte | Écosystème de l'éditeur de graphe ; c'est ce qu'une IA maîtrise le mieux. |
| Éditeur de graphe | React Flow (@xyflow/react) | AntV X6, Drawflow, JointJS | Nœuds en HTML libre, arêtes étiquetées, cycles, clavier, sélection, minimap. |
| Mise en page auto | ELK.js | dagre | Gère les cycles et les graphes orientés en couches. |
| Expressions | JSONata | Jexl, JSONLogic | Filtres et agrégats sur listes d'objets, dates ; implémentations Java, .NET et Python disponibles côté dev. |
| État et annuler | Zustand + zundo | Redux Toolkit | Peu de code ; historique annuler/rétablir natif. |
| Éditeur d'expression | CodeMirror 6 | Monaco | Léger ; autocomplétion et coloration extensibles. |
| Validation du format | Ajv | — | Validation par JSON Schema, réutilisable par l'équipe de dev. |
| Image du logigramme | html-to-image | modern-screenshot | Méthode d'export documentée par React Flow ; fonctionne en `file://`. |
| Inventaire xlsx (EVO-029) | write-excel-file (`write-excel-file/browser`) | écriture du zip à la main, sans style | Vrai xlsx avec styles d'en-tête, hors ligne, ≈ 76 ko ajoutés au fichier unique. |
| Persistance | idb-keyval | Dexie | IndexedDB en quelques lignes. |
| Téléphones (EVO-007) | libphonenumber-js (métadonnées `max`) | contrôle E.164 générique + règles France | Validation par pays et type de ligne, hors ligne, données embarquées (≈ 160 ko). |
| Raccourcis | tinykeys | hotkeys-js | Minuscule ; liaisons reconfigurables. |
| Kit graphique | Tailwind + Radix UI (via shadcn/ui) | Mantine | Moderne, accessible, composants copiés dans le dépôt donc maîtrisés. |
| i18n de l'outil | Dictionnaires simples | i18next | Peu de chaînes ; i18next seulement si le besoin grandit. |
| Tests | Vitest + Playwright | — | Tests du noyau ; test de fumée du fichier final dans Firefox et Chromium (§8.4). |

### 8.2 Modules

| Module | Responsabilité | Dépend de |
| --- | --- | --- |
| `core/model` | Types du domaine (projet, questionnaire, nœud, arête, question, fragment, variable, scénario). Aucun import externe. | — |
| `core/expressions` | Analyse, évaluation, extraction des références, interpolation des libellés. Adaptateur JSONata isolé ici. | model |
| `core/references` | Résolution des clés et espaces de noms, index des usages, renommage propagé. | model, expressions |
| `core/runtime` | Moteur de parcours : arêtes, boucles, répétitions, historique, retour arrière. | model, expressions |
| `core/contact` | Contrôles et normalisation des types mail, téléphone, adresse, civilité ; pays (EVO-007). | model |
| `core/validation` | Contraintes de champs et vérifications de graphe (§4.6). | model, expressions, references, contact |
| `format` | Sérialisation, JSON Schema, migrations, import/export, bundle. | model |
| `plugins/question-types/<type>` | Pour chaque type : modèle, valeurs par défaut, contraintes, aperçu logigramme, panneau de propriétés, rendu wizard, fragment de schéma, doc. | core, ui-kit |
| `plugins/node-kinds/<kind>` | Même découpage pour question, fragment, information, synthèse, fin, sortie. | core, ui-kit |
| `registry` | Enregistrement des plugins ; seul point de connaissance de la liste des types. | plugins |
| `app/store` | État applicatif : projet, onglets, sélection, annuler/rétablir. | core |
| `app/commands` | Catalogue unique des actions (id, libellé, gestionnaire). | store |
| `app/feedback` | Refus, informations, échecs et confirmations destinés à l'utilisateur (EVO-025, `docs/ERREURS.md`). | i18n |
| `app/issues` | Problèmes non bloquants du projet pour les vues : vérification mémorisée, filtres (EVO-025). | validation, store |
| `app/shortcuts` | Liaisons clavier configurables vers les commandes. | commands |
| `app/persistence` | Sauvegarde automatique IndexedDB. | format |
| `app/i18n` | Langues des contenus et de l'interface. | model |
| `ui-kit` | Composants graphiques génériques. | — |
| `ui/shell` | Barre de projet, onglets, import/export, paramètres. | app |
| `ui/diagram` | Intégration de l'éditeur de graphe, mise en page auto. Délègue le rendu des nœuds au registre. | app, registry |
| `ui/properties` | Cadre du panneau de propriétés ; le contenu vient des plugins. | app, registry |
| `ui/expression-editor` | Saisie d'expression avec autocomplétion. | expressions, references |
| `ui/library` | Bibliothèque, onglet d'un fragment, jeux de libellés. | app |
| `ui/system-state` | Dictionnaire des variables et scénarios. | app |
| `ui/preview` | Wizard, panneau d'état du système, débogage. Délègue le rendu des champs au registre. | runtime, registry |

**Règle de dépendance** : `core` n'importe rien de `app`, `ui` ou `plugins`. Les plugins n'importent pas les autres plugins. Chaque module expose une API publique unique (`index.ts`) ; tout import interne d'un autre module est interdit. Ces règles sont vérifiées par dependency-cruiser dans npm run check (§8.4).

### 8.3 Cartographie pour l'IA

Objectif : pour une évolution ou une correction, une IA lit d'abord une carte d'environ 200 lignes, puis seulement les modules concernés.

- **`CLAUDE.md`** (racine) : conventions, commandes, règles de dépendance, et l'instruction « lire `docs/MAP.md` avant toute modification ».
- **`docs/MAP.md`** : la carte. Elle contient :
  - une ligne par module : responsabilité, chemin, API publique, dépendances ;
  - une **matrice fonctionnalité → modules** (« ajouter un type de question », « modifier la navigation », « changer un raccourci », « faire évoluer le format »…) ;
  - les **invariants** transverses (ex. tout changement du format → migration + schéma + FORMAT.md).
- **`README.md` par module** de 20 à 40 lignes : rôle, API, invariants, pièges, tests. Le code n'est lu qu'après.
- **Génération partielle** : un script produit la partie factuelle de la carte (modules, exports, graphe de dépendances). La partie rédigée (matrice, invariants) est mise à jour en fin de phase.
- **Pas d'ADR.** `docs/DECISIONS.md` : une ligne par choix notable (date, choix, raison).
- Fichiers courts (≤ 200 lignes visés), un concept par fichier, noms explicites.
- **`docs/GUIDE.md`** : guide utilisateur, catalogue concis des actions (une entrée par action : verbe à l'infinitif, tous les chemins — raccourci, palette, souris, panneau —, préconditions et effets non évidents ; balise `[cmd: identifiant]` pour chaque action du catalogue de commandes). Il suffit seul à répondre aux questions « comment faire… ? » sans accès au code. Son **index des raccourcis** est généré depuis le catalogue de commandes par `npm run guide`. Un **contrôle** intégré à `npm run check` échoue si une commande n'a pas d'entrée balisée, si une balise ne correspond à aucune commande, ou si l'index est périmé. Toute action ajoutée, modifiée ou supprimée met à jour le guide.

### 8.4 Harnais de non-régression

Une seule commande, `npm run check`, dit si quelque chose est cassé. Elle enchaîne :

- `tsc --noEmit` (typage) ;
- **Vitest** : tests unitaires de `core` et `format`, écrits avant le code ;
- **tests de référence** sur le questionnaire d'exemple : validation par le schéma, aller-retour import/export à l'identique, et pour chaque scénario un chemin de parcours attendu stocké dans un fichier ;
- **dependency-cruiser** : règles du §8.2 ;
- **dépendances inutilisées** (`scripts/deps-inutilisees.mjs`) : échec, avec un message qui la nomme, si une dépendance de `package.json` (`dependencies`, `devDependencies`) n'est ni importée dans `src/`, `tests/`, `scripts/` ou un fichier de configuration, ni appelée comme binaire par un script npm (`@types/x` compte comme utilisée si `x` l'est) ; liste d'exceptions courte et commentée dans le script ;
- **contrôle du guide** (`docs/GUIDE.md` ↔ catalogue de commandes, voir §8.3) ;
- **build** du fichier unique ;
- **test de fumée Playwright** sur `dist/index.html` ouvert en `file://`, dans Firefox et Chromium : ouvrir, créer deux questions au clavier, relier, prévisualiser, exporter.

Un hook pre-commit lance la partie rapide (typage + Vitest). Les navigateurs Playwright sont installés dans l'image du dev container.

## 9. Plan d'action

On construit le noyau et le format testés sans interface, puis une tranche verticale de bout en bout, puis on élargit type par type. Chaque phase se termine par `npm run check` vert, la carte à jour et un commit. Le suivi se fait dans `docs/PLAN.md`.

1. **Socle** : Vite + singlefile, TypeScript strict, Vitest, Playwright, dependency-cruiser, `npm run check`, hook pre-commit, squelette des modules avec README, `docs/MAP.md` et son script. Sortie : `dist/index.html` vide qui passe le test de fumée.
2. **Modèle, format et exemple** : types, JSON Schema, sérialisation, migrations, bundle, `docs/FORMAT.md`, questionnaire d'exemple (déclaration de sinistre) avec deux ou trois scénarios. Sortie : tests de référence d'aller-retour verts.
3. **Expressions et références** : évaluation JSONata, extraction des références, espaces de noms, renommage propagé, interpolation.
4. **Moteur de parcours et vérifications** : navigation, convergence, boucles, structures répétables, retour arrière, effacement hors chemin, vérifications du §4.6. Sortie : chemins attendus de chaque scénario verts.
5. **Tranche verticale UI** : shell et onglets, logigramme, propriétés, commandes, raccourcis, annuler/rétablir, sauvegarde automatique, import/export ; types booléen et texte ; prévisualisation minimale. Sortie : **démo n°1**.
6. **Types restants**, un plugin à la fois : date, nombre, choix unique et multiple (Autre, sources dynamiques), tri-state et jeux de libellés, structure répétable.
7. **Bibliothèque et blocs** : références, surcharge de libellé, sorties nommées, alias, insertion par palette et glisser.
8. **Prévisualisation complète** : pages d'information, de synthèse et de fin, état du système, scénarios, débogage. Sortie : **démo n°2**.
9. **i18n, paramètres et finitions** : langues des contenus, traductions manquantes, écran des raccourcis, vue côte à côte, mise en page auto.
10. **Livraison à l'équipe de dev** : `FORMAT.md` relu, schémas, exemple.

## 10. Comment procéder

Claude Code réalise le plan en autonomie, dans le dev container, sans demander de confirmation. Tu interviens surtout aux deux démos.

1. **Mise en place** : dépôt GitHub, kit (dev container, `CLAUDE.md`, `docs/spec.md`, `docs/PLAN.md`, `docs/DECISIONS.md`), ouverture dans le conteneur, connexion à Claude Code.
2. **Lancement** : `claude --dangerously-skip-permissions`, puis un prompt unique qui demande de dérouler `docs/PLAN.md`.
3. **Autonomie** : en cas d'ambiguïté, Claude Code choisit l'option la plus simple compatible avec la spec, la note en une ligne dans `docs/DECISIONS.md` et continue. Il ne s'arrête que si la spec se contredit ou si une action est irréversible hors du dépôt.
4. **Reprise** : `docs/PLAN.md` et `docs/MAP.md` portent l'état du projet. Une nouvelle session, ou une session après `/clear`, reprend à la première case non cochée.
5. **Points de contrôle** : arrêt après la démo n°1 pour valider l'ergonomie (le seul aspect difficile à spécifier), puis après la démo n°2.
6. **Sécurité** : une branche par phase, fusion après `npm run check` vert. Le pare-feu du conteneur limite ce qu'une session sans confirmation peut atteindre.

## 11. Points ouverts

Tous les points ont été tranchés le 9 octobre 2026.

- [x] **Réponses en boucle** : tranché. Pas d'itération en boucle : une nouvelle réponse remplace la précédente. La saisie de plusieurs occurrences passe par une structure répétable avec un bouton « Ajouter » (§3.4).
- [x] **Plusieurs questions par page** : tranché. La spécification ne fixe pas la mise en page du formulaire final, qui reste au choix de l'équipe de dev et UX. La prévisualisation affiche une question par page (§5).
- [x] **Surcharge locale** d'un élément de bibliothèque référencé : tranché, le libellé est surchargeable localement (§3.8).
- [x] **Blocs et contexte** : tranché, accès libre à toutes les questions du questionnaire hôte et à l'état du système (§3.8).
- [x] **Retour depuis la synthèse** : tranché, les réponses des questions qui sortent du chemin sont effacées (§5).
- [x] **Sortie du formulaire final** : tranché, la forme des données soumises est du ressort de l'équipe de dev.
- [x] **Navigateurs cibles** : tranché, Firefox obligatoire, Chrome et Edge visés (§7).
