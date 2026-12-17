import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

test('bilingual guide supports search, copy, demo provisioning and mobile layout', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/projects');
  if (process.env.MOCKFORGE_E2E_ADMIN_PASSWORD) {
    await page.getByLabel('Password', { exact: true }).fill(process.env.MOCKFORGE_E2E_ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  }
  await page.getByRole('link', { name: 'Documentation', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Getting started' })).toBeVisible();
  const search = page.getByLabel('Search documentation');
  await search.fill('countries');
  const nav = page.getByRole('navigation', { name: 'Guide chapters' });
  await nav.getByRole('link', { name: /Static endpoints/ }).click();
  await expect(page.getByRole('heading', { name: 'Static endpoints' })).toBeVisible();
  await page.getByRole('button', { name: 'Copy example: Response JSON' }).click();
  await expect(page.getByRole('button', { name: 'Copy example: Response JSON' })).toHaveText('Copied');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(JSON.parse(clipboard)).toEqual([{ code: 'CL', name: 'Chile' }, { code: 'AR', name: 'Argentina' }]);
  await search.fill('zz-no-match');
  await expect(page.getByText('No matching chapters. Try another search.')).toBeVisible();
  await search.fill('');
  await page.getByLabel('Language').selectOption('es');
  await expect(page.getByRole('heading', { name: 'Endpoints estáticos' })).toBeVisible();
  expect(await page.locator('article pre').first().innerText()).toBe(clipboard);
  const esSearch = page.getByLabel('Buscar en la documentación');
  await esSearch.fill('autenticacion');
  await page.getByRole('navigation', { name: 'Capítulos de la guía' }).getByRole('link', { name: /Autenticación y claves API/ }).click();
  await expect(page.getByRole('heading', { name: 'Autenticación y claves API' })).toBeVisible();
  await esSearch.fill('');
  await page.getByRole('button', { name: 'Crear proyecto de ejemplo' }).click();
  const demoBase = page.getByTestId('demo-base');
  await expect(demoBase).toContainText('/mock/demo-store-');
  const base = (await demoBase.innerText()).trim();
  expect(base).toMatch(/\/mock\/demo-store-[a-f0-9]{16}\/dev$/);
  await expect(page.locator('article pre').first()).toContainText(base);
  await page.getByRole('link', { name: /Abrir espacio de trabajo de ejemplo/ }).click();
  await expect(page.getByRole('row').filter({ hasText: 'List countries' })).toBeVisible();
  await page.getByRole('row').filter({ hasText: 'List countries' }).getByRole('button', { name: 'Probar', exact: true }).click();
  await page.getByRole('button', { name: 'Enviar solicitud' }).click();
  await expect(page.getByTestId('response-body')).toContainText('Chile');
  await page.getByRole('dialog').getByRole('button', { name: 'Cerrar', exact: true }).click();
  await page.getByRole('link', { name: 'Documentación', exact: true }).click();
  await expect(demoBase).toHaveText(base);
  await page.getByRole('navigation', { name: 'Capítulos de la guía' }).getByRole('link', { name: /Colecciones y CRUD/ }).click();
  await expect(page.getByRole('heading', { name: 'Colecciones y CRUD' })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const dir = process.env.MOCKFORGE_SCREENSHOT_DIR;
  if (dir) {
    mkdirSync(dir, { recursive: true });
    await page.screenshot({ path: join(dir, 'guide-mobile.png'), fullPage: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({ path: join(dir, 'guide-desktop.png'), fullPage: true });
  }
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Colecciones y CRUD' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Documentación', exact: true })).toBeVisible();
});
