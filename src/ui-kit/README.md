# ui-kit

Composants graphiques génériques, sans logique métier ni import d'autres modules : `Button`, `Input`,
`Textarea`, `Select`, `Checkbox`, `Field`, `Section`, `Badge`, `Kbd`, `Dialog` (Radix), `ContextMenu` (menu au clic droit, EVO-010 ; flèches / Début / Fin, `autoFocus`, `anchor`, clic droit sur un item, EVO-030), `MenuButton` (bouton qui ouvre un `ContextMenu` sous lui : clic, Entrée, Espace, flèche bas ; EVO-030),
`LocalizedTextInput` (une saisie par langue), `FieldErrors` (messages d'erreur d'un champ : `p.text-sm.text-rose-600[role=alert]`, EVO-025), `cn` (fusion de classes Tailwind).

- Style : Tailwind v4, palette slate + indigo, aéré. Composants copiés et maîtrisés (esprit shadcn/ui).
- Aucun texte d'interface en dur : les libellés sont passés par props.
