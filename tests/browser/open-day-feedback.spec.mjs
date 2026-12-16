import { test, expect } from '@playwright/test';
import { active, afterURL, setup } from './helpers.mjs';

if (active('open-day')) test.describe('Open Day feedback', () => {
  test.beforeEach(async ({ page }) => {
    await setup(page, 'zh');
    await page.route('**/api/open-day/current', route => route.fulfill({
      json: { feedback: { id: 'test', eventDate: '2026-12-18', locationZh: '成都', locationEn: 'Chengdu' } },
    }));
    await page.goto(afterURL + '/open-day/feedback/?lang=zh');
    for (const name of ['q0', 'q1', 'q2']) await page.locator(`input[name="${name}"]`).first().check();
  });

  test('a comma in the domain shows a field error without submitting', async ({ page }) => {
    const posts = [];
    await page.route('**/api/open-day/feedback', route => {
      posts.push(route.request().postDataJSON());
      return route.fulfill({ json: { ok: true } });
    });
    await page.locator('#email').fill('visitor@example.org,com');
    await page.locator('#send').click();
    await expect(page.locator('#email-error')).toBeVisible();
    expect(posts).toHaveLength(0);
  });

  test('pending answers stay locked and a failed request can be edited and retried', async ({ page }) => {
    const first = Promise.withResolvers();
    const retry = Promise.withResolvers();
    const posts = [];
    await page.route('**/api/open-day/feedback', async route => {
      posts.push(route.request().postDataJSON());
      const status = await (posts.length === 1 ? first : retry).promise;
      await route.fulfill({ status, json: { ok: status === 201 } });
    });
    const email = page.locator('#email');
    const subscribe = page.locator('#subscribe');
    const send = page.locator('#send');
    await email.fill('first@example.org');
    await subscribe.check();
    await send.click();
    await expect.poll(() => posts.length).toBe(1);
    await expect(page.locator('#survey :is(input,button):enabled')).toHaveCount(0);
    // Send a real pointer click without waiting for the disabled checkbox to unlock.
    await page.locator('#agreement').click({ force: true });
    await expect(subscribe).toBeChecked();
    first.resolve(503);
    await expect(page.locator('#save-error')).toBeVisible();
    await expect(page.locator('#survey :is(input,button):disabled')).toHaveCount(0);
    await expect(email).toHaveValue('first@example.org');
    await expect(subscribe).toBeChecked();
    await expect(page.locator('#questions :checked')).toHaveCount(3);

    await subscribe.uncheck();
    await email.fill('second+event@example.org');
    await page.locator('input[name="q1"]').nth(1).check();
    await send.click();
    await expect.poll(() => posts.length).toBe(2);
    await expect(subscribe).toBeDisabled();
    await expect(subscribe).not.toBeChecked();
    retry.resolve(201);
    await expect(page.locator('#result h1')).toHaveText('感谢来到现场。');
    expect(posts).toEqual([
      { sessionId: 'test', interests: [1], identity: 1, preferences: [1], email: 'first@example.org', subscribed: true },
      { sessionId: 'test', interests: [1], identity: 2, preferences: [1], email: 'second+event@example.org', subscribed: false },
    ]);
  });
});
