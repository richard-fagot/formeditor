import { test, expect, type Page } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { menu } from './support/menus';

// EVO-032 : contrôles moins stricts sur les options dynamiques (cas RC).
const appUrl = pathToFileURL(resolve('dist/index.html')).href;
const V = 15;
const fr = (s: string) => ({ fr: s });
const C = "responsable = 'amicale'";

/** responsable ─C→ nom_amicale → proprietaire_bien ; responsable ─sinon→ proprietaire_bien (entrées `sys.ud` et `nom_amicale` sous C). */
const bundle = {
  formatVersion: V,
  kind: 'bundle',
  project: {
    formatVersion: V, kind: 'project', id: 'p_rc', name: 'RC', languages: ['fr'], defaultLanguage: 'fr',
    systemState: [{ name: 'ud', type: 'text', example: 'UDSP 31' }], scenarios: [], questionnaires: [],
  },
  library: { formatVersion: V, kind: 'library', questions: [], fragments: [], labelSets: [] },
  questionnaires: [{
    formatVersion: V, kind: 'questionnaire', id: 'q_rc', key: 'rc', title: fr('RC'), start: 'n_resp',
    nodes: [
      {
        kind: 'question', id: 'n_resp', key: 'responsable', label: fr('Responsable ?'), type: 'single', required: true,
        options: [{ value: 'amicale', label: fr('Une amicale') }, { value: 'udsp', label: fr('L’UDSP') }],
      },
      { kind: 'question', id: 'n_amic', key: 'nom_amicale', label: fr('Nom de l’amicale'), type: 'text' },
      {
        kind: 'question', id: 'n_prop', key: 'proprietaire_bien', label: fr('À qui appartient le bien ?'), type: 'single',
        options: [{ from: 'sys.ud' }, { from: 'nom_amicale', when: C }],
      },
      { kind: 'end', id: 'n_fin', message: fr('Merci.') },
    ],
    edges: [
      { id: 'e1', from: 'n_resp', to: 'n_amic', when: C },
      { id: 'e2', from: 'n_resp', to: 'n_prop' },
      { id: 'e3', from: 'n_amic', to: 'n_prop' },
      { id: 'e4', from: 'n_prop', to: 'n_fin' },
    ],
  }],
  layouts: [{
    formatVersion: V, kind: 'layout', graph: 'q_rc',
    nodes: Object.fromEntries(['n_resp', 'n_amic', 'n_prop', 'n_fin'].map((id, i) => [id, { x: 0, y: i * 220 }])),
  }],
};

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(appUrl);
  await expect(page.getByTestId('app-title')).toBeAttached();
  const chooser = page.waitForEvent('filechooser');
  await menu(page, 'Fichier', 'Importer');
  await (await chooser).setFiles({ name: 'rc.bundle.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(bundle)) });
  await expect(page.getByLabel('Nom du projet')).toHaveValue('RC');
  return errors;
}

const preview = (page: Page) => page.getByTestId('preview');
const next = (page: Page) => page.getByTestId('preview-next');

test('EVO-032-021 EVO-032-005 EVO-032-007 — cas RC : aucun des trois avertissements ; `sys.ud` donne une option, nom d’amicale vide aucune', async ({ page }) => {
  const errors = await open(page);
  await page.getByRole('tab', { name: /RC/ }).click();
  // EVO-032-021 : ni « n’est pas une liste » ni « n’est pas posée sur tous les chemins ».
  await expect(page.getByTestId('rf__node-n_prop')).toBeVisible();
  const problems = page.getByTestId('problems');
  await expect(problems).not.toContainText('n’est pas une liste');
  await expect(problems).not.toContainText('n’est pas posée sur tous les chemins');

  await page.getByTestId('view-preview').click();
  await preview(page).getByText('Une amicale').click();
  await next(page).click();
  await expect(preview(page)).toContainText('Nom de l’amicale');
  await next(page).click(); // nom d'amicale laissé vide
  await expect(preview(page)).toContainText('À qui appartient le bien ?');
  // EVO-032-005 : `sys.ud` = « UDSP 31 » → une option « UDSP 31 » ; EVO-032-007 : nom d'amicale vide → aucune option.
  const radios = preview(page).getByRole('radio');
  await expect(radios).toHaveCount(1);
  await expect(preview(page).getByRole('radio', { name: 'UDSP 31' })).toBeVisible();
  expect(errors).toEqual([]);
});
