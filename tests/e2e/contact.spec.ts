import type { Page, Route } from '@playwright/test';
import {
  THEMES,
  TURNSTILE_STUB,
  allowConsole,
  expect,
  freeze,
  open,
  test,
} from '../helpers/fixtures';

// WEEK-4-PLAN Task 2 (FR-16–20, FR-38): 06 Contact. /api/contact is a Pages Function (unit-tested in
// functions/api/contact.spec.ts); here it is routed, and Turnstile is a stub that passes at once.

async function stubTurnstile(page: Page): Promise<string[]> {
  const loads: string[] = [];
  await page.route(/challenges\.cloudflare\.com/, (r) => {
    loads.push(r.request().url());
    return r.fulfill({ contentType: 'text/javascript', body: TURNSTILE_STUB });
  });
  return loads;
}

const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 1024;

async function toContact(page: Page): Promise<void> {
  await open(page, '/');
  await page.locator('#contact').scrollIntoViewIfNeeded();
  // Hydrated: the clock fills on the first browser frame.
  await expect(page.locator('.ct__clock')).not.toBeEmpty();
}

async function fill(page: Page, type = 'website'): Promise<void> {
  await page.getByLabel('Name', { exact: true }).fill('Asha Nair');
  await page.getByLabel('Email', { exact: true }).fill('asha@company.com');
  if (isMobile(page)) await page.locator('#ct-type').selectOption(type);
  else await page.locator(`.ct__chip:has(input[value="${type}"])`).click();
  await page
    .getByLabel('Message', { exact: true })
    .fill('I need a fast site for my clinic, ready by March.');
}

for (const theme of THEMES) {
  test.describe(`contact · ${theme}`, () => {
    test.use({ theme });

    test('local time: "It’s 11:28 PM" in Asia/Kolkata, prerendered empty', async ({
      page,
      request,
    }) => {
      await freeze(page);
      await toContact(page);
      await expect(page.locator('.ct__clock')).toHaveText('11:28 PM');
      const html = await (await request.get('/')).text();
      // Empty but for Angular's empty-text marker: no build-time clock in the HTML.
      expect(html).toMatch(/class="ct__clock">(<!--[^>]*-->)?<\/strong>/);
    });

    test('submit empty: 4 errors, focus on Name, summary announced', async ({ page }) => {
      await stubTurnstile(page);
      await toContact(page);
      await page.locator('.ct__send').click();
      // The type error exists for the chips (desktop) and the select (mobile); one is displayed.
      await expect(page.locator('.ct__err:visible')).toHaveCount(4);
      await expect(page.getByLabel('Name', { exact: true })).toBeFocused();
      await expect(page.getByLabel('Name', { exact: true })).toHaveAttribute(
        'aria-invalid',
        'true',
      );
      await expect(page.getByLabel('Name', { exact: true })).toHaveAttribute(
        'aria-describedby',
        'ct-name-err',
      );
      await expect(page.getByRole('alert')).toHaveText(
        /Please fix: Name, Email, I’m looking for, Message\./,
      );
    });

    test('blur shows that field’s error only', async ({ page }) => {
      await toContact(page);
      await page.getByLabel('Email', { exact: true }).fill('a@b');
      await page.getByLabel('Email', { exact: true }).blur();
      await expect(page.locator('#ct-email-err')).toHaveText(
        'Enter a full email, like name@example.com',
      );
      await expect(page.locator('.ct__err:visible')).toHaveCount(1);
    });

    test('valid submit: "Sending…", then the success panel, focused', async ({ page }) => {
      await stubTurnstile(page);
      let body: Record<string, string> = {};
      let release = () => undefined as void;
      const held = new Promise<void>((r) => (release = r));
      await page.route('**/api/contact', async (r: Route) => {
        body = r.request().postDataJSON() as Record<string, string>;
        await held;
        await r.fulfill({ status: 200, json: { ok: true } });
      });
      await toContact(page);
      await fill(page);
      await page.locator('.ct__send').click();
      await expect(page.locator('.ct__send')).toHaveText('Sending…');
      await expect(page.locator('.ct__send')).toBeDisabled();
      await expect(page.locator('form.ct__form')).toHaveAttribute('aria-busy', 'true');
      await expect.poll(() => body['token'], { timeout: 10_000 }).toBe('XXXX.DUMMY.TOKEN.XXXX');
      release();
      const ok = page.locator('.ct__ok');
      await expect(ok).toHaveText(/Thanks — I’ll reply within \[24\] hours\./);
      await expect(ok).toBeFocused();
      expect(body).toMatchObject({
        name: 'Asha Nair',
        email: 'asha@company.com',
        type: 'website',
        company: '',
      });
      // Sent no sooner than 3 s after the form was ready (the server rejects faster ones).
      expect(Date.now() - Number(body['t'])).toBeGreaterThanOrEqual(3000);
    });

    test('server error: banner with the email, values kept', async ({ page, consoleProblems }) => {
      await stubTurnstile(page);
      await page.route('**/api/contact', (r) => r.fulfill({ status: 502, json: { ok: false } }));
      await toContact(page);
      await fill(page);
      await page.locator('.ct__send').click();
      const banner = page.locator('.ct__banner');
      await expect(banner).toBeVisible({ timeout: 10_000 });
      await expect(banner).toContainText('Something went wrong. Email me directly:');
      await expect(banner.locator('a')).toHaveAttribute('href', /^mailto:/);
      await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Asha Nair');
      await expect(page.getByLabel('Message', { exact: true })).toHaveValue(/clinic/);
      await expect(page.locator('.ct__send')).toBeEnabled();
      allowConsole(consoleProblems, /status of 502/);
    });

    test('budget: hidden and not submitted for a full-time hire', async ({ page }) => {
      test.skip(isMobile(page), 'no budget field on mobile (HomeMobile board)');
      await stubTurnstile(page);
      let body: Record<string, string> = {};
      await page.route('**/api/contact', async (r) => {
        body = r.request().postDataJSON() as Record<string, string>;
        await r.fulfill({ status: 200, json: { ok: true } });
      });
      await toContact(page);
      await expect(page.locator('#ct-budget')).toBeVisible();
      await fill(page, 'hire');
      await expect(page.locator('#ct-budget')).toHaveCount(0);
      await expect(page.locator('.ct__chip.is-on')).toHaveText('A full-time hire');
      await page.locator('.ct__send').click();
      await expect(page.locator('.ct__ok')).toBeVisible({ timeout: 10_000 });
      expect(body['type']).toBe('hire');
      expect(body['budget']).toBe('');
    });
  });
}

test('Turnstile is not requested until the form is near', async ({ page }) => {
  const loads = await stubTurnstile(page);
  await open(page, '/');
  await page.waitForTimeout(1500);
  expect(loads).toEqual([]);
  await page.locator('#contact form').scrollIntoViewIfNeeded();
  await expect.poll(() => loads.length).toBe(1);
});

// One page each: a second navigation would abort the first page's lazy chunks (Firefox logs it).
test('no-JS round trip: ?sent=1 shows the success panel', async ({ page }) => {
  await open(page, '/?sent=1#contact');
  await expect(page.locator('.ct__ok')).toBeVisible();
});

test('no-JS round trip: ?error=1 shows the error banner', async ({ page }) => {
  await open(page, '/?error=1#contact');
  await expect(page.locator('.ct__banner')).toBeVisible();
});

test('the form is a real POST to /api/contact without JS', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('/');
  const form = page.locator('form.ct__form');
  await expect(form).toHaveAttribute('method', 'post');
  await expect(form).toHaveAttribute('action', '/api/contact');
  await expect(page.locator('.ct__noscript')).toBeVisible();
  for (const name of ['name', 'email', 'type', 'message', 'company', 't'])
    expect(await form.locator(`[name="${name}"]`).count(), name).toBeGreaterThan(0);
  await ctx.close();
});

test('Copy email copies SITE.email and says so', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'clipboard permissions are Chromium-only in Playwright');
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await toContact(page);
  const btn = isMobile(page) ? page.locator('.ct__links--m button') : page.locator('.ct__copy');
  await btn.click();
  await expect(btn).toContainText('Copied ✓');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('[you@email.com]');
});
