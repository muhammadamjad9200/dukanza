// Fast ways to put things in: speak or type an order, ready list, many rows at once, pasted lists, contacts, camera.
const SR = !framed && (window.SpeechRecognition || window.webkitSpeechRecognition);
const canScan = !framed && 'BarcodeDetector' in window && !!navigator.mediaDevices?.getUserMedia;
const canContacts = !framed && 'contacts' in navigator && 'ContactsManager' in window;

// ---------- microphone ----------
let mic = null; const stopMic = () => { try { mic?.abort(); } catch { } mic = null; document.querySelectorAll('.mic.on').forEach(b => b.classList.remove('on')); };
const micBtn = (id, cls = '') => SR ? btn('mic', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/></svg>${cls ? `<span>${t('speak')}</span>` : ''}`, 'mic ' + cls, `data-for="${id}" aria-label="${t('speak')}"`) : '';
function listen(b) {
  if (mic) return stopMic();
  const el = document.getElementById(b.dataset.for), order = el.id === 'say', base = order && el.value.trim() ? el.value.trim() + ', ' : '', r = mic = new SR();
  // Orders are heard in Urdu; names are written the way the screen is written.
  r.lang = shop().cc === '91' ? 'en-IN' : order || lang === 'ur' ? 'ur-PK' : 'en-PK'; r.interimResults = true; r.continuous = false; b.classList.add('on');
  r.onresult = e => { if (mic !== r) return; el.value = base + e.results[e.results.length - 1][0].transcript; el.dispatchEvent(new Event('input', { bubbles: true })); };
  r.onerror = e => { if (e.error !== 'aborted') toast(t({ 'not-allowed': 'micBlocked', 'service-not-allowed': 'micBlocked', network: 'micNet' }[e.error] || 'micNone')); };
  r.onend = () => { if (mic === r) stopMic(); };
  try { r.start(); } catch { stopMic(); }
}

// ---------- camera barcode ----------
let cam = null; const stopCam = () => { cam?.getTracks().forEach(x => x.stop()); cam = null; };
const scanBtn = (to = '') => canScan ? btn('scan', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 8v8M12 8v8M16 8v8"/></svg>`, 'ico', `data-to="${to}" aria-label="${t('scan')}"`) : '';
async function scan(to) {
  const d = $('#cam'); d.innerHTML = `<div><div class="dh"><h2>${t('scan')}</h2>${btn('camClose', t('close'), 'plain')}</div><video playsinline muted></video><p style="margin:0">${t('scanHint')}</p></div>`; d.showModal(); d.onclose = stopCam;
  try { cam = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch { d.close(); return toast(t('camBlocked')); }
  if (!d.open) return stopCam();
  const v = $('video', d), det = new BarcodeDetector({ formats: ['ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39'] }); v.srcObject = cam; await v.play().catch(() => { });
  while (d.open) {
    let code = ''; try { code = (await det.detect(v))[0]?.rawValue || ''; } catch { }
    if (code && d.open) { navigator.vibrate?.(60); d.close(); if (to) { const e = document.getElementById(to); e.value = code; return; } const p = products().find(x => x.code === code); if (p) { tapItem(p); return toast(pname(p)); } itemForm(null, { code }); return toast(t('newCode')); }
    await new Promise(r => setTimeout(r, 180));
  }
}

// ---------- speak or type an order ----------
let heard = [];
function orderForm(speakNow) {
  heard = []; show(`<div class="say">${head(t('sayTitle'))}<textarea id="say" rows="3" placeholder="${t('sayHint')}" aria-label="${t('sayTitle')}" ${SR ? '' : 'autofocus'}></textarea>${micBtn('say', 'bigmic')}<div id="heard"></div>${btn('orderAdd', t('addBill'), 'go2 wide')}</div>`);
  drawHeard(); if (speakNow && SR) listen($('.mic', $('#dlg')));
}
function drawHeard() {
  const txt = $('#say').value; heard = Words.order(txt, products().sort((a, b) => (popular.get(b.id) || 0) - (popular.get(a.id) || 0)), CATALOG);
  $('#heard').innerHTML = heard.length ? `<b>${t('checkIt')}</b>` + heard.map(l => l.p ? `<div class="hl k-${catOf(l.p)}">${pic(l.p)}<span><b>${esc(pname(l.p))}</b><small>${l.qty > 0 ? `${N(qtyFmt(l.qty))} ${t(l.p.unit)}` : ''}</small></span><b>${l.p.price > 0 ? Rs(lineAmt({ ...l, price: l.p.price })) : t('setPrice')}</b></div>` : `<div class="hl bad"><span><b>${esc(l.said)}</b><small>${t('notFound')}</small></span></div>`).join('') : txt ? '' : `<p class="mute" style="margin:0">${t('sayHint')}</p>`;
  $('[data-a=orderAdd]').disabled = !heard.some(l => l.p?.price > 0);
}

// ---------- ready list ----------
let picked = new Map(), pickCat = 'all', pickQ = '';
function readyList() { picked = new Map(); pickCat = 'all'; pickQ = ''; show(`<div class="fullbox">${head(t('ready'), 'closeFull')}<p style="margin:0">${t('readyWhy')}</p><div class="inp"><input id="pickq" type="search" placeholder="${t('find')}" aria-label="${t('find')}" autocomplete="off">${micBtn('pickq')}</div><div class="scroll" id="pickcats"></div><div class="grow1" id="pickgrid"></div><div class="foot2">${btn('pickNext', '', 'go2 wide')}</div></div>`, 'full'); drawPick(); }
function drawPick() {
  const q = pickQ.trim(), have = new Set(products().map(p => Words.plain(p.name))), ql = Words.plain(q), qk = Words.words(q).map(Words.key).join(' ');
  const list = CATALOG.filter(c => (q || pickCat === 'all' || c.cat === pickCat) && (!q || (c.hay ||= Words.plain(`${c.name} ${c.ur} ${c.alt} `) + Words.words(c.name + ' ' + c.alt).map(Words.key).join(' ')).includes(ql) || c.hay.includes(qk)));
  const extra = [...picked.values()].filter(c => c.own && (!q || Words.plain(c.name).includes(ql)));
  const tile = c => { const had = have.has(Words.plain(c.name)), on = picked.has(c.name); return `<button type="button" data-a="pick" data-n="${esc(c.name)}" class="tile k-${c.cat}${on ? ' on' : ''}" aria-pressed="${on}" ${had ? 'disabled' : ''}><span class="pic">${picHtml(c.pic)}</span><span class="nm">${esc(lang === 'ur' && c.ur ? c.ur : c.name)}</span>${had ? `<small>${t('added')}</small>` : ''}${on ? '<span class="count">✓</span>' : ''}</button>`; };
  const block = (title, l) => l.length ? `<h3 class="dayh">${title}</h3><div class="tiles">${l.map(tile).join('')}</div>` : '';
  $('#pickcats').innerHTML = catChips('pickCat', ['all', ...CATS], pickCat);
  $('#pickgrid').innerHTML = (q.length > 1 && !have.has(ql) && ![...list, ...extra].some(c => Words.plain(c.name) === ql) ? btn('pickOwn', `➕ ${t('addNamed', { x: esc(q) })}`, 'pri wide') : '') + (extra.length ? `<div class="tiles" style="margin-top:10px">${extra.map(tile).join('')}</div>` : '')
    + (q ? `<div class="tiles" style="margin-top:10px">${list.map(tile).join('')}</div>` : pickCat === 'all' ? CATS.map(k => block(`${CATPIC[k]} ${t(k)}`, [...list.filter(c => c.cat === k && c.brand), ...list.filter(c => c.cat === k && !c.brand)])).join('') : block(t('brands'), list.filter(c => c.brand)) + block(t('common'), list.filter(c => !c.brand)));
  const b = $('[data-a=pickNext]'); b.textContent = t('nextN', { n: picked.size }); b.disabled = !picked.size;
}
const fromName = name => { const g = Words.guess(name, CATALOG), exact = g && Words.plain(g.name) === Words.plain(name); return { name, ur: exact ? g.ur : '', unit: g?.unit || 'pcs', cat: g?.cat || 'other', pic: g?.pic || CATPIC.other }; };

// ---------- many rows at once ----------
let rows = [];
const COLS = { new: [['cost', 'buy'], ['price', 'sell'], ['qty', 'inShop']], price: [['cost', 'buy'], ['price', 'sell']], in: [['qty', 'came'], ['cost', 'buy']], names: [['phone', 'phone'], ['open', 'oldUdhaar']] };
const cell = (i, c, v, label) => `<input name="${c}-${i}" value="${esc(v || '')}" aria-label="${esc(label)}" autocomplete="off" enterkeyhint="next" dir="ltr" ${c === 'phone' ? 'type="tel"' : 'inputmode="decimal"'}>`;
function sheet(mode, list) {
  rows = list; const names = mode === 'names', title = { new: 'prices', price: 'prices', in: 'stockIn', names: 'manyNames' }[mode];
  show(`<form data-f="sheet" data-mode="${mode}" class="fullbox">${head(t(title), 'closeFull')}${names ? `<div class="row">${canContacts ? btn('contacts', t('contacts'), 'pri') : ''}${btn('pasteNames', t('pasteList'))}</div>` : list.length > 6 && mode !== 'new' ? `<input id="rowq" type="search" placeholder="${t('find')}" aria-label="${t('find')}" autocomplete="off">` : ''}
  <div class="grow1"><div class="sr c${COLS[mode].length} shead"><span>${t('name')}</span>${COLS[mode].map(c => `<span>${t(c[1])}</span>`).join('')}</div><div id="rows">${rowsHtml(mode)}</div>${names ? btn('moreRows', t('moreRows'), 'wide') : ''}</div><div class="foot2">${err}<button class="go2 wide">${t('saveAll')}</button></div></form>`, 'full');
  if (names && rows.some(r => r.name)) $('#dlg').dataset.dirty = 1;
  if (mode !== 'names') $('#rows input:not(.ttl)')?.focus();
}
const rowsHtml = mode => rows.map((r, i) => `<div class="sr c${COLS[mode].length}" data-i="${i}">${mode === 'names' ? `<input name="name-${i}" value="${esc(r.name || '')}" aria-label="${t('name')}" placeholder="${t('name')}" autocomplete="off" enterkeyhint="next">` : `<span class="who2">${pic(r)}<span>${mode === 'new' ? `<input name="title-${i}" class="ttl" value="${esc(r.name)}" aria-label="${t('name')}" autocomplete="off" enterkeyhint="next"><span class="szs"><select name="unit-${i}" aria-label="${t('unit')}">${UNITLIST.map(u => `<option value="${u}" ${u === r.unit ? 'selected' : ''}>${t(u)}</option>`).join('')}</select>${btn('another', `+ ${t('another')}`, 'szb', `data-i="${i}"`)}</span>` : `${esc(pname(r))}<small>${t('per', { u: t(r.unit) })}</small>`}</span></span>`}${COLS[mode].map(([c, l]) => cell(i, c, mode === 'in' && c === 'qty' ? '' : r[c], `${pname(r) || ''} ${t(l)}`)).join('')}</div>`).join('');
const readRows = f => rows.forEach((r, i) => { for (const k of ['name', 'phone', 'open']) if (f.elements[`${k}-${i}`]) r[k] = f.elements[`${k}-${i}`].value.trim(); });
const readNew = f => rows.forEach((r, i) => { r.name = f.elements[`title-${i}`].value.trim(); r.unit = f.elements[`unit-${i}`].value; for (const k of ['cost', 'price', 'qty']) r[k] = f.elements[`${k}-${i}`].value.trim(); });
const urFor = r => !r.base || r.name === r.base ? r.ur || '' : r.name.startsWith(sizeless(r.base)) && r.ur ? `${r.ur.replace(/\s*\d.*$/, '')} ${r.name.slice(sizeless(r.base).length).trim()}`.trim() : '', sizeless = n => n.replace(/\s*\d[\d.]*\s*(l|kg|ml|g|gm|ltr|litre)?$/i, '');
const blankRows = n => Array.from({ length: n }, () => ({ name: '', phone: '', open: '' }));
const samePhone = (a, b) => a && b && Core.waPhone(a, shop().cc || '92') === Core.waPhone(b, shop().cc || '92');

const pasteForm = what => show(`<form data-f="paste" data-what="${what}">${head(t('pasteList'))}<p style="margin:0">${t(what === 'items' ? 'pasteItems' : 'pasteNames')}</p><textarea id="paste" rows="8" aria-label="${t('pasteList')}" dir="auto" autofocus placeholder="${what === 'items' ? 'Sugar 138 150 20&#10;Bread 145 160&#10;Eggs' : 'Ali 500&#10;Saleem 0300 5550102 1250'}"></textarea>${err}<button class="go2 wide" id="pastego" disabled>${t('nextL', { n: 0 })}</button></form>`);
const pasted = what => what === 'items' ? Words.itemLines($('#paste').value) : Words.nameLines($('#paste').value);

// ---------- item photo ----------
async function shrink(file) { // a small square picture, about 10 KB, kept inside the item
  const b = await createImageBitmap(file), s = Math.min(b.width, b.height), c = document.createElement('canvas'); c.width = c.height = 200;
  c.getContext('2d').drawImage(b, (b.width - s) / 2, (b.height - s) / 2, s, s, 0, 0, 200, 200); return c.toDataURL('image/jpeg', .72);
}

Object.assign(ACT, {
  mic: listen, scan: b => scan(b.dataset.to), camClose: () => $('#cam').close(), order: () => orderForm(true),
  orderAdd: () => { stopMic(); for (const l of heard) if (l.p?.price > 0) addLine(l.p, l.qty, l.amt); hide(); drawCart(); },
  ready: readyList, pickCat: b => { pickCat = b.dataset.v; pickQ = ''; $('#pickq').value = ''; const x = $('#pickcats').scrollLeft; drawPick(); $('#pickcats').scrollLeft = x; $('#pickgrid').scrollTop = 0; },
  pick: b => { const n = b.dataset.n; if (picked.has(n)) picked.delete(n); else picked.set(n, CATALOG.find(c => c.name === n)); $('#dlg').dataset.dirty = 1; drawPick(); },
  pickOwn: () => { const n = pickQ.trim(); picked.set(n, { ...fromName(n), own: true }); pickQ = ''; $('#pickq').value = ''; $('#dlg').dataset.dirty = 1; drawPick(); },
  pickNext: () => { sheet('new', [...picked.values()].map(({ name, ur, unit, cat }) => ({ name, base: name, ur, unit, cat }))); $('#dlg').dataset.dirty = 1; },
  prices: () => sheet('price', products().sort((a, b) => (a.price > 0) - (b.price > 0) || pname(a).localeCompare(pname(b)))),
  receive: () => sheet('in', products().sort((a, b) => isLow(b) - isLow(a) || pname(a).localeCompare(pname(b)))),
  manyNames: () => sheet('names', blankRows(8)), moreRows: () => { readRows($('#dlg form')); rows.push(...blankRows(8)); $('#rows').innerHTML = rowsHtml('names'); },
  pasteItems: () => pasteForm('items'), pasteNames: () => pasteForm('names'),
  contacts: async () => {
    let l; try { l = await navigator.contacts.select(['name', 'tel'], { multiple: true }); } catch { return; }
    readRows($('#dlg form')); const keep = rows.filter(r => r.name);
    for (const c of l) { const name = (c.name?.[0] || '').trim(), phone = (c.tel?.[0] || '').trim(); if (name && ![...G.c, ...keep].some(x => samePhone(x.phone, phone))) keep.push({ name, phone, open: '' }); }
    sheet('names', [...keep, ...blankRows(2)]);
  },
  another: b => { const f = b.form, i = Number(b.dataset.i); readNew(f); const r = rows[i]; rows.splice(i + 1, 0, { ...r, base: r.base || r.name, name: sizeless(r.name) + ' ', cost: '', price: '', qty: '' }); $('#rows').innerHTML = rowsHtml('new'); $('#dlg').dataset.dirty = 1; const e = f.elements[`title-${i + 1}`]; e.focus(); e.setSelectionRange(e.value.length, e.value.length); },
  closeFull: async () => { if (!$('#dlg').dataset.dirty || await ask(t('lose'), t('close'))) hide(); },
  buyList: () => {
    const l = products().filter(isLow), text = [`${t('buyList')} · ${shopName()}`, '', ...l.map(p => `• ${pname(p)} (${t('left', { q: qtyFmt(Math.max(0, D.stock.get(p.id) || 0)), u: t(p.unit) })})`)].join('\n');
    show(`<div>${head(t('buyList'))}${l.length ? `<div>${l.map(p => `<div class="hl k-${catOf(p)}">${pic(p)}<span><b>${esc(pname(p))}</b>${left(p)}</span></div>`).join('')}</div><div class="row">${share(text, '')}</div>` : `<p class="empty">${t('buyNone')}</p>`}</div>`);
  },
  noPhoto: b => { const f = b.closest('form'); f.dataset.img = ''; drawFormPic(f); },
});
Object.assign(FORM, {
  paste: f => {
    const l = pasted(f.dataset.what); if (!l.length) return;
    if (f.dataset.what === 'names') sheet('names', l); else { const have = new Set(products().map(p => Words.plain(p.name))); const fresh = l.filter(x => !have.has(Words.plain(x.name)) && have.add(Words.plain(x.name))); if (!fresh.length) throw new Bad(t('added')); sheet('new', fresh.map(x => ({ ...fromName(x.name), pic: undefined, cost: x.cost, price: x.price, qty: x.qty }))); }
    $('#dlg').dataset.dirty = 1;
  },
  sheet: async f => {
    const mode = f.dataset.mode, out = [], at = Date.now(); let n = 0; const get = (c, i) => readNum(f, `${c}-${i}`, 0);
    if (mode === 'names') {
      readRows(f); const seen = new Set(G.c.map(c => Words.plain(c.name)));
      rows.forEach((r, i) => { const open = get('open', i); if (!r.name) { if (r.phone || open) { f.elements[`name-${i}`].focus(); throw new Bad(t('needName')); } return; } const k = Words.plain(r.name); if (seen.has(k)) { f.elements[`name-${i}`].focus(); throw new Bad(t('sameName')); } seen.add(k); const id = uid(); n++; out.push({ id, k: 'c', name: r.name, phone: r.phone }); if (open) out.push({ id: uid(), k: 'e', cust: id, dir: 'gave', amt: open, note: '@opening', at }); });
    } else { const have = new Set(products().map(p => Words.plain(p.name))); if (mode === 'new') readNew(f); rows.forEach((r, i) => {
      if (mode === 'new') { const e = f.elements[`title-${i}`], k = Words.plain(r.name); if (!r.name) { e.focus(); throw new Bad(t('needName')); } if (have.has(k)) { e.focus(); throw new Bad(`${t('sameItem')}: ${r.name}`); } have.add(k); }
      const cost = get('cost', i), price = mode === 'in' ? r.price : get('price', i), qty = mode === 'price' ? 0 : get('qty', i);
      if (mode === 'new') { const id = uid(); n++; out.push({ id, k: 'p', name: r.name, ur: urFor(r), unit: r.unit, cat: r.cat, code: '', low: 0, cost, price }); if (qty) out.push({ id: uid(), k: 'm', pid: id, type: 'open', qty, cost, at }); }
      else if (mode === 'price') { if (cost !== (r.cost || 0) || price !== (r.price || 0)) { n++; out.push({ ...byId(r.id), cost, price }); } }
      else if (qty) { n++; out.push({ id: uid(), k: 'm', pid: r.id, type: 'in', qty, cost: cost || r.cost, at }); if (cost && cost !== r.cost) out.push({ ...byId(r.id), cost }); }
    }); }
    if (out.length && !await put(...out)) return; hide(); if (mode === 'new') { ui.cat = 'all'; ui.q = ''; } render(); if (n) toast(t('savedN', { n }));
  },
});
addEventListener('input', e => {
  const i = e.target; if (i.closest('#dlg.full') && i.type !== 'search') $('#dlg').dataset.dirty = 1;
  if (i.id === 'say') drawHeard(); else if (i.id === 'pickq') { pickQ = i.value; drawPick(); }
  else if (i.id === 'rowq') { const q = Words.plain(i.value); document.querySelectorAll('#rows .sr').forEach(r => { const p = rows[r.dataset.i]; r.hidden = !!q && ![p.name, p.ur, p.code].some(s => Words.plain(s).includes(q)); }); }
  else if (i.id === 'paste') { const n = pasted(i.form.dataset.what).length, b = $('#pastego'); b.disabled = !n; b.textContent = t('nextL', { n }); }
  else if (i.form?.dataset.f === 'item' && i.name === 'name' && !i.form.dataset.id) { const g = fromName(i.value.trim()), f = i.form, x = f.elements; if (!f.dataset.unit) x.unit.value = g.unit; if (!f.dataset.cat) x.cat.value = g.cat; if (!f.dataset.ur) x.ur.value = g.ur; drawFormPic(f); }
  else if (i.form?.dataset.f === 'item' && ['unit', 'cat', 'ur'].includes(i.name)) { i.form.dataset[i.name] = 1; drawFormPic(i.form); }
});
addEventListener('change', async e => { if (e.target.id === 'photo' && e.target.files[0]) { const f = e.target.form; try { f.dataset.img = await shrink(e.target.files[0]); drawFormPic(f); } catch { toast(t('saveFail')); } e.target.value = ''; } });
addEventListener('keydown', e => { // Enter goes to the next box, like a calculator, instead of saving half a list
  if (e.key !== 'Enter' || !e.target.matches?.('#rows input')) return; e.preventDefault();
  const all = [...document.querySelectorAll('#rows input:not(.ttl)')].filter(x => !x.closest('[hidden]')); (all[all.indexOf(e.target) + 1] || $('#dlg .foot2 button')).focus();
});
$('#dlg').addEventListener('cancel', e => { if ($('#dlg').dataset.dirty) { e.preventDefault(); ACT.closeFull(); } });
$('#dlg').addEventListener('close', () => { stopMic(); $('#dlg').className = ''; delete $('#dlg').dataset.dirty; });
start();
