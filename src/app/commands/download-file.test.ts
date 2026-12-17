import { beforeEach, describe, expect, it, vi } from 'vitest';
import { exampleWorkspace } from '../../../tests/reference/example';
import { exportFiles } from '../../format';
import { useStore } from '../store';
import { command, runCommand } from './index';

// EVO-033 : « Télécharger le fichier unitaire » du questionnaire actif.

const written = vi.hoisted(() => ({ downloads: [] as { name: string; data: unknown }[] }));
vi.mock('./files', async (orig) => ({
  ...(await orig<typeof import('./files')>()),
  download: (name: string, data: unknown) => void written.downloads.push({ name, data }),
}));

const st = () => useStore.getState();
const show = (key: string) => st().set((s) => void (s.activeTab = `q:${s.ws.questionnaires.find((q) => q.key === key)!.id}`));

describe('commande « Télécharger le fichier unitaire » (EVO-033)', () => {
  beforeEach(() => {
    st().loadWorkspace(exampleWorkspace());
    written.downloads.length = 0;
  });

  it('EVO-033-001 — un seul fichier, identique à celui de l’export des fichiers unitaires', () => {
    show('declaration_sinistre');
    runCommand('questionnaire.downloadFile');
    const expected = exportFiles(st().ws).find((f) => f.name === 'declaration_sinistre - 1.0.5.json')!;
    expect(written.downloads).toEqual([{ name: expected.name, data: expected.text }]);
  });

  it('EVO-033-001, EVO-033-005 — questionnaire validé : `<clé> - <version>.json`', () => {
    show('demande_remboursement');
    runCommand('questionnaire.downloadFile');
    expect(written.downloads.map((d) => d.name)).toEqual(['demande_remboursement - 1.0.4.json']);
  });

  it('EVO-033-002 — commande proposée dans la palette', () => {
    show('declaration_sinistre');
    const c = command('questionnaire.downloadFile')!;
    expect(c.hidden).toBeFalsy();
    expect(c.enabled!()).toBe(true);
  });

  it('EVO-033-003 — l’indicateur d’export ne change pas', () => {
    show('declaration_sinistre');
    st().edit(`q:${st().ws.questionnaires[0]!.id}`, (ws) => void (ws.questionnaires[0]!.title.fr = 'Changé'));
    expect(st().dirty).toBe(true);
    runCommand('questionnaire.downloadFile');
    expect(written.downloads).toHaveLength(1);
    expect(st().dirty).toBe(true);
    st().markExported();
    runCommand('questionnaire.downloadFile');
    expect(st().dirty).toBe(false);
  });

  it('EVO-033-004 — indisponible quand l’onglet actif n’est pas un questionnaire', () => {
    st().openTab('library');
    expect(command('questionnaire.downloadFile')!.enabled!()).toBe(false);
    runCommand('questionnaire.downloadFile');
    expect(written.downloads).toEqual([]);
  });
});
