import { test, expect, type Page } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { EXAMPLE_FILES, importExample } from './support/example';
import { menu } from './support/menus';

// EVO-030 : bande d'onglets sans commandes ; menus « Fichier », « Questionnaire », « Outils » de la barre de projet.
const appUrl = pathToFileURL(resolve('dist/index.html')).href;

async function open(page: Page, example = true) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(appUrl);
  await expect(page.getByTestId('app-title')).toBeAttached();
  if (example) await importExample(page);
  return errors;
}

const tab = (page: Page, name: RegExp | string) => page.getByRole('tab', { name });
const strip = (page: Page) => page.getByTestId('tab-strip');
const bar = (page: Page) => page.getByRole('banner');
const menuButton = (page: Page, name: string) => bar(page).getByRole('button', { name, exact: true });
const items = (page: Page) => page.getByRole('menu').getByRole('menuitem');

/** Ouvre le menu et rend les libellés de ses items, puis le referme. */
async function menuItems(page: Page, name: string) {
  await menuButton(page, name).click();
  // Libellé seul, sans la pastille éventuelle.
  const texts = await items(page).evaluateAll((els) => els.map((e) => e.firstElementChild?.textContent ?? ''));
  await page.keyboard.press('Escape');
  return texts;
}

/** Vrai si l'onglet est entièrement visible dans la bande. */
async function fullyVisible(page: Page, name: RegExp | string) {
  const s = (await strip(page).boundingBox())!;
  const b = (await tab(page, name).boundingBox())!;
  return b.x >= s.x - 0.5 && b.x + b.width <= s.x + s.width + 0.5;
}

/** Crée `n` questionnaires par Fichier > Nouveau, puis renomme leurs titres pour les distinguer. */
async function manyTabs(page: Page, n: number) {
  for (let i = 0; i < n; i++) await menu(page, 'Fichier', 'Nouveau');
  await expect(page.getByRole('tab', { name: /Questionnaire sans titre/ })).toHaveCount(n);
}

test('EVO-030-001, EVO-030-002 — la bande ne porte que des onglets ouverts, sans « + », réouverture ni liens', async ({ page }) => {
  const errors = await open(page);
  // Questionnaire fermé : aucune trace dans la bande.
  const declaration = tab(page, /Déclaration de sinistre/);
  await declaration.hover();
  await declaration.getByRole('button', { name: 'Fermer l’onglet' }).click();
  await expect(declaration).toHaveCount(0);
  await expect(strip(page)).not.toContainText('Déclaration de sinistre');
  // Vues outils et fragment ouverts : des onglets.
  for (const view of ['Bibliothèque', 'État du système', 'Commentaires', 'Paramètres']) await menu(page, 'Outils', view);
  await tab(page, /Demande de remboursement/).click();
  await page.getByTestId('rf__node-n_ident').getByTestId('fragment-open').click();
  await expect(page.getByTestId('fragment-view')).toBeVisible();
  const nav = page.getByRole('navigation').filter({ has: strip(page) });
  await expect(strip(page).getByRole('tab')).toHaveCount(6);
  // Seuls boutons de la bande : les croix de fermeture des onglets (aucune flèche, tout tient).
  const buttons = await nav.getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? e.textContent));
  expect(buttons).toEqual(Array(6).fill('Fermer l’onglet'));
  await expect(nav.getByRole('button', { name: /Nouveau questionnaire|Bibliothèque|État du système|Commentaires/ })).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('EVO-030-003, EVO-030-004, EVO-030-006 — défilement à la molette, flèches aux bords cachés, aucune sans débordement', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 700 });
  const errors = await open(page);
  // EVO-030-006 : tout tient, aucune flèche.
  await expect(page.getByTestId('tabs-left')).toBeHidden();
  await expect(page.getByTestId('tabs-right')).toBeHidden();
  await manyTabs(page, 10);
  // EVO-030-003 : la bande déborde sans élargir la fenêtre.
  const sizes = await strip(page).evaluate((el) => ({ scroll: el.scrollWidth, client: el.clientWidth, nav: el.parentElement!.getBoundingClientRect().right, win: window.innerWidth }));
  expect(sizes.scroll).toBeGreaterThan(sizes.client);
  expect(sizes.nav).toBeLessThanOrEqual(sizes.win);
  // Premier onglet actif : bande au début, flèche à droite seulement.
  await tab(page, /Déclaration de sinistre/).click();
  await expect.poll(() => strip(page).evaluate((el) => el.scrollLeft)).toBe(0);
  await expect(page.getByTestId('tabs-left')).toBeHidden();
  await expect(page.getByTestId('tabs-right')).toBeVisible();
  // Molette : défilement horizontal.
  await strip(page).hover();
  await page.mouse.wheel(0, 200);
  await expect.poll(() => strip(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await expect(page.getByTestId('tabs-left')).toBeVisible();
  // EVO-030-004 : flèches.
  await page.getByTestId('tabs-left').click();
  await expect.poll(() => strip(page).evaluate((el) => el.scrollLeft)).toBe(0);
  await expect(page.getByTestId('tabs-left')).toBeHidden();
  await page.getByTestId('tabs-right').click();
  await expect.poll(() => strip(page).evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  await expect(page.getByTestId('tabs-left')).toBeVisible();
  // Fin de bande : plus de flèche à droite.
  await strip(page).evaluate((el) => { el.scrollLeft = el.scrollWidth; });
  await expect(page.getByTestId('tabs-right')).toBeHidden();
  await expect(page.getByTestId('tabs-left')).toBeVisible();
  // Retour à une bande qui tient : plus aucune flèche.
  await page.setViewportSize({ width: 3000, height: 700 });
  await expect(page.getByTestId('tabs-left')).toBeHidden();
  await expect(page.getByTestId('tabs-right')).toBeHidden();
  expect(errors).toEqual([]);
});

test('EVO-030-005 — l’onglet activé (menu, raccourci, commande, clic) devient entièrement visible', async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 700 });
  const errors = await open(page);
  await manyTabs(page, 10);
  // Menu « Questionnaire » : le premier onglet, caché à gauche après la création des autres.
  expect(await fullyVisible(page, /Déclaration de sinistre/)).toBe(false);
  await menu(page, 'Questionnaire', 'Déclaration de sinistre');
  await expect.poll(() => fullyVisible(page, /Déclaration de sinistre/)).toBe(true);
  // Raccourci : onglet précédent depuis le premier, donc le dernier.
  await page.keyboard.press('Alt+ArrowLeft');
  const last = page.getByRole('tab').last();
  await expect(last).toHaveAttribute('aria-selected', 'true');
  const lastName = (await last.textContent())!;
  await expect.poll(async () => {
    const s = (await strip(page).boundingBox())!;
    const b = (await last.boundingBox())!;
    return b.x + b.width <= s.x + s.width + 0.5 && b.x >= s.x - 0.5;
  }).toBe(true);
  expect(lastName).toContain('Questionnaire sans titre');
  // Commande (palette) : Bibliothèque, ajoutée en fin de bande.
  await menu(page, 'Questionnaire', 'Demande de remboursement');
  await expect.poll(() => fullyVisible(page, /Demande de remboursement/)).toBe(true);
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox').fill('Bibliothèque');
  await page.keyboard.press('Enter');
  await expect(tab(page, /Bibliothèque/)).toHaveAttribute('aria-selected', 'true');
  await expect.poll(() => fullyVisible(page, /Bibliothèque/)).toBe(true);
  // Clic sur un onglet partiellement visible au bord.
  await page.getByTestId('tabs-left').click();
  const partial = await page.getByRole('tab').evaluateAll((els) => {
    const s = document.querySelector('[data-testid="tab-strip"]')!.getBoundingClientRect();
    const i = els.findIndex((e) => { const b = e.getBoundingClientRect(); return b.right > s.right + 1 && b.left < s.right - 10; });
    return i;
  });
  expect(partial).toBeGreaterThanOrEqual(0);
  const target = page.getByRole('tab').nth(partial);
  await target.dispatchEvent('click'); // sans le défilement préalable de Playwright
  await expect(target).toHaveAttribute('aria-selected', 'true');
  await expect.poll(async () => {
    const s = (await strip(page).boundingBox())!;
    const b = (await target.boundingBox())!;
    return b.x + b.width <= s.x + s.width + 0.5 && b.x >= s.x - 0.5;
  }).toBe(true);
  expect(errors).toEqual([]);
});

test('EVO-030-007, EVO-030-008, EVO-030-009, EVO-030-010, EVO-030-027 — menu « Fichier » : items, ordre, commandes ; plus de boutons isolés', async ({ page }) => {
  const errors = await open(page);
  // EVO-030-007 : items dans l'ordre.
  expect(await menuItems(page, 'Fichier')).toEqual(['Nouveau', 'Nouveau projet', 'Importer', 'Exporter le bundle', 'Exporter les fichiers unitaires']);
  // EVO-030-010 : plus de boutons isolés ; EVO-030-027 : indicateur d'export, Fichier, Questionnaire.
  for (const name of ['Nouveau projet', 'Ouvrir / importer…', 'Exporter (bundle)', 'Exporter les fichiers unitaires']) {
    await expect(bar(page).getByRole('button', { name })).toHaveCount(0);
  }
  await expect(bar(page).getByTitle('Exporter les fichiers unitaires')).toHaveCount(0);
  const dirty = (await page.getByTestId('dirty').boundingBox())!;
  const file = (await menuButton(page, 'Fichier').boundingBox())!;
  const questionnaire = (await menuButton(page, 'Questionnaire').boundingBox())!;
  expect(dirty.x + dirty.width).toBeLessThanOrEqual(file.x);
  expect(file.x + file.width).toBeLessThanOrEqual(questionnaire.x);
  const names = await bar(page).getByRole('button').evaluateAll((els) => els.map((e) => e.getAttribute('aria-label') ?? e.textContent?.replace(/[▾\d]|Ctrl\+K/g, '').trim()));
  expect(names).toEqual(['Fichier', 'Questionnaire', 'Outils', 'Palette de commandes']);
  // EVO-030-008 : Nouveau → Nouveau questionnaire.
  await menu(page, 'Fichier', 'Nouveau');
  await expect(tab(page, /Questionnaire sans titre/)).toHaveAttribute('aria-selected', 'true');
  // EVO-030-009 : Exporter le bundle, Exporter les fichiers unitaires, Importer, Nouveau projet.
  const bundle = page.waitForEvent('download');
  await menu(page, 'Fichier', 'Exporter le bundle');
  expect((await bundle).suggestedFilename()).toBe('declarations_de_sinistre.bundle.json');
  const unit = page.waitForEvent('download');
  await menu(page, 'Fichier', 'Exporter les fichiers unitaires');
  expect((await unit).suggestedFilename()).toBe('projet.json');
  await menu(page, 'Fichier', 'Nouveau projet');
  await expect(page.getByLabel('Nom du projet')).toHaveValue('Nouveau projet');
  const chooser = page.waitForEvent('filechooser');
  await menu(page, 'Fichier', 'Importer');
  await (await chooser).setFiles(EXAMPLE_FILES);
  await expect(page.getByLabel('Nom du projet')).toHaveValue('Déclarations de sinistre');
  expect(errors).toEqual([]);
});

test('EVO-030-011, EVO-030-012, EVO-030-013, EVO-030-014 — menu « Questionnaire » : un item par questionnaire, titre seul, ouvrir ou activer', async ({ page }) => {
  const errors = await open(page);
  const declaration = tab(page, /Déclaration de sinistre/);
  await declaration.hover();
  await declaration.getByRole('button', { name: 'Fermer l’onglet' }).click();
  // EVO-030-011, 012 : ouvert ou fermé, ordre du projet, titre seul (le formulaire validé n'a pas de marqueur).
  await menuButton(page, 'Questionnaire').click();
  await expect(items(page)).toHaveText(['Déclaration de sinistre', 'Demande de remboursement']);
  await expect(page.getByRole('menu').getByTestId('validated-badge')).toHaveCount(0);
  await page.keyboard.press('Escape');
  // EVO-030-012 : langue du contenu.
  await page.getByLabel('Langue du contenu').selectOption('en');
  expect(await menuItems(page, 'Questionnaire')).toEqual(['Claim declaration', 'Refund request']);
  await page.getByLabel('Langue du contenu').selectOption('fr');
  // EVO-030-013 : questionnaire fermé → onglet rouvert et actif.
  await menu(page, 'Questionnaire', 'Déclaration de sinistre');
  await expect(declaration).toHaveAttribute('aria-selected', 'true');
  // EVO-030-014 : questionnaire ouvert → activé, sans second onglet.
  await menu(page, 'Questionnaire', 'Demande de remboursement');
  await expect(tab(page, /Demande de remboursement/)).toHaveCount(1);
  await expect(tab(page, /Demande de remboursement/)).toHaveAttribute('aria-selected', 'true');
  await menu(page, 'Questionnaire', 'Déclaration de sinistre');
  await expect(declaration).toHaveCount(1);
  await expect(declaration).toHaveAttribute('aria-selected', 'true');
  expect(errors).toEqual([]);
});

test('EVO-030-015, EVO-030-016 — clic droit sur un item : Dupliquer, Supprimer ; le menu suit création, duplication, suppression, renommage', async ({ page }) => {
  const errors = await open(page);
  // EVO-030-015 : Dupliquer depuis l'item d'un questionnaire fermé.
  const declaration = tab(page, /Déclaration de sinistre/);
  await declaration.hover();
  await declaration.getByRole('button', { name: 'Fermer l’onglet' }).click();
  await menuButton(page, 'Questionnaire').click();
  await items(page).filter({ hasText: 'Déclaration de sinistre' }).click({ button: 'right' });
  await expect(items(page)).toHaveText(['Dupliquer', 'Supprimer']);
  await page.getByRole('menuitem', { name: 'Dupliquer' }).click();
  // EVO-030-016 : duplication reflétée.
  expect(await menuItems(page, 'Questionnaire')).toEqual(['Déclaration de sinistre', 'Copie de Déclaration de sinistre', 'Demande de remboursement']);
  // EVO-030-015 : Supprimer, avec confirmation ; EVO-030-016 : suppression reflétée.
  await menuButton(page, 'Questionnaire').click();
  await items(page).filter({ hasText: /^Déclaration de sinistre$/ }).click({ button: 'right' });
  page.once('dialog', (d) => void d.accept());
  await page.getByRole('menuitem', { name: 'Supprimer' }).click();
  expect(await menuItems(page, 'Questionnaire')).toEqual(['Copie de Déclaration de sinistre', 'Demande de remboursement']);
  // Création reflétée.
  await menu(page, 'Fichier', 'Nouveau');
  expect(await menuItems(page, 'Questionnaire')).toEqual(['Copie de Déclaration de sinistre', 'Demande de remboursement', 'Questionnaire sans titre']);
  // Renommage (titre) reflété.
  await menu(page, 'Questionnaire', 'Copie de Déclaration de sinistre');
  await page.getByTestId('diagram').locator('.react-flow__pane').click({ position: { x: 20, y: 20 } });
  await page.getByText('Titre du questionnaire', { exact: true }).locator('..').getByLabel('fr', { exact: true }).fill('Déclaration renommée');
  await page.getByLabel('Nom du projet').click();
  expect(await menuItems(page, 'Questionnaire')).toEqual(['Déclaration renommée', 'Demande de remboursement', 'Questionnaire sans titre']);
  expect(errors).toEqual([]);
});

test('EVO-030-017, EVO-030-018, EVO-030-020 — menu « Outils » : place, items, ouvrir ou activer ; plus d’engrenage', async ({ page }) => {
  const errors = await open(page);
  // EVO-030-017 : items dans l'ordre, bouton avant les sélecteurs de langue.
  expect(await menuItems(page, 'Outils')).toEqual(['Bibliothèque', 'État du système', 'Commentaires', 'Paramètres']);
  const tools = (await menuButton(page, 'Outils').boundingBox())!;
  const questionnaire = (await menuButton(page, 'Questionnaire').boundingBox())!;
  const lang = (await page.getByLabel('Langue du contenu').boundingBox())!;
  expect(questionnaire.x).toBeLessThan(tools.x);
  expect(tools.x + tools.width).toBeLessThanOrEqual(lang.x);
  // EVO-030-018 : ouvre l'onglet, puis l'active sans le dupliquer.
  for (const [item, name] of [['Bibliothèque', /Bibliothèque/], ['État du système', /État du système/], ['Commentaires', /Commentaires/], ['Paramètres', /Paramètres/]] as const) {
    await menu(page, 'Outils', item);
    await expect(tab(page, name)).toHaveAttribute('aria-selected', 'true');
  }
  await menu(page, 'Outils', 'Bibliothèque');
  await expect(tab(page, /Bibliothèque/)).toHaveCount(1);
  await expect(tab(page, /Bibliothèque/)).toHaveAttribute('aria-selected', 'true');
  // EVO-030-020 : plus d'engrenage ; la palette reste.
  await expect(page.getByTestId('open-settings')).toHaveCount(0);
  await expect(bar(page).getByRole('button', { name: 'Paramètres' })).toHaveCount(0);
  await expect(page.getByTestId('palette-button')).toBeVisible();
  await page.getByTestId('palette-button').click();
  await expect(page.getByRole('combobox')).toBeFocused();
  expect(errors).toEqual([]);
});

test('EVO-030-019, EVO-030-026 — pastille des éléments inutilisés : item « Bibliothèque », bouton « Outils » tant que l’onglet est fermé', async ({ page }) => {
  const errors = await open(page);
  // Exemple : une question inutilisée.
  await expect(menuButton(page, 'Outils').getByTestId('unused-total')).toHaveText('1');
  await menuButton(page, 'Outils').click();
  await expect(items(page).filter({ hasText: 'Bibliothèque' }).getByTestId('unused-total')).toHaveText('1');
  await page.getByRole('menuitem', { name: 'Bibliothèque' }).click();
  // Onglet ouvert : plus de pastille sur « Outils », pastille sur l'onglet (EVO-030-024) et l'item.
  await expect(menuButton(page, 'Outils').getByTestId('unused-total')).toHaveCount(0);
  await expect(tab(page, /Bibliothèque/).getByTestId('unused-total')).toHaveText('1');
  await menuButton(page, 'Outils').click();
  await expect(items(page).filter({ hasText: 'Bibliothèque' }).getByTestId('unused-total')).toHaveText('1');
  await page.keyboard.press('Escape');
  // Onglet refermé : la pastille revient sur « Outils ».
  const library = tab(page, /Bibliothèque/);
  await library.hover();
  await library.getByRole('button', { name: 'Fermer l’onglet' }).click();
  await expect(menuButton(page, 'Outils').getByTestId('unused-total')).toHaveText('1');
  // Sans élément inutilisé : aucune pastille.
  await menu(page, 'Fichier', 'Nouveau projet');
  await expect(menuButton(page, 'Outils').getByTestId('unused-total')).toHaveCount(0);
  await menuButton(page, 'Outils').click();
  await expect(page.getByRole('menu').getByTestId('unused-total')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('EVO-030-021 — menus au clavier : Entrée ou Espace pour ouvrir, flèches pour parcourir, Échap pour fermer', async ({ page }) => {
  const errors = await open(page);
  const file = menuButton(page, 'Fichier');
  await file.focus();
  await page.keyboard.press('Enter');
  await expect(items(page).first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(items(page).nth(1)).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await expect(items(page).last()).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(file).toBeFocused();
  // Espace, puis Entrée sur un item : exécution.
  const tools = menuButton(page, 'Outils');
  await tools.focus();
  await page.keyboard.press(' ');
  await expect(items(page).first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(tab(page, /État du système/)).toHaveAttribute('aria-selected', 'true');
  // Questionnaire : flèche bas sur le bouton ouvre aussi le menu.
  await menuButton(page, 'Questionnaire').focus();
  await page.keyboard.press('Enter');
  await expect(items(page).first()).toHaveText('Déclaration de sinistre');
  await expect(items(page).first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(tab(page, /Demande de remboursement/)).toHaveAttribute('aria-selected', 'true');
  expect(errors).toEqual([]);
});

test('EVO-030-022 — libellés des menus et items fixes en anglais', async ({ page }) => {
  const errors = await open(page, false);
  await page.getByLabel('Langue de l’interface').selectOption('en');
  await expect(menuButton(page, 'File')).toBeVisible();
  expect(await menuItems(page, 'File')).toEqual(['New', 'New project', 'Import', 'Export bundle', 'Export separate files']);
  await expect(menuButton(page, 'Questionnaire')).toBeVisible();
  expect(await menuItems(page, 'Tools')).toEqual(['Library', 'System state', 'Comments', 'Settings']);
  await page.getByLabel('Interface language').selectOption('fr');
  await expect(menuButton(page, 'Fichier')).toBeVisible();
  await expect(menuButton(page, 'Outils')).toBeVisible();
  expect(errors).toEqual([]);
});

test('EVO-030-023 — commandes, palette et raccourcis inchangés', async ({ page }) => {
  const errors = await open(page);
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox');
  for (const label of ['Nouveau questionnaire', 'Nouveau projet', 'Ouvrir / importer…', 'Exporter (bundle)', 'Exporter les fichiers unitaires', 'Bibliothèque', 'État du système', 'Commentaires', 'Paramètres']) {
    await input.fill(label);
    await expect(page.getByRole('option').filter({ hasText: label }).first()).toBeVisible();
  }
  await page.keyboard.press('Escape');
  const download = page.waitForEvent('download');
  await page.keyboard.press('Control+s');
  expect((await download).suggestedFilename()).toBe('declarations_de_sinistre.bundle.json');
  expect(errors).toEqual([]);
});

test('EVO-030-024 — onglets : croix, clic droit, marqueur « Validé », icône des fragments, pastille Bibliothèque', async ({ page }) => {
  const errors = await open(page);
  const refund = tab(page, /Demande de remboursement/);
  await expect(refund.getByTestId('validated-badge')).toHaveText('Validé');
  // Clic droit : Dupliquer, Supprimer.
  await refund.click({ button: 'right' });
  await expect(items(page)).toHaveText(['Dupliquer', 'Supprimer']);
  await page.keyboard.press('Escape');
  // Fragment : icône.
  await refund.click();
  await page.getByTestId('rf__node-n_ident').getByTestId('fragment-open').click();
  const fragment = page.getByRole('tab', { selected: true });
  await expect(fragment.locator('svg.text-amber-600')).toHaveCount(1);
  // Pastille sur l'onglet Bibliothèque.
  await menu(page, 'Outils', 'Bibliothèque');
  await expect(tab(page, /Bibliothèque/).getByTestId('unused-total')).toHaveText('1');
  // Croix.
  await refund.hover();
  await refund.getByRole('button', { name: 'Fermer l’onglet' }).click();
  await expect(refund).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('EVO-030-025 — onglet suivant / précédent : parcours circulaire des seuls onglets de la bande', async ({ page }) => {
  const errors = await open(page);
  const declaration = tab(page, /Déclaration de sinistre/);
  await menu(page, 'Outils', 'État du système');
  // Bande : Déclaration, Demande, État du système ; on ferme Demande (elle reste au menu « Questionnaire »).
  const refund = tab(page, /Demande de remboursement/);
  await refund.hover();
  await refund.getByRole('button', { name: 'Fermer l’onglet' }).click();
  const names = async () => (await page.getByRole('tab', { selected: true }).textContent())!;
  await declaration.click();
  const seen: string[] = [];
  for (let i = 0; i < 3; i++) {
    await page.keyboard.press('Control+Tab');
    seen.push(await names());
  }
  expect(seen[0]).toContain('État du système');
  expect(seen[1]).toContain('Déclaration de sinistre');
  expect(seen[2]).toContain('État du système');
  await page.keyboard.press('Alt+ArrowLeft');
  expect(await names()).toContain('Déclaration de sinistre');
  await page.keyboard.press('Alt+ArrowLeft');
  expect(await names()).toContain('État du système');
  await expect(refund).toHaveCount(0);
  expect(errors).toEqual([]);
});
