import type { Page } from '@playwright/test';

/** Choisit un item d'un menu de la barre de projet (« Fichier », « Questionnaire », « Outils », EVO-030). */
export async function menu(page: Page, name: string, item: string) {
  await page.getByRole('banner').getByRole('button', { name, exact: true }).click();
  await page.getByRole('menu').getByRole('menuitem', { name: item, exact: true }).click();
}
