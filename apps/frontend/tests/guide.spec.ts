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

test('chapter navigation preserves the header, search and list scroll across article lengths', async ({ page }) => {
  await page.goto('/guide/collections');
  if (process.env.MOCKFORGE_E2E_ADMIN_PASSWORD) {
    await page.getByLabel('Password', { exact: true }).fill(process.env.MOCKFORGE_E2E_ADMIN_PASSWORD);
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  }
  await expect(page.getByRole('heading', { name: 'Collections & CRUD' })).toBeVisible();
  const reader = page.locator('.guide-article');
  const list = page.locator('.guide-chapters');
  const nav = page.getByRole('navigation', { name: 'Guide chapters' });
  const snapshot = () => page.evaluate(() => {
    const top = (selector: string) => document.querySelector(selector)!.getBoundingClientRect().top;
    const chapters = document.querySelector<HTMLElement>('.guide-chapters')!;
    const article = document.querySelector<HTMLElement>('.guide-article')!;
    return {
      pageY: window.scrollY, headerY: top('.topbar'), titleY: top('.page-heading'), navY: top('.guide-nav'),
      searchY: top('.guide-search'), readerY: top('.guide-article'), listScroll: chapters.scrollTop,
      readerHeight: article.clientHeight, readerScroll: article.scrollTop,
      hasReaderOverflow: article.scrollHeight > article.clientHeight,
      hasListOverflow: chapters.scrollHeight > chapters.clientHeight,
    };
  });
  type Layout = Awaited<ReturnType<typeof snapshot>>;
  const stable = (before: Layout, after: Layout) => {
    for (const key of ['pageY', 'headerY', 'titleY', 'navY', 'searchY', 'readerY', 'listScroll', 'readerHeight'] as const) {
      expect(Math.abs(after[key] - before[key]), key).toBeLessThanOrEqual(1);
    }
  };
  const scrollReader = async () => {
    await reader.evaluate(el => el.scrollTop = el.scrollHeight);
    expect((await snapshot()).readerScroll).toBeGreaterThan(0);
  };
  const waitAtTop = () => expect.poll(async () => (await snapshot()).readerScroll).toBe(0);

  // A long article must overflow its own reader and not change the window height.
  const initial = await snapshot();
  expect(initial.hasReaderOverflow).toBe(true);
  expect(initial.hasListOverflow).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollHeight)).toBeLessThanOrEqual(901);

  // Scrolling the chapter list must not scroll the search label/input or page.
  await list.evaluate(el => el.scrollTop = el.scrollHeight);
  const last = nav.getByRole('link', { name: /Client integration/ });
  await last.scrollIntoViewIfNeeded();
  await scrollReader();
  const before = await snapshot();
  expect(before.listScroll).toBeGreaterThan(0);
  expect(before.searchY).toBeCloseTo(initial.searchY, 0);
  await last.click();
  await expect(page.getByRole('heading', { name: 'Client integration' })).toBeVisible();
  await waitAtTop();
  stable(before, await snapshot());

  // A very short chapter must not shrink the reading pane or clamp the page scroll.
  await list.evaluate(el => el.scrollTop = 0);
  const first = nav.getByRole('link', { name: /^Getting started/ });
  await first.scrollIntoViewIfNeeded();
  await scrollReader();
  const beforeShort = await snapshot();
  await first.click();
  await expect(page.getByRole('heading', { name: 'Getting started' })).toBeVisible();
  await waitAtTop();
  stable(beforeShort, await snapshot());

  // Browser history and article footer navigation also reset only the reading pane.
  await page.goBack();
  await expect(page.getByRole('heading', { name: 'Client integration' })).toBeVisible();
  await waitAtTop();
  stable(beforeShort, await snapshot());
  const next = reader.getByRole('link', { name: /Local setup/ });
  await next.scrollIntoViewIfNeeded();
  const beforeFooter = await snapshot();
  await next.click();
  await expect(page.getByRole('heading', { name: /Local setup/ })).toBeVisible();
  await waitAtTop();
  stable(beforeFooter, await snapshot());

  // Chapter navigation remains stable at a narrower/shorter desktop viewport in Spanish.
  await page.setViewportSize({ width: 1024, height: 660 });
  await page.getByLabel('Language').selectOption('es');
  await expect(page.getByRole('heading', { name: /Instalación local/ })).toBeVisible();
  const esNav = page.getByRole('navigation', { name: 'Capítulos de la guía' });
  const endpoint = esNav.getByRole('link', { name: /^Endpoints estáticos/ });
  await endpoint.scrollIntoViewIfNeeded();
  const shortDesktop = await snapshot();
  await endpoint.click();
  await expect(page.getByRole('heading', { name: 'Endpoints estáticos' })).toBeVisible();
  await waitAtTop();
  stable(shortDesktop, await snapshot());

  const dir = process.env.MOCKFORGE_SCREENSHOT_DIR;
  if (dir) {
    mkdirSync(dir, { recursive: true });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({ path: join(dir, 'stable-guide-desktop.png') });
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByLabel('Buscar en la documentación')).toBeAttached();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  expect(await reader.evaluate(el => getComputedStyle(el).overflowY)).not.toBe('auto');
  await esNav.getByRole('link', { name: /^Primeros pasos/ }).click();
  await expect(page.getByRole('heading', { name: 'Primeros pasos' })).toBeVisible();
});
