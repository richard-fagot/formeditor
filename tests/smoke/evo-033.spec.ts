import { test, expect, type Download, type Page } from '@playwright/test';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
import { readFileSync } from 'node:fs';
import { importExample } from './support/example';
import { menu } from './support/menus';

// EVO-033 : télécharger le fichier unitaire d'un questionnaire ; noms de fichiers sans statut ni date.
const appUrl = pathToFileURL(resolve('dist/index.html')).href;

async function open(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(appUrl);
  await expect(page.getByTestId('app-title')).toBeAttached();
  await importExample(page);
  await expect(page.getByTestId('rf__node-n_type')).toBeVisible();
  return errors;
}

async function exportAll(page: Page): Promise<Download[]> {
  const downloads: Download[] = [];
  const on = (d: Download) => downloads.push(d);
  page.on('download', on);
  await menu(page, 'Fichier', 'Exporter les fichiers unitaires');
  await expect.poll(() => downloads.length, { timeout: 10_000 }).toBeGreaterThanOrEqual(7);
  await page.waitForTimeout(500);
  page.off('download', on);
  return downloads;
}

test('EVO-033-001 / EVO-033-002 / EVO-033-003 — bouton « Fichier JSON » : un seul fichier, identique à l’export unitaire, indicateur inchangé', async ({ page }) => {
  const errors = await open(page);
  const button = page.getByTestId('download-file');
  await expect(button).toHaveText('Fichier JSON');
  const dirty = await page.getByTestId('dirty').textContent();
  const downloads: Download[] = [];
  page.on('download', (d) => downloads.push(d));
  await button.click();
  await expect.poll(() => downloads.length).toBe(1);
  await page.waitForTimeout(500);
  expect(downloads).toHaveLength(1);
  const single = downloads[0]!;
  expect(single.suggestedFilename()).toBe('declaration_sinistre - 1.0.5.json');
  await expect(page.getByTestId('dirty')).toHaveText(dirty!);

  const all = await exportAll(page);
  const same = all.find((d) => d.suggestedFilename() === 'declaration_sinistre - 1.0.5.json')!;
  expect(readFileSync(await single.path(), 'utf8')).toBe(readFileSync(await same.path(), 'utf8'));
  expect(errors).toEqual([]);
});

test('EVO-033-002 / EVO-033-004 — palette : disponible sur un questionnaire, absente ailleurs', async ({ page }) => {
  await open(page);
  await page.getByRole('tab', { name: /Demande de remboursement/ }).click();
  await page.keyboard.press('Control+k');
  const input = page.getByRole('combobox');
  await input.fill('Télécharger le fichier unitaire');
  await expect(page.getByRole('option').first()).toContainText('Télécharger le fichier unitaire');
  const download = page.waitForEvent('download');
  await page.keyboard.press('Enter');
  expect((await download).suggestedFilename()).toBe('demande_remboursement - 1.0.4.json');

  await menu(page, 'Outils', 'Bibliothèque');
  await page.keyboard.press('Control+k');
  await input.fill('Télécharger le fichier unitaire');
  await expect(page.getByRole('option').filter({ hasText: 'Télécharger le fichier unitaire' })).toHaveCount(0);
});

test('EVO-033-005 / EVO-033-006 / EVO-033-009 — export unitaire : noms sans statut ni date, projet.json aligné', async ({ page }) => {
  const errors = await open(page);
  const all = await exportAll(page);
  const names = all.map((d) => d.suggestedFilename());
  expect(names).toEqual(expect.arrayContaining([
    'declaration_sinistre - 1.0.5.json', 'declaration_sinistre - 1.0.5.layout.json',
    'demande_remboursement - 1.0.4.json', 'demande_remboursement - 1.0.4.layout.json',
  ]));
  expect(names.filter((n) => /final|provisoire|\d{8}/.test(n))).toEqual([]);
  const project = JSON.parse(readFileSync(await all.find((d) => d.suggestedFilename() === 'projet.json')!.path(), 'utf8'));
  expect(project.questionnaires.map((e: { file: string }) => e.file)).toEqual(['declaration_sinistre - 1.0.5.json', 'demande_remboursement - 1.0.4.json']);
  expect(errors).toEqual([]);
});
