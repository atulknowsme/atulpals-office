import type { Page } from '@playwright/test';

/** Stands in for Cloudflare's robot check, so tests need no network. */
export const fakeTurnstile = (page: Page) => page.route('https://challenges.cloudflare.com/**', r => r.fulfill({ contentType: 'text/javascript', body: 'window.turnstile = { render: (el, o) => { setTimeout(() => o.callback("tok"), 20); return "w"; }, reset: () => {}, remove: () => {} };' }));
export const blockStorage = (page: Page) => page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('blocked', 'SecurityError'); } }));

/** Opens something through the list that keyboards use. */
export async function open(page: Page, key: string) { await page.keyboard.press('Tab'); await page.locator(`#go-${key}`).focus(); await page.keyboard.press('Enter'); }
export async function start(page: Page, path = '/') { await page.goto(path); await page.locator('body.ready').waitFor(); await page.locator('#start').click(); }
