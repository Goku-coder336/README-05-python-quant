const { chromium, open, signin, sleep, BASE } = require('/workspace/README-05-python-quant/app/scripts/e2e.cjs');
const { execSync } = require('child_process');
const SHOTS = '/workspace/README-05-python-quant/screenshots';
const PSQL = 'postgres://ut:ut@localhost/ut';
const results = [];
const log = (name, ok, detail = '') => { results.push(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' :: ' + detail : ''}`); console.log(results[results.length - 1]); };
const sideways = async p => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
function track(page, errs) {
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
}
(async () => {
  const browser = await chromium.launch();
  const phoneErrs = [], vendErrs = [];
  // Check 2: customer on phone creates request
  const cust = await open(browser, { viewport: { width: 390, height: 844 } });
  track(cust, phoneErrs);
  await signin(cust, 'cust@example.test', '/account');
  await cust.goto(`${BASE}/quotes/new`);
  await cust.selectOption('#cityId', { label: 'Kochi' });
  await cust.selectOption('#categoryId', { label: 'Photographers' });
  await cust.fill('#eventDate', '2026-12-20');
  await cust.fill('#guests', '300');
  await cust.fill('#venueArea', 'Kakkanad');
  await cust.fill('#budgetMin', '30000');
  await cust.fill('#budgetMax', '80000');
  await cust.fill('#details', 'Wedding photography, 8 hours, two photographers please');
  await cust.click('button:has-text("Ask for quotes")');
  try { await cust.waitForURL(/\/quotes\/q-/, { timeout: 15000 }); } catch (e) {}
  const reqUrl = cust.url();
  const reqId = new URL(reqUrl).pathname.split('/').pop();
  const empty = await cust.locator('text=No quotes yet').count();
  log('2 submit request and redirect', /\/quotes\/q-/.test(reqUrl) && empty > 0, reqUrl.includes('/quotes/q-') ? `url ${reqUrl}, empty state ${empty ? 'shown' : 'missing'}` : `url ${reqUrl}`);
  const sw2 = await sideways(cust);
  log('2 no sideways scroll at 390', sw2 <= 0, `overflow ${sw2}px`);
  // Check 3: notification job
  let job = '';
  try { job = execSync(`curl -s -H 'Authorization: Bearer localtest' ${BASE}/api/jobs/notifications`).toString(); } catch (e) { job = String(e); }
  await sleep(500);
  const devlog = require('fs').readFileSync('/tmp/dev.log', 'utf8');
  const emailOk = /owner@example\.test/.test(devlog) && /quote/i.test(devlog.slice(devlog.lastIndexOf('owner@example.test') - 2000 < 0 ? 0 : devlog.lastIndexOf('owner@example.test') - 2000));
  const quoteLines = devlog.split('\n').filter(l => /quote/i.test(l) && /owner@example\.test|to:|subject/i.test(l)).slice(-3);
  log('3 notification job sends quote email to owner', emailOk, `job response ${job.slice(0, 160)} | log lines: ${quoteLines.join(' || ').slice(0, 300) || 'none'}`);
  // Check 4: owner quotes on desktop
  const owner = await open(browser, { viewport: { width: 1440, height: 900 } });
  track(owner, vendErrs);
  await signin(owner, 'owner@example.test', '/account');
  await owner.goto(`${BASE}/vendor/lumen-frames`);
  const hasSection = await owner.locator('text=Quote requests near you').count();
  const hasReq = await owner.locator('text=Wedding photography, 8 hours').count();
  log('4a vendor page shows Quote requests near you with request', hasSection > 0 && hasReq > 0, `section ${hasSection}, request ${hasReq}`);
  const section = owner.locator('section[aria-labelledby="qr"]');
  await section.locator('summary').first().click();
  const form = section.locator('form').first();
  await form.locator('input[name="total"]').fill('60000');
  await form.locator('select[name="dateFree"]').selectOption('yes');
  await form.locator('textarea[name="included"]').fill('Two photographers, 8 hours, 400 edited photos');
  await form.locator('textarea[name="notIncluded"]').fill('Album printing');
  await form.locator('button').click();
  await owner.waitForSelector('text=Quote saved', { timeout: 15000 }).then(() => log('4b submit quote shows success', true), e => log('4b submit quote shows success', false, 'no "Quote saved" status; ' + (e.message.split('\n')[0])));
  await owner.locator('section[aria-labelledby="qr"]').screenshot({ path: `${SHOTS}/quotes-vendor.png` }).catch(e => console.log('shot fail', e.message));
  await owner.setViewportSize({ width: 1440, height: 900 });
  log('4c second vendor quote', true, 'skipped: kayal-sound is not photography (per task)');
  // Check 5: customer compares and chooses
  await cust.setViewportSize({ width: 390, height: 844 });
  await cust.goto(`${BASE}/quotes/${reqId}`);
  await cust.waitForLoadState('networkidle');
  const body = await cust.locator('body').innerText();
  const priceOk = body.includes('₹60,000');
  const incOk = body.includes('Two photographers, 8 hours, 400 edited photos');
  const ratingOk = body.includes('No reviews yet');
  log('5a compare page shows quote', priceOk && incOk && ratingOk, `price ${priceOk}, included ${incOk}, rating ${ratingOk}`);
  await cust.screenshot({ path: `${SHOTS}/quotes-phone.png`, fullPage: true });
  const sw5 = await sideways(cust);
  log('7a no sideways page scroll at 390 (customer)', sw5 <= 0, `overflow ${sw5}px`);
  await cust.click('button:has-text("Choose this quote")');
  await cust.waitForSelector('text=You chose', { timeout: 15000 }).then(() => log('5b choose shows chosen message', true), e => log('5b choose shows chosen message', false, e.message.split('\n')[0]));
  const chooseLeft = await cust.locator('button:has-text("Choose this quote")').count();
  log('5c no other choose buttons', chooseLeft === 0, `remaining ${chooseLeft}`);
  const st = execSync(`psql ${PSQL} -Atc "select status from quote_requests where id='${reqId}'"`).toString().trim();
  log('5d db status chosen', st === 'chosen', `status=${st}`);
  // Check 6: stranger2
  const stranger = await open(browser, { viewport: { width: 1440, height: 900 } });
  await signin(stranger, 'stranger2@example.test', '/account');
  const resp = await stranger.goto(`${BASE}/quotes/${reqId}`);
  await stranger.waitForLoadState('networkidle');
  const sb = await stranger.locator('body').innerText();
  const leaked = sb.includes('₹60,000') || sb.includes('Two photographers, 8 hours') || sb.includes('Lumen');
  log('6 stranger cannot see quote table', !leaked, `status ${resp && resp.status()}, url ${stranger.url()}, leaked ${leaked}`);
  const allErrs = [...phoneErrs, ...vendErrs].filter(e => !/favicon|Failed to load resource: the server responded with a status of 404/.test(e));
  log('page errors', allErrs.length === 0, allErrs.slice(0, 5).join(' | ') || 'none');
  await browser.close();
  console.log('\nSUMMARY\n' + results.join('\n'));
})().catch(e => { console.error('SCRIPT ERROR', e.message); process.exit(1); });
