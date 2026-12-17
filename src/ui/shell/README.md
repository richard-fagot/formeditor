# ui/shell

Cadre de l'application. Dépend de `app/*`, `ui/*`, `ui-kit`.

## Composants
- `App` : restauration de la session et sauvegarde automatique (`app/persistence`), liaison des raccourcis
  (`app/shortcuts`, relancée si `keymap` change), barre, onglets, contenu, palette, fenêtre d'erreurs d'import.
- `TopBar` : nom du projet, indicateur « modifications non exportées », menus (EVO-030, `MenuButton` d'`ui-kit`) « Fichier »
  (Nouveau → `questionnaire.new`, Nouveau projet, Importer → `project.open`, Exporter le bundle → `project.export`, Exporter les
  fichiers unitaires), « Questionnaire » (`QuestionnaireMenu`) et, à droite, « Outils » (Bibliothèque, État du système,
  Commentaires, Paramètres → `tab.*` ; pastille `UnusedTotal` de `ui/library` sur l'item Bibliothèque, et sur le bouton tant que
  l'onglet Bibliothèque est fermé), langue du contenu, langue de l'interface, bouton de palette.
- `QuestionnaireMenu` : un item par questionnaire (ouvert ou fermé, ordre du projet, titre seul) → `tab.show` ; clic droit sur
  un item : « Dupliquer » (`questionnaire.duplicate`), « Supprimer » (`questionnaire.delete`, EVO-027).
- `Tabs` : bande des onglets ouverts seulement (EVO-030) : questionnaires, fragments (`f:<id>`, icône ambre ; contenu : `FragmentView` de `ui/library`, EVO-008), bibliothèque (`ui/library`), état du système (`ui/system-state`),
  paramètres (`ui/settings`), commentaires (`comments` : `CommentsPage` de `ui/comments`, EVO-011). Clic droit sur un onglet de questionnaire
  ou de fragment : « Dupliquer » (`questionnaire.duplicate`, `library.duplicate`, EVO-010) ; questionnaire seulement : « Supprimer » (`questionnaire.delete`, EVO-027). Pastille du nombre d'éléments de bibliothèque inutilisés (`UnusedTotal` de `ui/library`, EVO-028) sur l'onglet « Bibliothèque ». Marqueur « Validé » (`validated-badge`, date au survol) sur l'onglet
  d'un questionnaire validé (EVO-015). Défilement (`useTabScroll`) : molette, flèches `tabs-left` / `tabs-right` (place réservée,
  invisibles quand rien n'est caché de leur côté), onglet actif (ou cliqué) amené entièrement dans la vue (`data-testid="tab-strip"`).
- `QuestionnaireView` : sous-onglets Logigramme / Prévisualisation ; boutons mise en page automatique (`view.layout`), image du logigramme
  (`view.exportImage`, grisé sur un questionnaire vide ou pendant l'export : « Export en cours… »), « Inventaire RGPD » juste après (`questionnaire.exportInventory`, EVO-029, toujours actif), puis « Fichier JSON » (`questionnaire.downloadFile`, EVO-033), vue
  côte à côte (`view.compare`) et « Commentaires » (`comment.toggleAll`, grisé sans commentaire, EVO-011), « Valider le formulaire » (`validate`) ou « Dévalider » (`unvalidate`) selon l'état (EVO-015),
  marqueur « Validé » en haut à gauche du logigramme (`diagram-validated`), dessous l'alerte de dépendance `VersionAlert` (`version-alert`, EVO-022 : `versionAlerts`) ; panneau latéral de la bibliothèque (`ui/library`, affiché / masqué par `view.libraryPanel`,
  masqué pendant la vue côte à côte), graphe + panneau Problèmes (`ui/diagram` ; problèmes : `useIssues` d'`app/issues`), propriétés à droite.
- `ComparePane` : vue côte à côte, logigramme d'un autre questionnaire en lecture seule (`Diagram readOnly`), choix du questionnaire, fermeture.
- `CopyDialog` (EVO-009) : copie en bibliothèque dont la clé est prise (`copyRequest`) : « Nouvelle clé » proposée suffixée,
  « Copier » grisé tant qu'elle est invalide ou prise (bibliothèque, graphe), puis `node.toLibrary` avec la clé.
- `Palette` (cmdk) : commandes disponibles, insertion depuis la bibliothèque (« Insérer : … ») et recherche de nœud ;
  mode « relier » (commande E) ; mode « bibliothèque » (commande I : questions et fragments seulement, sans ceux qui créeraient un cycle d'appels).

Tous les boutons, items de menu, sélecteurs (langues), onglets (afficher, fermer) et le nom du projet appellent
des commandes (`runCommand`) : aucune action n'est câblée en dehors du catalogue. Restent hors catalogue,
par choix (DECISIONS.md) : la sélection (clic sur un problème, un nœud de la palette), la fermeture des fenêtres.
