import { test, expect, type APIRequestContext, type Page } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const output = resolve(process.env.MOCKFORGE_PREVIEW_DIR ?? '../../docs/assets/capture');
async function post(api: APIRequestContext, path: string, data: unknown) {
  const response = await api.post(path, { data });
  expect(response.ok(), 'Create synthetic fixture at ' + path).toBe(true);
  return response.json();
}
async function capture(page: Page, name: string, fullPage = false) {
  // Preserve genuine UI and use CSS pixels for readable, compact repository screenshots.
  // Wait for the current DOM/layout to reach the compositor before capture.
  await page.evaluate(() => new Promise<void>(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  await page.screenshot({ path: join(output, name + '.png'), fullPage, scale: 'css', animations: 'disabled' });
}

test('capture public documentation with isolated synthetic data', async ({ page }) => {
  mkdirSync(output, { recursive: true });
  const api = page.request;
  const project = await post(api, '/api/projects', { name: 'Demo Store', slug: 'demo-store' });
  const ns = '/api/projects/' + project.id + '/environments';
  const dev = await post(api, ns, { name: 'Development', slug: 'dev' });
  await post(api, ns, { name: 'Quality Assurance', slug: 'qa' });
  await post(api, '/api/projects', { name: 'Example Payments', slug: 'example-payments' });
  await post(api, '/api/projects', { name: 'Sandbox Catalog', slug: 'sandbox-catalog' });
  const base = ns + '/' + dev.id;
  const workspace = '/workspace/' + project.id + '/' + dev.id + '/';
  const mock = '/mock/demo-store/dev';

  const products = [
    { id: 1, name: 'Demo notebook', price: 90, category: 'Tech' },
    { id: 2, name: 'Demo monitor', price: 40, category: 'Tech' },
    { id: 3, name: 'Demo desk lamp', price: 28, category: 'Home' },
    { id: 4, name: 'Demo mug', price: 8, category: 'Home' },
  ];
  await post(api, base + '/collections', { name: 'Products', basePath: '/api/products', enabled: true, initialRecords: products });
  const endpoints = [
    { name: 'List countries', method: 'GET', path: '/api/countries', response: [{code:'CL',name:'Chile'},{code:'AR',name:'Argentina'}] },
    { name: 'Check availability', method: 'GET', path: '/api/availability', response: { available: true }, rules: [{when:{query:{state:'missing'}},statusCode:404,response:{message:'Not found'}}] },
    { name: 'Order details', method: 'GET', path: '/api/orders/:id', response: { id: { $request: 'params.id' }, status: 'ready' }, responseMode: 'template', delayMs: 90 },
    { name: 'Create order', method: 'POST', path: '/api/orders', statusCode: 201, response: { id: 'demo-001', status: 'created' }, delayMs: 40 },
    { name: 'Processing sequence', method: 'GET', path: '/api/job', response: { state: 'pending' }, sequence: [{statusCode:202,response:{state:'pending'}},{statusCode:200,response:{state:'ready'}}], sequenceMode: 'hold' },
    { name: 'Service unavailable', method: 'GET', path: '/api/slow', statusCode: 503, response: { message: 'Synthetic service error' }, delayMs: 180 },
  ];
  for (const endpoint of endpoints) await post(api, base + '/endpoints', endpoint);
  expect((await api.patch(base + '/metrics/settings', { data: { enabled: true } })).ok()).toBe(true);

  await page.goto('/projects');
  await expect(page.getByRole('heading', { name: 'Projects', exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Demo Store/ }).click();
  await expect(page.getByText('Quality Assurance', { exact: true })).toBeVisible();
  await expect(page.getByText('Loading...', { exact: true })).not.toBeVisible();
  await capture(page, 'projects');
  // This is the existing rendered product wordmark, not a generated substitute.
  await page.locator('.brand').screenshot({ path: join(output, 'brand.png'), scale: 'device', animations: 'disabled' });

  await page.goto(workspace + 'endpoints');
  await expect(page.getByRole('row').filter({ hasText: 'Order details' })).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'Service unavailable' })).toBeVisible();
  await capture(page, 'endpoints', true);
  await page.getByRole('row').filter({ hasText: 'List countries' }).getByRole('button', { name: 'Test', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Send request' }).click();
  await expect(page.getByRole('dialog').getByText('HTTP 200')).toBeVisible();
  await expect(page.getByTestId('response-body')).toContainText('Chile');
  await capture(page, 'request');
  await page.getByRole('dialog').getByRole('button', { name: 'Close', exact: true }).click();

  await page.getByRole('link', { name: 'Collections' }).click();
  await page.getByRole('row').filter({hasText:'/api/products'}).getByRole('button',{name:'Records',exact:true}).click();
  await expect(page.getByRole('row').filter({hasText:'Demo notebook'})).toBeVisible();
  await capture(page, 'collections', true);

  // Actual loopback mock requests produce genuine dashboard metrics. No captured secrets.
  for (let i = 0; i < 12; i++) expect((await api.get(mock + '/api/products')).status()).toBe(200);
  for (let i = 0; i < 10; i++) expect((await api.get(mock + '/api/orders/' + (i+1))).status()).toBe(200);
  for (let i = 0; i < 4; i++) expect((await api.post(mock + '/api/orders', {data:{name:'Demo order'}})).status()).toBe(201);
  for (let i = 0; i < 3; i++) expect((await api.get(mock + '/api/availability?state=missing')).status()).toBe(404);
  for (let i = 0; i < 2; i++) expect((await api.get(mock + '/api/slow')).status()).toBe(503);
  await page.getByRole('link', {name:'Traffic dashboard'}).click();
  await expect(page.getByTestId('metric-total')).toHaveText('32');
  await expect(page.getByRole('row').filter({hasText:'GET /api/orders/:id'})).toBeVisible();
  await capture(page, 'dashboard', true);

  await page.getByRole('link', { name: 'Documentation', exact: true }).click();
  await expect(page.locator('.guide-article')).toBeVisible();
  await page.getByLabel('Language').selectOption('es');
  await expect(page.getByRole('navigation', {name:'Capítulos de la guía'})).toBeVisible();
  const chapter = page.getByRole('link', {name:/Rutas dinámicas y plantillas/});
  await chapter.click();
  await expect(page.getByRole('heading',{name:'Rutas dinámicas y plantillas',exact:true})).toBeVisible();
  await capture(page, 'guide', true);
});
