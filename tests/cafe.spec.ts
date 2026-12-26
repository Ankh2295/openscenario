import { expect, test, type Locator } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error;
  });
});

test('a day reconciles cash and profit, explains the outcome, and resumes after reload', async ({
  page,
}) => {
  await page.goto('./?seed=first-morning');
  await expect(page.getByRole('heading', { name: /A small café/ })).toBeVisible();
  await page.getByRole('button', { name: 'Open day 1', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Day 1, in the books.' })).toBeVisible();
  const profit = Number(
    (await page.getByTestId('report-profit').textContent())!.replace(/[^0-9.-]/g, ''),
  );
  const cash = Number((await page.getByTestId('cash').textContent())!.replace(/[^0-9.-]/g, ''));
  expect(Math.round(cash * 100)).toBe(180000 + Math.round(profit * 100));
  await expect(page.getByText('What shaped your day')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Open day 2', exact: true })).toBeVisible();
  await expect(page.getByTestId('cash')).toHaveText(
    new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cash),
  );
});

test('unaffordable and invalid decisions cannot advance the day', async ({ page }) => {
  await page.goto('./?seed=budget-check');
  await page.getByLabel('House coffee stock').fill('500');
  await page.getByLabel('Butter croissant stock').fill('500');
  await page.getByLabel('Baristas on shift').selectOption('4');
  await page.getByRole('button', { name: 'Open day 1', exact: true }).click();
  await page.getByRole('button', { name: 'Plan day 2', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Open day 2', exact: true })).toBeDisabled();
  await expect(page.getByText(/Over budget by/)).toBeVisible();
  await page.getByLabel('House coffee stock').fill('20');
  await page.getByLabel('Butter croissant stock').fill('10');
  await page.getByLabel('Baristas on shift').selectOption('1');
  await expect(page.getByRole('button', { name: 'Open day 2', exact: true })).toBeEnabled();
  await page.getByLabel('House coffee price').fill('');
  await expect(page.getByRole('button', { name: 'Open day 2', exact: true })).toBeDisabled();
});

test('challenge links reproduce outcomes and restarting requires confirmation', async ({
  page,
  context,
}) => {
  await page.goto('./?seed=shared-morning');
  await page.getByRole('button', { name: 'Open day 1', exact: true }).click();
  const firstCash = await page.getByTestId('cash').textContent();
  const other = await context.newPage();
  await other.goto('./?seed=shared-morning');
  await expect(other.getByRole('button', { name: 'Open day 2', exact: true })).toBeVisible();
  await expect(other.getByTestId('cash')).toHaveText(firstCash!);
  await page.getByRole('button', { name: 'New run', exact: true }).click();
  await page.getByRole('button', { name: 'Keep my café', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Day 1, in the books.' })).toBeVisible();
  await page.getByRole('button', { name: 'New run', exact: true }).click();
  await page.getByLabel('Challenge seed').fill('shared-morning');
  await page.getByRole('button', { name: 'Start fresh', exact: true }).click();
  await page.getByRole('button', { name: 'Open day 1', exact: true }).click();
  await expect(page.getByTestId('cash')).toHaveText(firstCash!);
});

test('backup import replays decisions and rejects corrupt data visibly', async ({ page }) => {
  await page.goto('./?seed=backup');
  await page.getByRole('button', { name: 'Open day 1', exact: true }).click();
  const saved = await page.evaluate(() => localStorage.getItem('openscenario:save:v1'));
  await page.getByLabel('Import a saved run').setInputFiles({
    name: 'invalid.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":99}'),
  });
  await expect(page.getByRole('alert')).toContainText('Could not import');
  await page.getByLabel('Import a saved run').setInputFiles({
    name: 'cafe.json',
    mimeType: 'application/json',
    buffer: Buffer.from(saved!),
  });
  await expect(page.getByRole('button', { name: 'Open day 2', exact: true })).toBeVisible();
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export run', exact: true }).click();
  expect((await downloadEvent).suggestedFilename()).toMatch(/openscenario.*\.json$/);
});

test('a full 30-day run finishes and never offers a day 31', async ({ page }) => {
  await page.goto('./?seed=full-season');
  for (let day = 1; day <= 30; day++) {
    await page.getByRole('button', { name: `Open day ${day}`, exact: true }).click();
    if (day < 30)
      await page.getByRole('button', { name: `Plan day ${day + 1}`, exact: true }).click();
  }
  await expect(
    page.getByRole('heading', { name: 'Thirty days. Your own little success story.' }),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Open day 31', exact: true })).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Thirty days. Your own little success story.' }),
  ).toBeVisible();
});

test('storage failures are explicit and the game remains playable', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new DOMException('Denied', 'SecurityError');
    };
    Storage.prototype.setItem = () => {
      throw new DOMException('Denied', 'SecurityError');
    };
  });
  await page.goto('./');
  await expect(page.getByText(/Progress cannot be saved/)).toBeVisible();
  await page.getByRole('button', { name: 'Open day 1', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Day 1, in the books.' })).toBeVisible();
});

test('a report keeps its own event styling until the next planning day', async ({ page }) => {
  await page.goto('./?seed=forecast-0');
  await expect(page.locator('.forecast-card')).toHaveClass(/forecast-cloud/);
  const title = await page.locator('#forecast-heading').textContent();
  await page.getByRole('button', { name: 'Open day 1', exact: true }).click();
  await expect(page.locator('#forecast-heading')).toHaveText(title!);
  await expect(page.locator('.forecast-card')).toHaveClass(/forecast-cloud/);
  await page.getByRole('button', { name: 'Plan day 2', exact: true }).click();
  await expect(page.locator('.forecast-card')).toHaveClass(/forecast-sun/);
});

test('a stale tab cannot replace newer saved progress', async ({ page, context }) => {
  await page.goto('./?seed=two-tabs');
  await page.getByRole('button', { name: 'Open day 1', exact: true }).click();
  await page.getByRole('button', { name: 'Plan day 2', exact: true }).click();
  const other = await context.newPage();
  await other.goto('./?seed=two-tabs');
  await other.getByRole('button', { name: 'Open day 2', exact: true }).click();
  await other.getByRole('button', { name: 'Plan day 3', exact: true }).click();
  await other.getByRole('button', { name: 'Open day 3', exact: true }).click();
  await page.getByRole('button', { name: 'Open day 2', exact: true }).click();
  const storedDays = await page.evaluate(
    () => JSON.parse(localStorage.getItem('openscenario:save:v1')!).decisions.length,
  );
  expect(storedDays).toBe(3);
  await expect(page.getByText(/another tab/i)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Day 2, in the books.' })).toBeVisible();
  await other.reload();
  await expect(other.getByRole('button', { name: 'Open day 4', exact: true })).toBeVisible();
});

test('simultaneous tab writes wait for coordination and preserve the winning run', async ({
  page,
  context,
}) => {
  await page.goto('./?seed=writer-a');
  await page.evaluate(() => {
    void navigator.locks.request(
      'openscenario:save:v1',
      () =>
        new Promise<void>((resolve) =>
          addEventListener('release-test-save-lock', () => resolve(), { once: true }),
        ),
    );
  });
  await expect
    .poll(() =>
      page.evaluate(async () =>
        (await navigator.locks.query()).held?.some((lock) => lock.name === 'openscenario:save:v1'),
      ),
    )
    .toBe(true);
  const other = await context.newPage();
  await other.goto('./?seed=writer-b');
  await Promise.all([
    page.getByRole('button', { name: 'Open day 1', exact: true }).click(),
    other.getByRole('button', { name: 'Open day 1', exact: true }).click(),
  ]);
  expect(await page.evaluate(() => localStorage.getItem('openscenario:save:v1'))).toBeNull();
  await page.evaluate(() => dispatchEvent(new Event('release-test-save-lock')));
  await expect
    .poll(() => page.evaluate(() => localStorage.getItem('openscenario:save:v1')))
    .not.toBeNull();
  const winner = await page.evaluate(
    () => JSON.parse(localStorage.getItem('openscenario:save:v1')!).seed,
  );
  const loser = winner === 'writer-a' ? other : page;
  await expect(loser.getByText(/another tab/i)).toBeVisible();
  await loser.goto('./');
  await expect(loser.getByRole('button', { name: 'Open day 2', exact: true })).toBeVisible();
  expect(
    await loser.evaluate(() => JSON.parse(localStorage.getItem('openscenario:save:v1')!).seed),
  ).toBe(winner);
});

test('browsers without cross-tab save coordination keep play available without claiming saved progress', async ({
  page,
}) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'locks', { value: undefined }));
  await page.goto('./');
  await page.getByRole('button', { name: 'Open day 1', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Day 1, in the books.' })).toBeVisible();
  await expect(page.getByText(/Progress cannot be saved/)).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('openscenario:save:v1'))).toBeNull();
});

test('a keyboard-only café day restores focus after Escape and focuses the report', async ({
  page,
}) => {
  const tabTo = async (target: Locator, key: 'Tab' | 'Shift+Tab' = 'Tab') => {
    const focused = target.and(page.locator(':focus'));
    // Bound the search if a control drops out of the tab order.
    for (let i = 0; i < 20 && !(await focused.count()); i++) await page.keyboard.press(key);
    await expect(target).toBeFocused();
  };
  const expectVisibleFocus = async (target: Locator) => {
    await expect(target).toBeFocused();
    await expect(target).toBeVisible();
    await expect(target).toBeInViewport({ ratio: 1 });
    await expect(target).not.toHaveCSS('outline-style', 'none');
  };

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./?seed=keyboard-day');
  const skip = page.getByRole('link', { name: 'Skip to your café' });
  await expect(skip).toBeAttached();
  await page.keyboard.press('Tab');
  await expectVisibleFocus(skip);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#cafe$/);
  await page.keyboard.press('Tab');
  const cafe = page.getByRole('region', { name: 'Welcome to the neighborhood.' });
  await expect(cafe.locator(':focus-visible')).toBeInViewport();

  const stock = cafe.getByRole('spinbutton', { name: 'House coffee stock' });
  await tabTo(stock);
  const order = String(Number(await stock.inputValue()) + 1);
  await page.keyboard.press('ArrowUp');
  await expect(stock).toHaveValue(order);

  for (const [button, title] of [
    ['Understand the little details', 'A little room to figure things out.'],
    ['New run', 'A fresh start?'],
  ]) {
    const invoker = cafe.getByRole('button', { name: button, exact: true });
    await tabTo(invoker, 'Shift+Tab');
    await page.keyboard.press('Enter');
    const dialog = page.getByRole('dialog', { name: title });
    await expect(dialog).toBeVisible();
    await expect(dialog.locator(':focus-visible')).toBeInViewport();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expectVisibleFocus(invoker);
    await expect(stock).toHaveValue(order);
    await expect(cafe.getByText('keyboard-day', { exact: true })).toBeVisible();
  }

  await tabTo(cafe.getByRole('button', { name: 'Open day 1', exact: true }));
  await page.keyboard.press('Enter');
  await expect(cafe.getByRole('heading', { name: 'Day 1, in the books.' })).toBeFocused();
  await expect(cafe.getByRole('row', { name: /House coffee/ })).toContainText(`/ ${order}`);
});

test('planning and reports pass automated accessibility checks without mobile overflow', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('./');
  for (const phase of ['planning', 'report']) {
    if (phase === 'report')
      await page.getByRole('button', { name: 'Open day 1', exact: true }).click();
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(result.violations).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
});
