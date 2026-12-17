import { test, expect, type Locator, type Page } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { importExample } from './support/example';
import { menu } from './support/menus';
import { AMICALES_31, AMICALES_32, FILTER, evo031Bundle } from './support/evo-031-project';

// EVO-031 : option dynamique filtrée et choix unique en liste déroulante.
const appUrl = pathToFileURL(resolve('dist/index.html')).href;
const RULE = '──────────';
const OTHER = 'Autre (préciser)';

/** Ouvre l'outil et importe le projet des amicales (bundle) ; renvoie les erreurs de la page. */
async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(appUrl);
  await expect(page.getByTestId('app-title')).toBeAttached();
  const chooser = page.waitForEvent('filechooser');
  await menu(page, 'Fichier', 'Importer');
  await (await chooser).setFiles({ name: 'amicales.bundle.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(evo031Bundle)) });
  await expect(page.getByLabel('Nom du projet')).toHaveValue('Amicales');
  return errors;
}

const preview = (page: Page) => page.getByTestId('preview');
const next = (page: Page) => page.getByTestId('preview-next');
const debug = (page: Page) => page.getByTestId('debug-panel');
const select = (page: Page) => preview(page).getByTestId('choice-select');
const texts = (s: Locator) => s.locator('option').allTextContents();
/** Réponses de « Valeurs courantes » (sans l'état du système). */
const answers = async (page: Page) => {
  const { sys: _sys, ...rest } = JSON.parse((await debug(page).locator('pre').textContent()) ?? '{}');
  return rest as Record<string, unknown>;
};
const node = (page: Page, id: string) => page.getByTestId(`rf__node-${id}`);

/** Prévisualisation du questionnaire « Adhésion », débogage ouvert, jusqu'à la liste des amicales. */
async function toAmicale(page: Page) {
  await page.getByRole('tab', { name: /Adhésion/ }).click();
  await page.getByTestId('view-preview').click();
  await page.getByRole('button', { name: 'Débogage' }).click();
  await preview(page).getByText('Pour une amicale').click();
  await next(page).click();
  await expect(preview(page)).toContainText('Quelle amicale ?');
}

test('EVO-031-001 EVO-031-002 EVO-031-008 EVO-031-022 EVO-031-025 EVO-031-026 EVO-031-027 EVO-031-028 EVO-031-029 EVO-031-034 EVO-031-041 — liste déroulante des amicales de l’UD, « Autre (préciser) », recalcul, débogage', async ({ page }) => {
  const errors = await open(page);
  await toAmicale(page);
  const list = select(page);

  // EVO-031-001, 022, 023, 025 — critère 1 : les 7 amicales de l'UDSP 31 dans l'ordre de la source, trait, « Autre ».
  await expect(list).toBeVisible();
  expect(await texts(list)).toEqual(['', ...AMICALES_31, RULE, OTHER]);
  await expect(list.locator('option').first()).toHaveAttribute('value', '');
  await expect(list.getByTestId('choice-select-rule')).toBeDisabled();
  // EVO-031-022, 041 : rien de choisi → entrée vide, réponse vide (obligatoire refusée comme des boutons radio non cochés).
  await expect(list).toHaveValue('');
  expect(await answers(page)).not.toHaveProperty('amicale');
  await next(page).click();
  await expect(preview(page)).toContainText('Réponse obligatoire.');
  await expect(preview(page)).toContainText('Quelle amicale ?');

  // EVO-031-034 : source filtrée et nombre d'éléments retenus.
  await expect(debug(page).getByTestId('debug-dynamic')).toHaveText([`${FILTER} → 7 élément(s) retenu(s)`]);

  // EVO-031-026 — critère 3 : « Autre » → précision juste sous la liste.
  await list.selectOption({ label: OTHER });
  const detail = preview(page).getByRole('textbox', { name: OTHER });
  await expect(detail).toBeVisible();
  const box = (await list.boundingBox())!;
  const under = (await detail.boundingBox())!;
  expect(under.y).toBeGreaterThan(box.y + box.height - 1);
  expect(under.y).toBeLessThan(box.y + box.height + 24);
  await detail.fill('Amicale de Fronton');
  await expect.poll(() => answers(page)).toMatchObject({ amicale: 'other', amicale_other: 'Amicale de Fronton' });

  // EVO-031-027 — critère 4 : autre amicale → précision masquée et retirée des réponses.
  await list.selectOption({ label: 'Amicale de Muret' });
  await expect(detail).toHaveCount(0);
  await expect.poll(() => answers(page)).toMatchObject({ amicale: 'Amicale de Muret' });
  expect(await answers(page)).not.toHaveProperty('amicale_other');

  // EVO-031-029 : liste native, flèches pour changer d'entrée.
  await list.focus();
  await page.keyboard.press('ArrowDown');
  await expect.poll(() => answers(page)).toMatchObject({ amicale: 'Amicale de Colomiers' });

  // EVO-031-008 — critère 2 : UD changée → options recalculées à l'affichage.
  await page.getByTestId('system-panel').getByLabel('sys.ud').fill('UDSP 32');
  await expect.poll(() => texts(list)).toEqual(['', ...AMICALES_32, RULE, OTHER]);
  await expect(debug(page).getByTestId('debug-dynamic')).toHaveText([`${FILTER} → 5 élément(s) retenu(s)`]);

  // EVO-031-002, 028 — critère 5 : aucune amicale pour l'UD → seulement « Autre (préciser) », sans erreur.
  await page.getByTestId('system-panel').getByLabel('sys.ud').fill('UDSP 99');
  await expect.poll(() => texts(list)).toEqual(['', OTHER]);
  await expect(list.getByTestId('choice-select-rule')).toHaveCount(0);
  await expect(debug(page).getByTestId('debug-dynamic')).toHaveText([`${FILTER} → 0 élément(s) retenu(s)`]);
  expect(errors).toEqual([]);
});

test('EVO-031-031 — champ de structure en liste déroulante, affiché selon sa condition', async ({ page }) => {
  const errors = await open(page);
  await page.getByRole('tab', { name: /Adhésion/ }).click();
  await page.getByTestId('view-preview').click();
  await preview(page).getByText('Pour vous').click();
  await next(page).click();
  await expect(preview(page)).toContainText('Bénéficiaire');
  // Critère 6 : le champ `amicale` n'apparaît que si « Pour une amicale » est choisi.
  await expect(select(page)).toHaveCount(0);
  await preview(page).getByText('Pour une amicale').click();
  await expect(select(page)).toBeVisible();
  expect(await texts(select(page))).toEqual(['', ...AMICALES_31, RULE, OTHER]);
  await preview(page).getByText('Pour vous').click();
  await expect(select(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('EVO-031-023 EVO-031-024 EVO-031-025 EVO-031-030 EVO-031-038 EVO-031-042 — ordre des entrées, groupes, « Ne sais pas », liste vide ; mêmes réponses qu’en boutons radio', async ({ page }) => {
  const errors = await open(page);
  await page.getByRole('tab', { name: /Ordre/ }).click();
  await page.getByTestId('view-preview').click();
  await page.getByRole('button', { name: 'Débogage' }).click();
  const list = select(page);

  // EVO-031-023, 024, 025 : statique, groupe (intertitre non sélectionnable), groupe vide absent, trait, « Autre », « Ne sais pas ».
  expect(await texts(list)).toEqual(['', 'Rouge', 'Bleu', 'Vert', RULE, OTHER, 'Ne sais pas']);
  await expect(list.locator('optgroup')).toHaveCount(1);
  await expect(list.locator('optgroup')).toHaveAttribute('label', 'Froides');
  expect(await list.locator('optgroup option').allTextContents()).toEqual(['Bleu', 'Vert']);

  // EVO-031-030 : mêmes valeurs, mêmes contrôles qu'en boutons radio (page suivante, même question).
  await next(page).click();
  await expect(preview(page)).toContainText('Réponse obligatoire.');
  await list.selectOption({ label: 'Vert' });
  await expect(debug(page)).toContainText('"couleur": "vert"');
  await expect(debug(page)).toContainText('"couleur_group": "Froides"');
  await list.selectOption({ label: 'Ne sais pas' });
  await expect(debug(page)).toContainText('"couleur_nsp": true');
  await expect(list).toHaveValue('nsp');
  await list.selectOption({ label: 'Vert' });
  await next(page).click();
  await expect(preview(page)).toContainText('Couleur en boutons');
  await next(page).click();
  await expect(preview(page)).toContainText('Réponse obligatoire.');
  await preview(page).getByText('Vert').click();
  await expect(debug(page)).toContainText('"teinte": "vert"');
  await expect(debug(page)).toContainText('"teinte_group": "Froides"');

  // EVO-031-038 : boutons radio inchangés (ordre ; trait avant « Autre » car un groupe est affiché).
  await expect(preview(page).locator('[role=radiogroup] label')).toHaveText(['Rouge', 'Bleu', 'Vert', OTHER, 'Ne sais pas']);
  await expect(preview(page).getByTestId('choice-other-apart')).toHaveCount(1);
  await expect(preview(page).getByTestId('choice-select')).toHaveCount(0);

  // EVO-031-042 : aucune option visible, sans « Autre » : seulement l'entrée vide.
  await page.getByTestId('system-panel').getByLabel('sys.ud').fill('UDSP 99');
  await next(page).click();
  await expect(preview(page)).toContainText('Liste sans « Autre »');
  expect(await texts(list)).toEqual(['']);
  expect(errors).toEqual([]);
});

test('EVO-031-017 EVO-031-018 EVO-031-020 EVO-031-021 EVO-031-032 EVO-031-033 EVO-031-040 — réglage « Présentation », icône du logigramme, changement de type', async ({ page }) => {
  const errors = await open(page);
  await page.getByRole('tab', { name: /Adhésion/ }).click();

  // EVO-031-020 : icône sur le nœud de la question ; EVO-031-021 : sur la ligne du champ de structure.
  const icon = node(page, 'n_amicale').getByTestId('dropdown-icon');
  await expect(icon).toHaveAttribute('title', 'Liste déroulante');
  await expect(node(page, 'n_benef').getByTestId('dropdown-icon')).toHaveCount(0);
  const fieldIcon = node(page, 'n_demande').getByTestId('dropdown-icon');
  await expect(fieldIcon).toHaveCount(1);
  await expect(fieldIcon).toHaveAttribute('title', 'Liste déroulante');
  await expect(node(page, 'n_demande').locator('li', { has: page.getByTestId('dropdown-icon') })).toContainText('Amicale concernée');

  // EVO-031-017 : liste « Présentation » de la section du choix unique.
  await node(page, 'n_amicale').click();
  const presentation = page.getByTestId('choice-presentation');
  await expect(presentation).toHaveValue('dropdown');
  expect(await presentation.locator('option').allTextContents()).toEqual(['Boutons radio (par défaut)', 'Liste déroulante']);
  await presentation.selectOption({ label: 'Boutons radio (par défaut)' });
  await expect(icon).toHaveCount(0);
  await presentation.selectOption({ label: 'Liste déroulante' });
  await expect(node(page, 'n_amicale').getByTestId('dropdown-icon')).toHaveCount(1);

  // EVO-031-032, 040 : choix multiple → plus de réglage ni d'icône ; EVO-031-033 : retour en choix unique → boutons radio.
  await page.getByTestId('diagram').focus();
  await page.keyboard.press('m');
  await expect(page.getByTestId('choice-presentation')).toHaveCount(0);
  await expect(node(page, 'n_amicale').getByTestId('dropdown-icon')).toHaveCount(0);
  await page.keyboard.press('u');
  await expect(page.getByTestId('choice-presentation')).toHaveValue('');
  await expect(node(page, 'n_amicale').getByTestId('dropdown-icon')).toHaveCount(0);

  // EVO-031-018 : réglage proposé pour un champ de structure de type choix unique.
  await node(page, 'n_demande').click();
  await expect(page.getByTestId('choice-presentation')).toHaveCount(2);
  await expect(page.getByTestId('choice-presentation').nth(1)).toHaveValue('dropdown');
  expect(errors).toEqual([]);
});

test('EVO-031-009 EVO-031-010 EVO-031-012 EVO-031-013 — source filtrée éditée en saisie rapide et dans « Liste », erreurs signalées', async ({ page }) => {
  const errors = await open(page);
  await page.getByRole('tab', { name: /Ordre/ }).click();
  await node(page, 'm_vide').click();
  const quick = page.getByTestId('options-quick');
  // EVO-031-009 : la saisie rapide et le champ « Liste » montrent la source complète.
  await expect(quick).toHaveValue(`$${FILTER}`);
  const entry = page.getByTestId('option-entry');
  await entry.locator('summary').click();
  const from = entry.locator('.cm-content').first();
  await expect(from).toHaveText(FILTER);

  // EVO-031-010 : une ligne `$…` avec filtre crée une entrée dynamique de source = texte après `$`.
  await quick.fill("$sys.amicales[ud = 'UDSP 32']\nAucune");
  await expect(entry).toHaveCount(2);
  await expect(entry.first()).toContainText('(dynamique)');
  await entry.first().evaluate((d) => void ((d as HTMLDetailsElement).open = true));
  await expect(entry.first().locator('.cm-content').first()).toHaveText("sys.amicales[ud = 'UDSP 32']");

  // EVO-031-012 : erreur de syntaxe soulignée en rouge dans « Liste ».
  await entry.first().locator('.cm-content').first().click();
  await page.keyboard.press('End');
  await page.keyboard.press('Backspace');
  await expect(entry.first().locator('.cm-lintRange-error')).toHaveCount(1);
  await expect(entry.first().locator('.cm-lintRange-error')).toHaveCSS('background-image', /url/);

  // EVO-031-013 : nom inconnu dans le filtre → « Référence inconnue » dans « Problèmes ».
  await quick.fill('$sys.amicales[udd = sys.ud]');
  await expect(page.getByTestId('problems')).toContainText('Référence inconnue « sys.amicales.udd »');
  expect(errors).toEqual([]);
});

test('EVO-031-039 EVO-031-038 — un projet antérieur s’ouvre sans modification, en boutons radio', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(appUrl);
  await expect(page.getByTestId('app-title')).toBeAttached();
  await importExample(page);
  await expect(page.getByTestId('dropdown-icon')).toHaveCount(0);
  await page.getByTestId('rf__node-n_lien').click();
  await expect(page.getByTestId('choice-presentation')).toHaveValue('');
  expect(errors).toEqual([]);
});
