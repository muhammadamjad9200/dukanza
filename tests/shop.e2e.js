// Uses the real app like a shopkeeper. Run: node tests/shop.e2e.js [folder for screenshots]
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert/strict');
const dir = path.join(__dirname, '../docs'), out = process.argv[2];
const types = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', woff2: 'font/woff2', webmanifest: 'application/manifest+json' };
(async () => {
  const srv = http.createServer((q, r) => { const f = path.join(dir, decodeURI(q.url.split('?')[0]).replace(/\/$/, '/index.html')); if (!f.startsWith(dir) || !fs.existsSync(f)) return r.writeHead(404).end(); r.writeHead(200, { 'content-type': types[f.split('.').pop()] }); fs.createReadStream(f).pipe(r); }).listen(0);
  const url = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true }); ctx.setDefaultTimeout(8000);
  const p = await ctx.newPage(), errors = []; p.on('pageerror', e => errors.push(e.message)); p.on('console', m => m.type() === 'error' && errors.push(m.text()));
  const shot = async n => { if (out) { await p.waitForTimeout(250); await p.screenshot({ path: `${out}/${n}.png` }); } };
  const act = (a, x = '') => p.locator(`[data-a="${a}"]${x}`).first(), ev = s => p.evaluate(s), ok = m => console.log('ok  ' + m);
  const wide = async n => assert(await ev('document.documentElement.scrollWidth<=innerWidth'), 'sideways scroll: ' + n);
  await p.goto(url); await p.waitForSelector('.tile'); await shot('1-bill-phone');
  for (const l of ['en', 'ro', 'ur']) { await act('lang', `[data-v=${l}]`).click(); for (const v of ['bill', 'khata', 'stock', 'reports', 'shop']) { await act('go', `[data-v=${v}]`).click(); await wide(l + v); assert(!/undefined|NaN|\{\w\}/.test(await p.innerText('body')), 'broken text ' + l + v); if (l !== 'ro') await shot(`${l}-${v}`); } }
  await act('lang', '[data-v=en]').click(); ok('all screens in 3 languages, no sideways scroll');

  // start own shop, empty
  await act('go', '[data-v=bill]').click(); await p.waitForSelector('.tile'); await act('startMine').click(); await p.locator('#ask button[value="1"]').click(); await p.waitForFunction(() => !shop().sample && document.activeElement.id === 'f-name'); await p.waitForTimeout(300); assert.equal(await ev('document.activeElement.id'), 'f-name'); await p.fill('#f-name', 'Test <b>Store'); await p.click('form[data-f=shop] .pri'); await p.waitForFunction(() => document.querySelector('#shopname').textContent === 'Test <b>Store');
  const item = async o => { await act('go', '[data-v=stock]').click(); await act('editItem').click(); await p.click('details summary'); for (const k in o) k === 'unit' ? await p.selectOption('#f-unit', o[k]) : await p.fill('#f-' + k, o[k]); await p.click('form[data-f=item] .go2'); await p.waitForFunction(() => !document.querySelector('#dlg').open); };
  await item({ name: 'Sugar', unit: 'kg', cost: '140', price: '160', open: '20', low: '5' }); await item({ name: 'Soap', cost: '90', price: '100', open: '10', code: '8961234567890' }); ok('items added');
  await act('go', '[data-v=bill]').click();
  await act('tap', ':has-text("Sugar")').click(); await shot('2-qty'); await p.fill('#f-rs', '50'); assert.equal(await p.inputValue('#f-qty'), '0.313'); await p.click('form[data-f=qty] .wide');
  await p.waitForFunction(() => !document.querySelector('#dlg').open);
  await p.focus('#find'); await p.keyboard.type('8961234567890'); await p.keyboard.press('Enter'); await p.keyboard.type('8961234567890'); await p.keyboard.press('Enter');
  await act('cartOpen').click(); assert.match(await p.innerText('#total'), /Rs 250$/); await p.fill('#f-recv', '200'); await act('saveBill').click(); assert.match(await p.innerText('#carterr'), /less/);
  await p.fill('#f-recv', '500'); assert.match(await p.innerText('#change'), /Rs 250/); await shot('3-cart'); await act('saveBill').click(); await p.waitForSelector('.rcpt'); await shot('4-receipt'); ok('cash bill: Rs 50 of sugar + 2 scanned soaps, change Rs 250');
  await p.keyboard.press('Enter'); assert.equal(await ev('document.querySelector("#dlg").open'), false);

  // udhaar, offline
  await p.waitForFunction(() => navigator.serviceWorker.controller); await ctx.setOffline(true); srv.close(); srv.closeAllConnections(); await p.reload(); await p.waitForSelector('.tile');
  await act('tap', ':has-text("Soap")').click(); await act('cartOpen').click(); await act('method', '[data-v=udhaar]').click(); await act('saveBill').click(); assert.match(await p.innerText('#carterr'), /customer/);
  await act('pickCust').click(); await p.locator('#dlg [data-a=newCust]').click(); await p.fill('#f-name', 'Ali'); await p.fill('#f-phone', '0300 5550111'); await p.fill('#f-open', '300'); await p.click('form[data-f=cust] .pri'); await p.waitForFunction(() => !document.querySelector('#dlg').open);
  await p.fill('#f-paid', '40'); await act('saveBill').click(); await p.waitForSelector('.rcpt'); assert.match(await p.innerText('.rcpt'), /Total balance\s*Rs 360/); assert.match(await p.getAttribute('#dlg a', 'href'), /wa\.me\/923005550111/); await act('close').click();
  await act('go', '[data-v=khata]').click(); await act('cust').click(); await act('entry', '[data-v=got]').click(); await p.fill('#f-amt', '160'); await p.click('form[data-f=entry] .pri'); await p.waitForSelector('#dlg .list'); assert.match(await p.innerText('#dlg .big'), /Rs 200/); await shot('5-khata'); await act('close').click(); ok('udhaar with old balance and payment, with the internet OFF');

  await act('go', '[data-v=stock]').click(); assert.match(await p.innerText('#goods'), /Soap\s*7 pc left/); assert.match(await p.innerText('#goods'), /19.687 kg/);
  await act('item', ':has-text("Soap")').click(); await act('move', '[data-v=adj]').click(); await p.fill('#f-qty', '0'); await p.click('form[data-f=move] .pri'); await p.waitForFunction(() => !document.querySelector('#dlg').open); assert.match(await p.innerText('#goods'), /Soap\s*0 pc left/); ok('stock follows sales, count can be corrected to 0');
  await act('go', '[data-v=reports]').click(); await act('expense').click(); await p.fill('#f-amt', '20'); await p.click('form[data-f=expense] .pri'); await p.waitForFunction(() => !document.querySelector('#dlg').open);
  let r = await p.innerText('#main'); assert.match(r, /Sales\s*Rs 350/); assert.match(r, /Profit on items\s*Rs 36.18/); assert.match(r, /Cash\s*Rs 450/); await wide('reports');
  await act('showBill', ':has-text("Ali")').click(); await act('voidBill').click(); await p.locator('#ask button[value="1"]').click(); await p.waitForFunction(() => !document.querySelector('#dlg').open);
  r = await p.innerText('#main'); assert.match(r, /Sales\s*Rs 250/); ok('report adds up; cancelling a bill undoes it');

  // backup, wipe by restoring a bad then the good file
  await act('go', '[data-v=shop]').click(); const [d] = await Promise.all([p.waitForEvent('download'), p.click('section [data-a=backup]')]); const f = await d.path(), data = JSON.parse(fs.readFileSync(f));
  await p.waitForFunction(() => /Last backup: \d/.test(document.body.innerText));
  await p.setInputFiles('#restore', { name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"a":1}') }); await p.waitForSelector('#ask[open]'); assert.match(await p.innerText('#ask'), /Nothing was changed/); await p.locator('#ask button[value="1"]').click();
  await p.setInputFiles('#restore', { name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...data, records: data.records.filter(x => x.k !== 's') })) }); await p.waitForSelector('#ask[open]'); await p.locator('#ask button[value="1"]').click(); await p.waitForFunction(() => G.s.length === 0);
  await p.setInputFiles('#restore', f); await p.waitForSelector('#ask[open]'); await p.locator('#ask button[value="1"]').click(); await p.waitForFunction(() => G.s.length === 2); await p.reload(); await p.waitForFunction(() => typeof G !== 'undefined' && G?.s.length === 2); ok('backup saved, bad file refused, good file restored and kept after reopening');
  assert.deepEqual(errors, []); ok('no errors'); await b.close();
})().catch(e => { console.error('FAILED', e); process.exit(1); });
