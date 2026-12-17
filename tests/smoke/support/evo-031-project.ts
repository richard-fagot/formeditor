/**
 * Projet d'EVO-031 (bundle, version 15) : amicales filtrées par l'UD de l'utilisateur, en liste déroulante.
 * `sys.amicales` : 7 amicales de l'UDSP 31 et 5 de l'UDSP 32, mêlées ; scénarios UDSP 31, 32 et 99.
 */
const AMICALES = [
  ['UDSP 31', 'Amicale de Toulouse'], ['UDSP 32', 'Amicale d’Auch'], ['UDSP 31', 'Amicale de Muret'],
  ['UDSP 31', 'Amicale de Colomiers'], ['UDSP 32', 'Amicale de Condom'], ['UDSP 31', 'Amicale de Blagnac'],
  ['UDSP 32', 'Amicale de Lectoure'], ['UDSP 31', 'Amicale de Balma'], ['UDSP 31', 'Amicale de Saint-Gaudens'],
  ['UDSP 32', 'Amicale de Mirande'], ['UDSP 31', 'Amicale de Revel'], ['UDSP 32', 'Amicale de Fleurance'],
].map(([ud, amicale]) => ({ ud, amicale }));

export const AMICALES_31 = AMICALES.filter((a) => a.ud === 'UDSP 31').map((a) => a.amicale);
export const AMICALES_32 = AMICALES.filter((a) => a.ud === 'UDSP 32').map((a) => a.amicale);
export const FILTER = 'sys.amicales[ud = sys.ud]';

const V = 15;
/** Nœuds en colonne, sans chevauchement. */
const place = (ids: string[]) => Object.fromEntries(ids.map((id, i) => [id, { x: 0, y: i * 220 }]));
const fr = (s: string) => ({ fr: s });
const amicaleEntry = { from: FILTER, label: 'amicale', value: 'amicale' };
const BENEFICIAIRE = [{ value: 'pour_vous', label: fr('Pour vous') }, { value: 'pour_une_amicale', label: fr('Pour une amicale') }];
/** Options de l'exemple « ordre » : statique, groupe, groupe sans option visible. */
const COULEURS = [
  { value: 'rouge', label: fr('Rouge') },
  { group: fr('Froides'), options: [{ value: 'bleu', label: fr('Bleu') }, { value: 'vert', label: fr('Vert') }] },
  { group: fr('Vide'), options: [{ from: "sys.amicales[ud = 'aucune']", label: 'amicale', value: 'amicale' }] },
];

const adhesion = {
  formatVersion: V, kind: 'questionnaire', id: 'q_adhesion', key: 'adhesion', title: fr('Adhésion'), start: 'n_benef',
  nodes: [
    { kind: 'question', id: 'n_benef', key: 'beneficiaire', label: fr('Pour qui ?'), type: 'single', required: true, options: BENEFICIAIRE },
    {
      kind: 'question', id: 'n_amicale', key: 'amicale', label: fr('Quelle amicale ?'), type: 'single', required: true,
      presentation: 'dropdown', options: [amicaleEntry], other: {},
    },
    {
      kind: 'question', id: 'n_demande', key: 'demande', label: fr('Demande'), type: 'structure',
      fields: [
        { id: 'f_benef', key: 'beneficiaire', label: fr('Bénéficiaire'), type: 'single', options: BENEFICIAIRE },
        {
          id: 'f_amicale', key: 'amicale', label: fr('Amicale concernée'), type: 'single', presentation: 'dropdown',
          when: "beneficiaire = 'pour_une_amicale'", options: [amicaleEntry], other: {},
        },
      ],
    },
    { kind: 'end', id: 'n_fin', message: fr('Merci.') },
  ],
  edges: [
    { id: 'e1', from: 'n_benef', to: 'n_amicale', when: "beneficiaire = 'pour_une_amicale'" },
    { id: 'e2', from: 'n_benef', to: 'n_demande' },
    { id: 'e3', from: 'n_amicale', to: 'n_demande' },
    { id: 'e4', from: 'n_demande', to: 'n_fin' },
  ],
};

const ordre = {
  formatVersion: V, kind: 'questionnaire', id: 'q_ordre', key: 'ordre', title: fr('Ordre'), start: 'm_liste',
  nodes: [
    {
      kind: 'question', id: 'm_liste', key: 'couleur', label: fr('Couleur en liste'), type: 'single', required: true,
      presentation: 'dropdown', options: COULEURS, other: {}, dontKnow: {},
    },
    {
      kind: 'question', id: 'm_radio', key: 'teinte', label: fr('Couleur en boutons'), type: 'single', required: true,
      options: COULEURS, other: {}, dontKnow: {},
    },
    { kind: 'question', id: 'm_vide', key: 'vide', label: fr('Liste sans « Autre »'), type: 'single', presentation: 'dropdown', options: [amicaleEntry] },
    { kind: 'end', id: 'm_fin', message: fr('Merci.') },
  ],
  edges: [
    { id: 'o1', from: 'm_liste', to: 'm_radio' },
    { id: 'o2', from: 'm_radio', to: 'm_vide' },
    { id: 'o3', from: 'm_vide', to: 'm_fin' },
  ],
};

export const evo031Bundle = {
  formatVersion: V,
  kind: 'bundle',
  project: {
    formatVersion: V, kind: 'project', id: 'p_amicales', name: 'Amicales', languages: ['fr'], defaultLanguage: 'fr',
    systemState: [
      { name: 'ud', type: 'text', example: 'UDSP 31' },
      { name: 'amicales', type: 'list', fields: [{ name: 'ud', type: 'text' }, { name: 'amicale', type: 'text' }], example: AMICALES },
    ],
    scenarios: [
      { id: 'sc31', name: 'UDSP 31', values: { ud: 'UDSP 31', amicales: AMICALES } },
      { id: 'sc32', name: 'UDSP 32', values: { ud: 'UDSP 32', amicales: AMICALES } },
      { id: 'sc99', name: 'UDSP 99', values: { ud: 'UDSP 99', amicales: AMICALES } },
    ],
    questionnaires: [{ id: 'q_adhesion', file: 'adhesion.json' }, { id: 'q_ordre', file: 'ordre.json' }],
  },
  library: { formatVersion: V, kind: 'library', questions: [], fragments: [], labelSets: [] },
  questionnaires: [adhesion, ordre],
  layouts: [
    { formatVersion: V, kind: 'layout', graph: 'q_adhesion', nodes: place(['n_benef', 'n_amicale', 'n_demande', 'n_fin']) },
    { formatVersion: V, kind: 'layout', graph: 'q_ordre', nodes: place(['m_liste', 'm_radio', 'm_vide', 'm_fin']) },
  ],
};
