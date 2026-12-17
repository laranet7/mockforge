import { test, expect, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

async function screenshot(page: Page, name: string) {
  const dir = process.env.MOCKFORGE_SCREENSHOT_DIR;
  if (!dir) return;
  mkdirSync(dir, { recursive: true }); await page.screenshot({ path: join(dir, name + '.png'), fullPage: true });
}
async function createWorkspace(page: Page, name: string) {
  await page.goto('/projects');
  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'New project' }).click();
  const project = page.getByRole('dialog');
  await project.getByLabel('Name', { exact: true }).fill(name);
  await project.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'New environment' }).click();
  const environment = page.getByRole('dialog');
  await environment.getByLabel('Name', { exact: true }).fill('Dev');
  await environment.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('link', { name: 'Open' }).click();
  await expect(page.getByRole('heading', { name: 'Static endpoints', exact: true })).toBeVisible();
}
async function setJson(page: Page, text: string) {
  const editor = page.getByRole('dialog').locator('mf-json-editor .monaco-editor');
  await expect(editor).toBeVisible({ timeout: 20000 });
  await editor.locator('.view-lines').click();
  await page.keyboard.press('Control+Home');
  await page.keyboard.press('Control+Shift+End');
  await page.keyboard.press('Backspace');
  await expect(page.getByRole('dialog').locator('mf-json-editor textarea[hidden]')).toHaveValue('');
  await page.keyboard.insertText(text);
  await expect(page.getByRole('dialog').locator('mf-json-editor textarea[hidden]')).toHaveValue(text);
}
test('creates namespaces, edits a static response through Monaco and tests real HTTP responses', async ({ page }) => {
  await createWorkspace(page, 'Demo Store');
  await page.getByRole('button', { name: 'New endpoint' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill('List products');
  await setJson(page, '{invalid');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('JSON is invalid.');
  await setJson(page, '[{"id":1,"name":"Notebook"}]');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  const row = page.getByRole('row').filter({ hasText: 'List products' });
  await expect(row).toBeVisible();
  await screenshot(page, 'static-endpoints');
  await row.getByRole('button', { name: 'Test', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByRole('dialog').getByText('HTTP 200')).toBeVisible();
  await expect(page.getByTestId('response-body')).toContainText('Notebook');
  await screenshot(page, 'request-test');
  await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();
  await row.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByRole('dialog').getByLabel('HTTP status').fill('503');
  await page.getByRole('dialog').getByRole('button', { name: 'Save', exact: true }).click();
  await expect(row).toContainText('503');
  await row.getByRole('button', { name: 'Enabled', exact: true }).click();
  await expect(row.getByRole('button', { name: 'Disabled', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('row').filter({ hasText: 'List products' })).toContainText('Disabled');
});

test('creates persistent collection, updates records, resets data and verifies runtime', async ({ page }) => {
  await createWorkspace(page, 'Inventory Demo');
  await page.getByRole('link', { name: 'Collections' }).click();
  await page.getByRole('button', { name: 'New collection' }).first().click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Name', { exact: true }).fill('Products');
  await setJson(page, '[{"id":1,"name":"Demo notebook"},{"id":2,"name":"Demo monitor"}]');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  const collection = page.getByRole('row').filter({ hasText: '/api/products' });
  await expect(collection).toBeVisible();
  await collection.getByRole('button', { name: 'Records', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'Demo notebook' })).toBeVisible();
  await page.getByRole('row').filter({ hasText: 'Demo notebook' }).getByRole('button', { name: 'Edit', exact: true }).click();
  await setJson(page, '{"id":1,"name":"Updated notebook"}');
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'Updated notebook' })).toBeVisible();
  await page.getByRole('button', { name: 'New record' }).click();
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'New record' })).toBeVisible();
  await screenshot(page, 'collections-records');
  await page.getByLabel('Search records').fill('Updated');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'New record' })).toHaveCount(0);
  await page.getByLabel('Search records').fill('');
  await page.getByRole('button', { name: 'Apply', exact: true }).click();
  await collection.getByRole('button', { name: 'Reset', exact: true }).click();
  await dialog.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.getByRole('row').filter({ hasText: 'Demo notebook' })).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Updated notebook' })).toHaveCount(0);
  await collection.getByRole('button', { name: 'Test', exact: true }).click();
  await dialog.getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByTestId('response-body')).toContainText('Demo notebook');
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByLabel('Language').selectOption('es');
  await expect(page.getByRole('heading', { name: 'Colecciones', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Colecciones', exact: true })).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('button', { name: 'Nueva colección' }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await screenshot(page, 'mobile-collections');
});
