import { describe, expect, it } from 'vitest';
import { exampleWorkspace } from '../../tests/reference/example';
import type { Question, SingleChoiceQuestion, StructureQuestion } from '../core/model';
import { exportFiles, importFiles } from './files';
import { validateDocument } from './validate';

const FILTER = 'sys.sinistres[nature = sys.nom_assure and date <= $$.date_sinistre]';
const node = (ws: ReturnType<typeof exampleWorkspace>, id: string) => ws.questionnaires[0]!.nodes.find((n) => n.id === id) as unknown as Question;

/** `sinistre_lie` en liste déroulante avec une source filtrée ; un champ de structure en liste déroulante (EVO-031). */
function workspace() {
  const ws = structuredClone(exampleWorkspace());
  const lien = node(ws, 'n_lien') as SingleChoiceQuestion;
  lien.presentation = 'dropdown';
  (lien.options[0] as { from: string }).from = FILTER;
  const victimes = node(ws, 'n_victimes') as StructureQuestion;
  victimes.fields.push({ id: 'f_lien', key: 'lien', label: { fr: 'Lien' }, type: 'single', presentation: 'dropdown', options: [{ from: FILTER }] });
  return ws;
}

describe('EVO-031 : export et import', () => {
  it('EVO-031-035 — la source filtrée est exportée telle que saisie et restituée à l’identique', () => {
    const files = exportFiles(workspace());
    const text = files.find((f) => f.name.startsWith('declaration_sinistre') && !f.name.includes('layout'))!.text;
    expect(text).toContain(JSON.stringify(FILTER));
    const back = importFiles(files).workspace!;
    const lien = node(back, 'n_lien') as SingleChoiceQuestion;
    expect((lien.options[0] as { from: string }).from).toBe(FILTER);
    expect(exportFiles(back)).toEqual(files);
  });

  it('EVO-031-036 — le réglage « Liste déroulante » est exporté (question et champ) et restitué', () => {
    const files = exportFiles(workspace());
    const doc = JSON.parse(files.find((f) => f.name.startsWith('declaration_sinistre') && !f.name.includes('layout'))!.text);
    expect(validateDocument(doc)).toEqual([]);
    const back = importFiles(files).workspace!;
    expect((node(back, 'n_lien') as SingleChoiceQuestion).presentation).toBe('dropdown');
    expect((node(back, 'n_victimes') as StructureQuestion).fields.at(-1)).toMatchObject({ key: 'lien', presentation: 'dropdown' });
    // Choix multiple : réglage refusé par le schéma.
    const bad = structuredClone(doc);
    const canaux = bad.nodes.find((n: { id: string }) => n.id === 'n_canaux');
    canaux.presentation = 'dropdown';
    expect(validateDocument(bad)).not.toEqual([]);
  });

  it('EVO-031-039 — un projet antérieur (sans réglage) s’ouvre sans modification ni migration', () => {
    const files = exportFiles(exampleWorkspace());
    const back = importFiles(files);
    expect(back.errors).toEqual([]);
    expect(exportFiles(back.workspace!)).toEqual(files);
    expect((node(back.workspace!, 'n_lien') as SingleChoiceQuestion).presentation).toBeUndefined();
  });
});

describe('EVO-031 : projet des tests de fumée', () => {
  it('bundle valide', async () => {
    const { evo031Bundle } = await import('../../tests/smoke/support/evo-031-project');
    expect(validateDocument(evo031Bundle)).toEqual([]);
    expect(importFiles([{ name: 'a.bundle.json', text: JSON.stringify(evo031Bundle) }]).errors).toEqual([]);
  });
});
