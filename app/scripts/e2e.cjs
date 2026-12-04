// Browser test helper. Usage in a test script:  const { open, signin } = require('<repo>/app/scripts/e2e.cjs');
// Needs `npm run dev` writing its log to /tmp/dev.log (sign-in codes print there without RESEND_API_KEY).
const { chromium } = require('playwright'); const fs = require('fs');
const BASE = process.env.BASE ?? 'http://localhost:3000'; const sleep = ms => new Promise(r => setTimeout(r, ms));
let n = 0;
/** New page with its own fake IP, so the per-IP sign-in limit (10 codes/hour) never trips during tests. */
async function open(browser, opts = {}) { return browser.newPage({ viewport: { width: 1440, height: 900 }, ...opts, extraHTTPHeaders: { 'x-forwarded-for': `10.9.${Date.now() % 250}.${++n}` } }); }
/** Signs in by reading the code from the dev log. Run `delete from login_codes` first if a user hit 5 codes/hour. */
async function signin(page, email, next = '/account') {
  await page.goto(`${BASE}/signin?next=${next}`); await page.fill('#email', email); await page.keyboard.press('Enter');
  await page.waitForSelector('#code'); await sleep(600);
  const m = [...fs.readFileSync('/tmp/dev.log', 'utf8').matchAll(new RegExp(`code for ${email.replace(/[.+]/g, '\\$&')}: (\\d{6})`, 'g'))].pop();
  await page.fill('#code', m[1]); await page.keyboard.press('Enter'); await page.waitForURL(u => !u.pathname.startsWith('/signin'));
}
module.exports = { chromium, open, signin, sleep, BASE };
