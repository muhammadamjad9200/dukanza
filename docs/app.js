// Screens and buttons. A button says what it does with data-a="..." (see ACT); a form with data-f="..." (see FORM).
const $ = (s, r = document) => r.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const { num, fmt, qtyFmt, isLoose, lineAmt, dayStart } = Core;
const uid = () => crypto.randomUUID?.() || [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join('');
const rs = n => (n < 0 ? '-' : '') + 'Rs ' + fmt(Math.abs(n));             // plain text
const Rs = n => `<bdi dir="ltr">${rs(n)}</bdi>`;                             // on screen
const N = v => `<bdi dir="ltr">${esc(v)}</bdi>`;
const framed = (() => { try { return self !== top; } catch { return true; } })(); // preview inside claude.ai: no printing, no offline install
const mem = { get(k) { try { return JSON.parse(localStorage.getItem('karyana.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('karyana.' + k, JSON.stringify(v)); } catch { } } };

let recs = new Map(), G, D, L, popular = new Map(), saving = true, downloads = null, busy = false;
const newCart = () => ({ items: [], disc: '', method: 'cash', cust: null, recv: '', paid: '' });
let cart = Object.assign(newCart(), mem.get('cart')), cartOpen = false;
const ui = { ktab: 'cust', kf: 'all', nPays: 40, view: 'bill', cat: 'all', q: '', cq: '', sq: '', low: false, range: 'today', nBills: 15 };
const byId = id => recs.get(id), shop = () => G.shop || {};
const pname = p => lang === 'ur' && p.ur ? p.ur : p.name;
const lname = l => l.pid && byId(l.pid) ? pname(byId(l.pid)) : l.name;
const locale = () => lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB';
const when = at => new Date(at).toLocaleString(locale(), { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
const shopName = () => shop().name || t('myShop');

// ---------- data ----------
function refresh() {
  G = Core.group(recs.values()); D = Core.derive(G); L = Core.ledgers(G); popular = new Map();
  const since = Date.now() - 30 * 864e5;
  for (const s of G.s) if (!s.void && s.at > since) for (const l of s.items) popular.set(l.pid, (popular.get(l.pid) || 0) + 1);
}
async function put(...list) {
  const u = Date.now(); list = list.map(r => ({ ...r, u }));
  try { await DB.write(list); } catch { toast(t('saveFail')); return false; }
  for (const r of list) recs.set(r.id, r);
  refresh(); return true;
}
async function replaceAll(list) {
  try { await DB.write(list, true); } catch { toast(t('saveFail')); return false; }
  recs = new Map(list.map(r => [r.id, r])); cart = newCart(); mem.set('cart', cart); mem.set('held', []); refresh(); return true;
}
const products = () => G.p.filter(p => !p.off);

// ---------- small pieces ----------
const btn = (a, label, cls = '', data = '') => `<button type="button" data-a="${a}" class="${cls}" ${data}>${label}</button>`;
const fld = (id, label, val = '', o = {}) => `<label>${label}${o.small ? `<small>${o.small}</small>` : ''}<input id="f-${id}" name="${id}" value="${esc(val)}" autocomplete="off" ${o.num ? 'inputmode="decimal" dir="ltr"' : ''} ${o.tel ? 'type="tel" dir="ltr"' : ''} ${o.focus ? 'autofocus' : ''} ${o.list ? `list="${o.list}"` : ''}></label>`;
const sel = (id, label, val, opts) => `<label>${label}<select id="f-${id}" name="${id}">${opts.map(([v, l]) => `<option value="${v}" ${v === val ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
const seg = (a, val, opts) => `<div class="seg">${opts.map(([v, l]) => btn(a, l, '', `data-v="${v}" aria-pressed="${v === val}"`)).join('')}</div>`;
const head = (title, a = 'close') => `<div class="dh"><h2>${title}</h2>${btn(a, t('close'), 'plain')}</div>`;
const UNITLIST = ['pcs', 'kg', 'litre', 'pack', 'dozen'], catOf = p => CATS.includes(p.cat) ? p.cat : 'other';
const pic = p => p.img ? `<img class="pic" src="${esc(p.img)}" alt="">` : `<span class="pic" aria-hidden="true">${picHtml(Words.guess(p.name, CATALOG)?.pic || CATPIC[catOf(p)])}</span>`;
const catChips = (a, list, on) => list.map(c => btn(a, `<span aria-hidden="true">${CATPIC[c]}</span>${t(c)}`, `chip k-${c}`, `data-v="${c}" aria-pressed="${c === on}"`)).join('');
const face = c => { let h = 0; for (const x of c.id) h = (h * 31 + x.charCodeAt(0)) % 997; return `<span class="face f${h % 6}" aria-hidden="true">${esc([...c.name.trim()][0]?.toUpperCase() || '?')}</span>`; };
const isLow = p => D.counted.has(p.id) && (D.stock.get(p.id) || 0) <= (p.low || 0);
const err = '<p class="err" role="alert"></p>';
let toastT; function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 2600); }
function show(html, cls = '') { const d = $('#dlg'); stopMic(); delete d.dataset.dirty; d.className = cls; d.innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; $('[autofocus]', d)?.focus(); }
const hide = () => $('#dlg').close();
function ask(msg, yes, no = t('cancel')) { // yes -> true, no -> false, closed -> null
  const d = $('#ask'); d.innerHTML = `<div><p style="margin:0;font-size:18px">${msg}</p><div class="row">${btn('', no, '', 'value="0"')}${btn('', yes, 'red', 'value="1"')}</div></div>`; d.returnValue = ''; d.showModal();
  return new Promise(ok => { d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); }; d.onclose = () => ok(d.returnValue === '' ? null : d.returnValue === '1'); });
}
class Bad extends Error { }
function readNum(f, n, blank) { const e = f.elements[n], v = e.value.trim(); if (!v && blank !== undefined) return blank; const x = num(v); if (!(x >= 0) || (blank === undefined && x === 0)) { e.focus(); throw new Bad(t('badNum')); } return x; }
function readText(f, n) { const e = f.elements[n], v = e.value.trim(); if (!v) { e.focus(); throw new Bad(t('needName')); } return v; }

// ---------- frame ----------
const ICON = { bill: 'M5 3h14v18l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6', khata: 'M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 4v16M12 9h4', stock: 'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9', reports: 'M4 20V10M10 20V4M16 20v-8M21 20H3', shop: 'M4 10v10h16V10M3 10l2-6h14l2 6zM10 20v-6h4v6' };
function render() {
  const h = document.documentElement; h.lang = lang === 'ro' ? 'ur-Latn' : lang; h.dir = lang === 'ur' ? 'rtl' : 'ltr';
  document.body.dataset.v = ui.view; $('#shopname').textContent = shopName();
  $('#langs').innerHTML = LANGS.map(([v, l, s]) => btn('lang', s, '', `data-v="${v}" aria-label="${l}" aria-pressed="${v === lang}"`)).join('');
  $('#nav').innerHTML = Object.keys(ICON).map(v => btn('go', `<i><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[v]}"/></svg></i>${t(v)}`, 'n-' + v, `data-v="${v}" ${v === ui.view ? 'aria-current="page"' : ''}`)).join('');
  const due = !shop().sample && G.s.length && Date.now() - (shop().backupAt || shop().since || 0) > 3 * 864e5;
  $('#bars').innerHTML = (saving ? '' : `<div class="bar"><span>${t('notSaved')}</span></div>`) + (shop().sample ? `<div class="bar"><span>${t('sampleBar')}</span>${btn('startMine', t('startMine'))}</div>` : framed ? `<div class="bar"><span>${t('preview')}</span></div>` : due ? `<div class="bar"><span>${t('backupDue')}</span>${btn('backup', t('saveBackup'))}</div>` : '');
  $('#main').innerHTML = VIEW[ui.view]();
}

// ---------- bill ----------
const match = (p, q) => !q || [p.name, p.ur, p.code].some(s => s && s.toLowerCase().includes(q)) || (q.length > 1 && Words.find(Words.words(q).map(Words.key), [p], CATALOG) === p);
function found() {
  const q = ui.q.trim().toLowerCase();
  return products().filter(p => (q || ui.cat === 'all' || catOf(p) === ui.cat) && match(p, q)).sort((a, b) => (popular.get(b.id) || 0) - (popular.get(a.id) || 0) || a.name.localeCompare(b.name));
}
const left = p => { const s = D.stock.get(p.id) || 0; if (!D.counted.has(p.id)) return ''; return s < 0 ? `<small class="owe">${t('checkStock')}</small>` : `<small class="${isLow(p) ? 'owe' : ''}">${t('left', { q: N(qtyFmt(s)), u: t(p.unit) })}</small>`; };
function tiles() {
  const list = found(), n = {}; for (const l of cart.items) if (l.pid) n[l.pid] = (n[l.pid] || 0) + l.qty;
  if (!products().length) return starters();
  return (list.length ? '' : `<p class="empty">${t('noItem')}</p>`) + `<div class="tiles">${list.map(p => btn('tap', `${pic(p)}<span class="nm">${esc(pname(p))}</span><span class="foot"><bdi dir="ltr" class="tag">${p.price > 0 ? fmt(p.price) : t('setPrice')}</bdi>${left(p)}</span>${n[p.id] ? `<span class="count">${N(qtyFmt(n[p.id]))}</span>` : ''}`, `tile k-${catOf(p)}` + (n[p.id] ? ' on' : ''), `data-id="${esc(p.id)}"`)).join('')}${btn('misc', `<span class="pic">💵</span><span class="nm">${t('misc')}</span>`, 'tile new')}${btn('editItem', `<span class="pic">➕</span><span class="nm">${t('addItem')}</span>`, 'tile new')}</div>`;
}
const starters = () => `<div class="starters"><h2>${t('emptyItems')}</h2>${btn('ready', `<span class="pic">🛒</span><span><b>${t('ready')}</b><small>${t('readyWhy')}</small></span>`, 'st k-grain')}${btn('pasteItems', `<span class="pic">📋</span><span><b>${t('pasteList')}</b></span>`, 'st k-drink')}${btn('editItem', `<span class="pic">➕</span><span><b>${t('oneItem')}</b></span>`, 'st k-snack')}</div>`;
function cartHtml() {
  const T = Core.billTotals(cart.items, cart.disc), c = byId(cart.cust);
  const lines = cart.items.map((l, i) => `<div class="line">${btn('line', `${pic(byId(l.pid) || { name: l.name })}<span>${esc(lname(l))}<small>${N(qtyFmt(l.qty))} ${t(l.unit)} × ${N(fmt(l.price))}</small></span>`, 'nm', `data-i="${i}"`)}<div class="step">${isLoose(l.unit) || l.amt != null ? btn('drop', '×', '', `data-i="${i}" aria-label="${t('remove')}"`) : btn('minus', '−', '', `data-i="${i}" aria-label="-1"`) + `<b>${N(qtyFmt(l.qty))}</b>` + btn('plus', '+', '', `data-i="${i}" aria-label="+1"`)}</div>${Rs(lineAmt(l))}</div>`).join('');
  const extra = cart.method === 'cash' ? `<div class="two">${fld('recv', t('received'), cart.recv, { num: 1 })}<div class="sum"><span>${t('change')}</span><b class="big got" id="change"></b></div></div><div class="row">${[100, 500, 1000, 5000].map(n => btn('note', N(fmt(n)), 'chip grow', `data-v="${n}" style="flex-basis:60px;padding:2px;background:var(--bg)"`)).join('')}</div>`
    : cart.method === 'udhaar' ? btn('pickCust', c ? `<span>${esc(c.name)}</span><span class="owe">${Rs(D.owed.get(c.id) || 0)}</span>` : t('pick'), 'pick') + fld('paid', t('paidNow'), cart.paid, { num: 1 }) + '<div class="calc" id="calc"></div>' : '';
  return `<div class="top">${btn('cartClose', t('back'), 'back')}<h2>${t('bill')}</h2>${cart.items.length ? btn('hold', t('hold')) + btn('cartClear', t('clear')) : ''}</div>
  <div class="lines">${lines || `<p class="empty">${t('emptyBill')}</p>`}</div>
  <div class="pay">${cart.items.length ? `<div class="inl">${fld('disc', t('discount'), cart.disc, { num: 1 })}</div>${seg('method', cart.method, [['cash', t('cash')], ['udhaar', t('udhaar')], ['online', t('online')]])}${extra}` : ''}
  <div class="sum"><span>${t('total')}</span><b class="big" id="total">${Rs(T.total)}</b></div><p class="err" id="carterr" role="alert"></p>${btn('saveBill', t('saveBill'), 'go2')}</div>`;
}
function drawCart() {
  mem.set('cart', cart); const c = $('#cart'); if (!c) return;
  const y = $('.lines', c)?.scrollTop || 0; c.innerHTML = cartHtml(); $('.lines', c).scrollTop = y; c.classList.toggle('open', cartOpen);
  $('#tiles').innerHTML = tiles(); $('#go').innerHTML = goBar(); sums();
}
const goBar = () => cart.items.length ? btn('cartOpen', `<span>${t('viewBill')} (${N(cart.items.length)})</span>${Rs(Core.billTotals(cart.items, cart.disc).total)}`, 'go') : '';
function sums() { const T = Core.billTotals(cart.items, cart.disc).total, r = num(cart.recv), c = $('#change'); $('#total').innerHTML = Rs(T); if (c) c.innerHTML = Rs(r > T ? r - T : 0); const k = $('#calc'), who = byId(cart.cust); if (k) k.innerHTML = who ? (o => { const g = num(cart.paid) || 0, x = Core.splitPaid(g, T, o); return `<div><span>${t('oldOwe')}</span>${Rs(o)}</div><div><span>+ ${t('thisBill')}</span>${Rs(T)}</div><div class="got"><span>− ${t('paidNow')}</span>${Rs(g)}</div><div class="tot"><span>${x.left < 0 ? t('advance') : t('oweNow')}</span><b>${Rs(Math.abs(x.left))}</b></div>`; })(owed(who)) : ''; }
function setLine(p, qty, price, amt) {
  const l = { pid: p.id, name: p.name, unit: p.unit, qty, price, cost: p.cost || 0, ...(amt != null ? { amt } : {}) }, i = cart.items.findIndex(x => x.pid === p.id);
  if (i < 0) cart.items.push(l); else cart.items[i] = l; drawCart();
}
function addLine(p, qty, amt) { // adds to what is already on the bill
  const l = cart.items.find(x => x.pid === p.id); if (!l) return cart.items.push({ pid: p.id, name: p.name, unit: p.unit, qty, price: p.price, cost: p.cost || 0, ...(amt != null ? { amt } : {}) });
  if (l.amt != null || amt != null) l.amt = Core.r2(lineAmt(l) + (amt ?? qty * p.price)); l.qty = Core.r3(l.qty + qty);
}
const heldBills = () => mem.get('held') || [];
const heldBar = () => heldBills().map((h, i) => btn('resume', `⏸ ${t('held')} · ${Rs(Core.billTotals(h.items, h.disc).total)}`, 'chip heldchip', `data-i="${i}"`)).join('');
function tapItem(p) {
  if (!(p.price > 0)) return itemForm(p);
  if (isLoose(p.unit)) return qtyForm(p);
  const l = cart.items.find(x => x.pid === p.id); if (l && l.amt == null) { l.qty = Core.r3(l.qty + 1); drawCart(); } else setLine(p, 1, p.price);
}
function qtyForm(p) {
  const l = cart.items.find(x => x.pid === p.id), small = p.unit === 'kg' ? '100 g' : '100 ml';
  const chips = isLoose(p.unit) ? [[.1, small], [.25, t('pao')], [.5, t('half')], [.75, t('tpao')], [1, 1], [2, 2], [5, 5], [10, 10]] : [[1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6], [12, 12], [24, 24]];
  show(`<form data-f="qty" data-id="${esc(p.id)}" ${l?.amt != null ? 'data-rs="1"' : ''}>${head(esc(pname(p)))}<div class="qty">${chips.map(([v, x]) => btn('qchip', `<bdi>${x}</bdi>`, '', `data-v="${v}"`)).join('')}</div>
  <div class="two">${fld('qty', `${t('qty')} (${t(p.unit)})`, l ? qtyFmt(l.qty) : '', { num: 1, focus: matchMedia('(pointer:fine)').matches })}${fld('rs', t('byRs'), l?.amt ?? '', { num: 1 })}</div>${fld('price', `${t('price')} (${t('per', { u: t(p.unit) })})`, l?.price ?? p.price, { num: 1 })}${err}<button class="pri wide">${t('add')}</button></form>`);
}
async function saveBill() {
  const T = Core.billTotals(cart.items, cart.disc), fail = m => { $('#carterr').textContent = m; };
  if (busy) return; if (!cart.items.length) return fail(t('needItems'));
  if (cart.disc.trim() && !(num(cart.disc) >= 0)) return fail(t('badNum'));
  let paid = T.total, extra = 0, done = false;
  if (cart.method === 'cash' && cart.recv.trim()) { const r = num(cart.recv); if (!(r >= 0)) return fail(t('badNum')); if (r < T.total) return fail(t('short')); }
  if (cart.method === 'udhaar') { if (!byId(cart.cust)) return fail(t('needCust')); paid = cart.paid.trim() ? num(cart.paid) : 0; if (!(paid >= 0)) return fail(t('badNum')); const x = Core.splitPaid(paid, T.total, owed(byId(cart.cust))); if (x.tooMuch) return fail(t('tooMuch')); paid = x.bill; extra = x.extra; done = x.left <= 0 && !!byId(cart.cust).due; }
  const change = cart.method === 'cash' && num(cart.recv) > T.total ? num(cart.recv) - T.total : 0;
  busy = true;
  const s = { id: uid(), k: 's', no: D.nextNo, at: Date.now(), items: cart.items, disc: T.disc, total: T.total, paid, method: cart.method === 'online' ? 'online' : 'cash', cust: cart.method === 'udhaar' ? cart.cust : null };
  const ok = await put(s, ...(extra ? [{ id: uid(), k: 'e', cust: s.cust, dir: 'got', amt: extra, method: 'cash', note: '', no: s.no, at: s.at + 1 }] : []), ...(done ? [{ ...byId(s.cust), due: '' }] : [])); busy = false; if (!ok) return;
  cart = newCart(); cartOpen = false; mem.set('cart', cart); ui.q = ''; render(); receipt(s, change, true, extra);
}

// ---------- receipts and sharing ----------
// Money given with a bill beyond its total was saved as its own payment, so the receipt and a cancel must include it.
const withBill = s => s.cust ? G.e.filter(e => e.no === s.no && e.cust === s.cust && !e.void) : [], paidAll = s => Core.r2(s.paid + withBill(s).reduce((a, e) => a + e.amt, 0));
function receiptHtml(s) {
  const c = byId(s.cust), T = Core.billTotals(s.items, s.disc), i = shop();
  return `<div class="rcpt"><h3>${esc(shopName())}</h3>${[i.address, i.phone].filter(Boolean).map(x => `<p>${esc(x)}</p>`).join('')}<p>${t('billNo', { n: N(s.no) })} · ${esc(when(s.at))}</p>${c ? `<p>${esc(c.name)}</p>` : ''}<table>${s.items.map(l => `<tr><td>${esc(lname(l))}<br>${N(qtyFmt(l.qty))} ${t(l.unit)} × ${N(fmt(l.price))}</td><td>${N(fmt(lineAmt(l)))}</td></tr>`).join('')}</table>
  ${s.disc ? `<div class="sum"><span>${t('subtotal')}</span>${Rs(T.sub)}</div><div class="sum"><span>${t('discount')}</span>${Rs(-s.disc)}</div>` : ''}<div class="sum"><b>${t('total')}</b><b>${Rs(s.total)}</b></div>${c ? `<div class="sum"><span>${t('paid')}</span>${Rs(paidAll(s))}</div>` : ''}${s.paid < s.total ? `<div class="sum"><span>${t('udhaar')}</span>${Rs(Core.r2(s.total - s.paid))}</div>` : ''}${c && !s.void ? `<div class="sum"><span>${t('oldBal')}</span>${Rs(D.owed.get(c.id) || 0)}</div>` : ''}<p>${t(s.void ? 'cancelled' : 'thanks')}</p></div>`;
}
function receiptText(s) {
  const c = byId(s.cust);
  return [shopName(), `${t('billNo', { n: s.no })} · ${when(s.at)}`, '', ...s.items.map(l => `${lname(l)}  ${qtyFmt(l.qty)} ${t(l.unit)} = ${rs(lineAmt(l))}`), '', s.disc ? `${t('discount')}: ${rs(s.disc)}` : null, `${t('total')}: ${rs(s.total)}`, c ? `${t('paid')}: ${rs(paidAll(s))}` : null, c ? `${t('oldBal')}: ${rs(D.owed.get(c.id) || 0)}` : null, t('thanks')].filter(x => x !== null).join('\n');
}
let shareText = '';
const share = (text, phone) => { shareText = text; return `<a class="btn" target="_blank" rel="noopener" href="https://wa.me/${Core.waPhone(phone, shop().cc || '92')}?text=${encodeURIComponent(text)}">${t('whatsapp')}</a>${btn('copy', t('copy'))}`; };
function receipt(s, change, fresh, extra) {
  show(`<div>${fresh ? `<div class="okay"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24"/><path d="M14 25l7 7 14-15"/></svg><h2>${t('saved')}</h2></div>${change ? `<div class="sum"><span>${t('change')}</span><b class="big">${Rs(change)}</b></div>` : ''}${s.cust ? `<div class="slip"><div><span>${t('oldOwe')}</span><b>${Rs(Core.r2(owed(byId(s.cust)) - s.total + s.paid + (extra || 0)))}</b></div><div class="owe"><span>${t('thisBill')}</span><b dir="ltr">+ ${Rs(s.total)}</b></div><div class="got"><span>${t('paidNow')}</span><b dir="ltr">− ${Rs(Core.r2(s.paid + (extra || 0)))}</b></div><div class="tot"><span>${t('oweNow')}</span><b>${Rs(owed(byId(s.cust)))}</b></div></div>` : ''}${btn('close', t('next'), 'go2 wide', 'autofocus')}` : head(t('billNo', { n: N(s.no) }))}${receiptHtml(s)}
  <div class="row">${share(receiptText(s), byId(s.cust)?.phone)}${framed ? '' : btn('print', t('print'), '', `data-id="${esc(s.id)}"`)}</div>${!fresh && !s.void ? btn('voidBill', t('cancelBill'), 'plain owe', `data-id="${esc(s.id)}"`) : ''}</div>`);
}

// ---------- khata ----------
// took - paid = still owes. Every place that shows a balance shows where it came from.
const owed = c => D.owed.get(c.id) || 0, late = c => Core.isLate(L.get(c.id), c.due, Date.now());
const dstr = at => new Date(at).toLocaleDateString(locale(), { day: 'numeric', month: 'short', ...(new Date(at).getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
const isoDay = at => { const d = new Date(at); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const dueAt = c => new Date(c.due + 'T12:00').getTime();
const balHtml = b => b > 0 ? `<b class="owe">${Rs(b)}</b><small>${t('owes')}</small>` : b < 0 ? `<b class="got">${Rs(-b)}</b><small>${t('advance')}</small>` : `<small class="got">${t('clearBal')}</small>`;
function custRows(q, a) {
  q = q.trim().toLowerCase(); const main = a === 'cust', f = main ? ui.kf : 'all';
  const l = G.c.filter(c => (!q || c.name.toLowerCase().includes(q) || Words.plain(c.name).includes(Words.plain(q)) || (c.phone || '').replace(/\D/g, '').includes(q.replace(/\D/g, '') || '-')) && (f === 'all' || (f === 'owe' ? owed(c) > 0 : f === 'late' ? late(c) : owed(c) <= 0))).sort((x, y) => owed(y) - owed(x) || x.name.localeCompare(y.name));
  return l.map(c => {
    const b = owed(c), paid = L.get(c.id)?.paidAt, sub = b > 0 && c.due ? t('promiseOn', { d: esc(dstr(dueAt(c))) }) : paid ? t('lastPaid', { d: esc(dstr(paid)) }) : b > 0 ? t('neverPaid') : N(c.phone || '');
    const row = btn(a, `${face(c)}<span><b>${esc(c.name)}</b><small class="${main && late(c) ? 'owe' : ''}">${sub}</small></span><span class="end">${balHtml(b)}</span>`, 'li pic3', `data-id="${esc(c.id)}"`);
    return main ? `<div class="crow">${row}${btn('entry', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg><span>${t('gotPay')}</span>`, 'rcv', `data-id="${esc(c.id)}" data-v="got" aria-label="${t('gotPay')}: ${esc(c.name)}"`)}</div>` : row;
  }).join('') || `<p class="empty">${t(G.c.length ? 'noItem' : 'noCust').replace(t('noItem'), t('none'))}</p>`;
}
const pays = () => G.e.filter(e => !e.void && e.dir === 'got').sort((a, b) => b.at - a.at);
function payRows() {
  const q = ui.cq.trim().toLowerCase(), l = pays().filter(e => !q || (byId(e.cust)?.name || '').toLowerCase().includes(q)); let day = '';
  return l.slice(0, ui.nPays).map(e => { const c = byId(e.cust) || { id: '', name: '?' }, d = dayStart(e.at) === dayStart(Date.now()) ? t('today') : dstr(e.at), h = d !== day ? `<h3 class="dayh">${esc(day = d)}</h3>` : ''; return h + btn('entryPage', `${face(c)}<span><b>${esc(c.name)}</b><small>${esc(when(e.at))} · ${t(e.method === 'online' ? 'online' : 'cash')}${e.no ? ' · ' + t('withBill', { n: N(e.no) }) : ''}</small></span><span class="end"><b class="got" dir="ltr">+ ${Rs(e.amt)}</b></span>`, 'li pic3', `data-id="${esc(e.id)}"`); }).join('') + (l.length > ui.nPays ? btn('morePays', t('more'), 'wide') : '') || `<p class="empty">${t('noPays')}</p>`;
}
const sumLine = (l, unit = '') => `<div class="eq"><div class="e1"><span>${t('took')}</span><b>${Rs(l.took)}</b></div><i>−</i><div class="e2"><span>${t('paidBack')}</span><b>${Rs(l.paid)}</b></div><i>=</i><div class="e3"><span>${l.bal < 0 ? t('advance') : t('owes')}</span><b>${Rs(Math.abs(l.bal))}</b></div></div>`;
function custPage(c) {
  const l = L.get(c.id) || { rows: [], took: 0, paid: 0, bal: 0 }, id = `data-id="${esc(c.id)}"`;
  const what = r => r.type === 'bill' ? t('billNo', { n: N(r.no) }) : r.note === '@opening' ? t('oldOwe') : t(r.type === 'got' ? 'gotPay' : 'gave');
  show(`<div class="fullbox cpage"><div class="chead">${face(c)}<div><h2>${esc(c.name)}</h2><small>${c.phone ? N(c.phone) : ''}</small></div>${btn('editCust', '✎', 'ghost', `${id} aria-label="${t('editCust')}"`)}${btn('close', t('close'), 'ghost')}</div>
  <div class="grow1">${sumLine(l)}<div class="row tools">${l.bal > 0 ? wa(t('dues', { c: c.name, s: shopName(), a: rs(l.bal) }), c.phone, t('remind')) + btn('promise', `📅 ${c.due ? t('promiseOn', { d: esc(dstr(dueAt(c))) }) : t('promise')}`, late(c) && c.due ? 'owe' : '', id) : ''}${l.rows.length ? btn('statement', `📄 ${t('statement')}`, '', id) : ''}</div>
  <h3 class="dayh">${t('history')}</h3>${l.rows.length ? `<div class="lrow lrowh"><span>${t('date')}</span><span>${t('udhaar')}</span><span>${t('colGot')}</span><span>${t('balance')}</span></div>${l.rows.slice().reverse().map(r => btn(r.type === 'bill' ? 'showBill' : 'entryPage', `<span><b>${what(r)}</b><small>${esc(dstr(r.at))}${r.note && r.note !== '@opening' ? ' · ' + esc(r.note) : ''}</small></span><span class="owe">${r.type === 'got' ? '' : N(fmt(r.amt))}</span><span class="got">${r.type === 'got' ? N(fmt(r.amt)) : ''}</span><b>${N(fmt(r.bal))}</b>`, `lrow ${r.type === 'got' ? 'isgot' : ''}`, `data-id="${esc(r.id)}"`)).join('')}` : `<p class="empty">${t('noHist')}</p>`}</div>
  <div class="foot2 duo">${btn('entry', t('gave'), 'red', id + ' data-v="gave"')}${btn('entry', t('gotPay'), 'go2', id + ' data-v="got"')}</div></div>`, 'full');
}
const wa = (text, phone, label) => `<a class="btn wa" target="_blank" rel="noopener" href="https://wa.me/${Core.waPhone(phone, shop().cc || '92')}?text=${encodeURIComponent(text)}">${label}</a>`;
function entryForm(c, dir) {
  const b = owed(c), got = dir === 'got', chips = got && b > 0 ? [[b, `${t('full')} ${N(fmt(b))}`], ...[500, 1000, 2000, 5000].filter(n => n < b).map(n => [n, N(fmt(n))])] : [100, 500, 1000, 2000].map(n => [n, N(fmt(n))]);
  show(`<form data-f="entry" data-id="${esc(c.id)}" data-v="${dir}">${head(t(got ? 'gotPay' : 'gave'))}<div class="whoP">${face(c)}<b>${esc(c.name)}</b><span class="end">${balHtml(b)}</span></div>
  <label>${t(got ? 'howMuch' : 'howGave')}<input id="f-amt" name="amt" class="huge" inputmode="decimal" dir="ltr" autocomplete="off" placeholder="0" autofocus></label><div class="row amts">${chips.map(([v, x]) => btn('amtChip', x, 'chip', `data-v="${v}"`)).join('')}</div><div class="after" id="after"></div>
  ${got ? `<div class="seg" role="radiogroup">${['cash', 'online'].map((m, i) => `<label class="rad"><input type="radio" name="method" value="${m}" ${i ? '' : 'checked'}><span>${t(m)}</span></label>`).join('')}</div>` : ''}<details><summary>${t('details')}</summary><div class="two"><label>${t('date')}<input type="date" id="f-date" name="date" value="${isoDay(Date.now())}" max="${isoDay(Date.now())}"></label>${fld('note', t('note'))}</div></details>${err}<button class="${got ? 'go2' : 'red'} wide">${t('save')}</button></form>`);
  drawAfter($('#dlg form'));
}
function drawAfter(f) { const b = owed(byId(f.dataset.id)), a = num(f.elements.amt.value), got = f.dataset.v === 'got', n = Core.r2(got ? b - (a || 0) : b + (a || 0)); $('#after').innerHTML = `<span dir="ltr">${N(fmt(b))} ${got ? '−' : '+'} ${N(fmt(a || 0))} =</span><span><small>${n < 0 ? t('advance') : t('leftAfter')}</small><b class="${n > 0 ? 'owe' : 'got'}">${Rs(Math.abs(n))}</b></span>`; }
function entryPage(e, fresh) {
  const c = byId(e.cust), row = (L.get(e.cust)?.rows || []).find(r => r.id === e.id), got = e.dir === 'got', after = row?.bal ?? owed(c), before = Core.r2(after + (got ? e.amt : -e.amt)), side = v => v < 0 ? `${t('advance')} ${Rs(-v)}` : Rs(v);
  const text = t('payMsg', { c: c.name, s: shopName(), a: rs(e.amt), b: rs(before), l: after < 0 ? `${t('advance')} ${rs(-after)}` : rs(after) });
  show(`<div>${fresh ? '' : head(t(got ? 'gotPay' : 'gave'))}${fresh ? `<div class="okay"><svg viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24"/><path d="M14 25l7 7 14-15"/></svg><h2>${t(got ? 'gotPay' : 'gave')}</h2></div>` : ''}<div class="whoP">${face(c)}<b>${esc(c.name)}</b><span class="mute">${esc(when(e.at))}</span></div>
  <div class="slip"><div><span>${t('owedBefore')}</span><b>${side(before)}</b></div><div class="${got ? 'got' : 'owe'}"><span>${t(got ? 'gotPay' : 'gave')}</span><b dir="ltr">${got ? '−' : '+'} ${Rs(e.amt)}</b></div><div class="tot"><span>${t('oweNow')}</span><b class="${after > 0 ? 'owe' : 'got'}">${side(after)}</b></div></div>${e.note && e.note !== '@opening' ? `<p class="mute" style="margin:0">${esc(e.note)}</p>` : ''}
  ${fresh ? btn('cust', t('doneBtn'), 'go2 wide', `data-id="${esc(c.id)}" autofocus`) : ''}${got ? `<div class="row">${share(text, c.phone)}</div>` : ''}${fresh ? '' : btn('delEntry', t('cancelEntry'), 'plain owe', `data-id="${esc(e.id)}"`)}</div>`);
}
const custForm = (c, pickIt) => show(`<form data-f="cust" data-id="${esc(c?.id || '')}" ${pickIt ? 'data-pick="1"' : ''}>${head(t(c ? 'editCust' : 'newCust'))}<div class="inp">${fld('name', t('name'), c?.name, { focus: 1 })}${micBtn('f-name')}</div>${fld('phone', t('phone'), c?.phone, { tel: 1 })}${c ? '' : fld('open', t('opening'), '', { num: 1 })}${err}<button class="go2 wide">${t('save')}</button></form>`);

// ---------- stock ----------
function goods() {
  const q = ui.sq.trim().toLowerCase(), l = products().filter(p => match(p, q) && (!ui.low || isLow(p))).sort((a, b) => isLow(b) - isLow(a) || pname(a).localeCompare(pname(b)));
  return l.map(p => btn('item', `<span class="box k-${catOf(p)}">${pic(p)}</span><span><b>${esc(pname(p))}</b>${left(p)}</span><span class="end"><b>${p.price > 0 ? Rs(p.price) : `<span class="owe">${t('setPrice')}</span>`}</b><small>${t('per', { u: t(p.unit) })}</small></span>`, 'li pic3', `data-id="${esc(p.id)}"`)).join('') || (products().length ? `<p class="empty">${t('noItem')}</p>` : starters());
}
function itemPage(p) {
  const s = D.stock.get(p.id) || 0, id = `data-id="${esc(p.id)}"`;
  show(`<div>${head(esc(pname(p)))}<div class="hero k-${catOf(p)}">${pic(p)}<b class="big">${t('left', { q: N(qtyFmt(s)), u: t(p.unit) })}</b></div><div><div class="kv"><span>${t('price')}</span>${Rs(p.price)}</div><div class="kv"><span>${t('cost')}</span>${Rs(p.cost)}</div></div>${btn('move', t('stockIn'), 'pri wide', id + ' data-v="in"')}<div class="row">${btn('move', t('fixCount'), '', id + ' data-v="adj"')}${btn('move', t('damaged'), '', id + ' data-v="dmg"')}</div>${btn('editItem', t('editItem'), 'plain', id)}</div>`);
}
function itemForm(p, o = {}) {
  show(`<form data-f="item" data-id="${esc(p?.id || '')}" data-img="${esc(p?.img || '')}">${head(t(p ? 'editItem' : 'addItem'))}<div class="itop"><div id="fpic"></div><div class="inp">${fld('name', t('name'), p?.name, { focus: !p, list: 'known' })}${micBtn('f-name')}</div></div><datalist id="known">${CATALOG.map(c => `<option value="${esc(c.name)}">${c.ur}</option>`).join('')}</datalist>
  <div class="two">${fld('price', t('price'), p?.price || '', { num: 1, focus: !!p })}${sel('unit', t('unit'), p?.unit || 'pcs', UNITLIST.map(u => [u, t(u)]))}</div><div class="two">${fld('cost', t('cost'), p?.cost || '', { num: 1 })}${p ? fld('low', t('lowAt'), p.low || '', { num: 1 }) : fld('open', t('openQty'), '', { num: 1 })}</div>
  <details ${o.code || p?.code ? 'open' : ''}><summary>${t('details')}</summary><div>${fld('ur', t('urName'), p?.ur)}${sel('cat', t('group'), p ? catOf(p) : 'other', CATS.map(c => [c, t(c)]))}${p ? '' : fld('low', t('lowAt'), '', { num: 1 })}<div class="inp">${fld('code', t('barcode'), p?.code || o.code)}${scanBtn('f-code')}</div></div></details>${err}<button class="go2 wide">${t('save')}</button>${p ? btn('delItem', t('remove'), 'plain owe', `data-id="${esc(p.id)}"`) : ''}</form>`);
  drawFormPic($('#dlg form'));
}
function drawFormPic(f) { const x = f.elements, p = { name: x.name.value, cat: x.cat.value, img: f.dataset.img }; $('#fpic').innerHTML = `<label class="box k-${catOf(p)}" for="photo">${pic(p)}<span class="cam">📷</span></label><input id="photo" type="file" accept="image/*" class="hid" aria-label="${t('photo')}">${p.img ? btn('noPhoto', '×', 'xpic', `aria-label="${t('noPhoto')}"`) : ''}`; }

// ---------- reports ----------
function range() { const n = Date.now(), a = { today: 0, yesterday: -1, d7: -6, d30: -29 }[ui.range]; return [dayStart(n, a), dayStart(n, ui.range === 'yesterday' ? 0 : 1)]; }
function chart() {
  const n = ui.range === 'd30' ? 30 : 7, now = Date.now(), days = Array.from({ length: n }, (_, i) => ({ at: dayStart(now, i - n + 1), v: 0 }));
  for (const s of G.s) if (!s.void && s.at >= days[0].at) { let i = n - 1; while (i > 0 && s.at < days[i].at) i--; days[i].v += s.total; }
  const max = Math.max(1, ...days.map(d => d.v)), on = ui.range === 'yesterday' ? n - 2 : n - 1;
  return `<div class="chart">${days.map((d, i) => `<div class="${i === on ? 'now' : ''}"><i style="height:${d.v ? Math.max(2, d.v / max * 100) : 0}%">${n === 7 ? N(d.v >= 1000 ? (d.v / 1000).toFixed(1) + 'k' : d.v || '') : ''}</i><span>${n === 7 ? esc(new Date(d.at).toLocaleDateString(locale(), { weekday: 'short' })) : (n - 1 - i) % 5 ? '' : new Date(d.at).getDate()}</span></div>`).join('')}</div>`;
}
const kv = (l, v, c = '') => `<div class="kv ${c}"><span>${l}</span><b>${v}</b></div>`;

const VIEW = {
  bill: () => { setTimeout(() => $('#total') && sums()); const any = products().length; return `<div class="billing"><div>${any ? `<div class="inp"><input id="find" type="search" placeholder="${t('find')}" aria-label="${t('find')}" value="${esc(ui.q)}" autocomplete="off" enterkeyhint="done">${scanBtn()}${btn('order', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM5 11a7 7 0 0 0 14 0M12 18v3"/></svg><span class="lg">${t('say')}</span><span class="sm">${t('speak')}</span>`, 'saybtn')}</div><div class="scroll" id="cats">${catChips('cat', ['all', ...CATS].filter(c => c === 'all' || products().some(p => catOf(p) === c)), ui.cat)}</div>` : ''}<div class="row" id="held">${heldBar()}</div><div id="tiles">${tiles()}</div><div id="go">${goBar()}</div></div><section class="cart ${cartOpen ? 'open' : ''}" id="cart" aria-label="${t('bill')}">${cartHtml()}</section></div>`; },
  khata: () => {
    const o = G.c.map(owed).filter(b => b > 0), now = Date.now(), m = new Date(now); m.setDate(1); const got = from => pays().filter(e => e.at >= from).reduce((a, e) => a + e.amt, 0), tab = ui.ktab === 'pays';
    return `<div class="slab"><div class="fig"><span>${t('toCollect')}</span><b>${Rs(o.reduce((a, b) => a + b, 0))}</b><span>${t('fromN', { n: N(o.length) })}</span></div><div class="mini"><div><span>${t('gotToday')}</span><b>${Rs(got(dayStart(now)))}</b></div><div><span>${t('thisMonth')}</span><b>${Rs(got(dayStart(m)))}</b></div></div></div>
    <div class="kact">${btn('whoPaid', `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v13M6 11l6 6 6-6M4 21h16"/></svg>${t('gotPay')}`, 'go2', o.length || G.c.length ? '' : 'disabled')}${btn('newCust', `<span class="pic">👤</span>${t('newCust')}`, 'pri')}${btn('manyNames', `<span class="pic">👥</span>${t('manyNames')}`)}</div>
    ${seg('ktab', ui.ktab, [['cust', t('customers')], ['pays', t('payments')]])}<div style="height:10px"></div><input id="cfind" type="search" placeholder="${t('findCust')}" aria-label="${t('findCust')}" value="${esc(ui.cq)}" autocomplete="off">
    ${tab ? '' : `<div class="scroll">${[['all', 'all', G.c.length], ['owe', 'fOwe', o.length], ['late', 'fLate', G.c.filter(late).length], ['clear', 'fClear', G.c.length - o.length]].map(([v, k, n]) => btn('kf', `<span>${t(k)} ${N(n)}</span>`, 'chip', `data-v="${v}" aria-pressed="${v === ui.kf}"`)).join('')}</div>`}<div class="list ${tab ? '' : 'khata'}" id="custs">${tab ? payRows() : custRows(ui.cq, 'cust')}</div>`;
  },
  stock: () => { const ps = products(), v = ps.reduce((a, p) => a + Math.max(0, D.stock.get(p.id) || 0) * (p.cost || 0), 0), low = ps.filter(isLow).length, np = ps.filter(p => !(p.price > 0)).length; return `<div class="slab"><div class="fig"><span>${t('stockVal')}</span><b>${Rs(Math.round(v))}</b></div></div>
    <div class="acts">${btn('receive', `<span class="pic">🚚</span>${t('stockIn')}`, 'k-veg', ps.length ? '' : 'disabled')}${btn('prices', `<span class="pic">🏷️</span>${t('prices')}`, 'k-grain', ps.length ? '' : 'disabled')}${btn('ready', `<span class="pic">🛒</span>${t('ready')}`, 'k-snack')}${btn('editItem', `<span class="pic">➕</span>${t('oneItem')}`, 'k-dairy')}${btn('pasteItems', `<span class="pic">📋</span>${t('pasteList')}`, 'k-drink')}${btn('buyList', `<span class="pic">📝</span>${t('buyList')}`, 'k-care')}</div>
    ${np ? btn('prices', t('needPrice', { n: N(np) }), 'pri wide') : ''}${ps.length ? `<div class="row" style="margin-top:14px"><div class="grow"><input id="sfind" type="search" placeholder="${t('find')}" aria-label="${t('find')}" value="${esc(ui.sq)}" autocomplete="off"></div>${btn('low', `<span>${t('lowN')} (${N(low)})</span>`, 'chip', `aria-pressed="${ui.low}"`)}</div>` : ''}<div class="list goods" id="goods">${goods()}</div>`; },
  reports: () => {
    const [a, b] = range(), r = Core.report(G, a, b), bills = G.s.filter(s => s.at >= a && s.at < b).sort((x, y) => y.at - x.at), ex = G.x.filter(x => !x.void && x.at >= a && x.at < b).sort((x, y) => y.at - x.at), max = r.top[0]?.amt || 1, none = `<p class="empty">${t('none')}</p>`;
    return `<div class="slab"><div class="fig"><span>${t('sales')}</span><b>${Rs(r.sales)}</b><span>${t('billsN', { n: N(r.bills) })}</span></div></div>
    <div class="cards"><div class="cd1"><span>${t('net')}</span><b>${Rs(r.net)}</b></div><div class="cd2"><span>${t('moneyIn')}</span><b>${Rs(r.cash + r.online)}</b></div><div class="cd3"><span>${t('givenU')}</span><b>${Rs(r.udhaar)}</b></div><div class="cd4"><span>${t('expenses')}</span><b>${Rs(r.expenses)}</b></div></div>
    <div class="scroll">${['today', 'yesterday', 'd7', 'd30'].map(v => btn('range', t(v), 'chip', `data-v="${v}" aria-pressed="${v === ui.range}"`)).join('')}</div>
    <div class="cols"><section class="full"><h2>${t('byDay')}</h2>${chart()}</section>
    <section><h2>${t('net')}</h2>${kv(t('gross'), Rs(r.gross))}${kv(t('expenses'), Rs(-r.expenses))}${r.damage ? kv(t('damaged'), Rs(-r.damage)) : ''}${kv(t('net'), Rs(r.net), 'tot')}${r.noCost ? `<p class="mute">${t('noCost', { a: Rs(r.noCost) })}</p>` : ''}</section>
    <section><h2>${t('moneyIn')}</h2>${kv(t('cashIn'), Rs(r.cash))}${kv(t('online'), Rs(r.online))}${r.collected ? kv(t('collected'), Rs(r.collected), 'sub') : ''}${kv(t('givenU'), `<span class="owe">${Rs(r.udhaar)}</span>`)}${r.bought ? kv(t('bought'), Rs(r.bought)) : ''}</section>
    <section><h2>${t('topItems')}</h2>${r.top.slice(0, 7).map(x => `<div class="best k-${catOf(byId(x.pid) || {})}">${pic(byId(x.pid) || { name: '' })}<div><div class="sum"><span>${esc(x.pid ? lname(x) : t('miscName'))} ${x.pid ? `<small class="mute">${N(qtyFmt(x.qty))} ${t(x.unit)}</small>` : ''}</span><b>${Rs(x.amt)}</b></div><div class="hbar" style="width:${Math.max(1, x.amt / max * 100)}%"></div></div></div>`).join('') || none}</section>
    <section><div class="sum"><h2>${t('expenses')}</h2>${btn('expense', t('addExp'), 'pri')}</div>${ex.map(x => btn('delExp', `<span><b>${t(x.cat)}</b><small>${esc(when(x.at))}${x.note ? ' · ' + esc(x.note) : ''}</small></span><span class="end"><b>${Rs(x.amt)}</b></span>`, 'li', `data-id="${esc(x.id)}"`)).join('') || none}</section>
    <section class="full"><h2>${t('bills')}</h2>${bills.slice(0, ui.nBills).map(s => btn('showBill', `<span><b>${t('billNo', { n: N(s.no) })}</b><small>${esc(when(s.at))} · ${s.void ? t('cancelled') : s.cust ? esc(byId(s.cust)?.name) : t(s.method)}</small></span><span class="end"><b class="${s.paid < s.total ? 'owe' : ''}">${Rs(s.total)}</b></span>`, 'li' + (s.void ? ' x' : ''), `data-id="${esc(s.id)}"`)).join('') || none}${bills.length > ui.nBills ? btn('more', t('more'), 'wide') : ''}</section></div>`;
  },
  shop: () => { const s = shop(); return `<div class="cols"><form data-f="shop" style="display:grid;gap:12px;align-content:start"><div><h2>${t('shop')}</h2><span class="mute">${t('shopInfo')}</span></div>${fld('name', t('shopName'), s.name)}${fld('phone', t('phone'), s.phone, { tel: 1 })}${fld('address', t('address'), s.address)}${sel('cc', t('country'), s.cc || '92', [['92', 'Pakistan (+92)'], ['91', 'India (+91)']])}${err}<button class="pri wide">${t('save')}</button></form>
    <section style="display:grid;gap:12px;align-content:start"><h2>${t('backup')}</h2><p style="margin:0;max-width:60ch">${t('backupWhy')}</p><b>${t('lastBackup', { d: s.backupAt ? esc(when(s.backupAt)) : t('never') })}</b>${btn('backup', t('saveBackup'), 'pri wide')}<label class="btn" for="restore">${t('loadBackup')}</label><input id="restore" type="file" accept=".json,application/json" class="hid"></section></div>`; },
};

// ---------- buttons ----------
const startShop = () => replaceAll([{ id: 'shop', k: 'shop', cc: shop().cc || '92', since: Date.now(), u: Date.now() }]);
const ACT = {
  go: b => { location.hash = b.dataset.v; }, lang: b => { lang = b.dataset.v; mem.set('lang', lang); render(); }, close: hide,
  cat: b => { ui.cat = b.dataset.v; ui.q = ''; const x = $('#cats').scrollLeft; render(); $('#cats').scrollLeft = x; }, tap: b => tapItem(byId(b.dataset.id)),
  misc: () => show(`<form data-f="misc">${head(t('misc'))}${fld('amt', t('amount'), '', { num: 1, focus: 1 })}${fld('name', t('what'), '')}${err}<button class="pri wide">${t('add')}</button></form>`),
  qchip: b => { const f = b.form; delete f.dataset.rs; f.elements.qty.value = b.dataset.v; f.requestSubmit(); },
  hold: () => { mem.set('held', [...heldBills(), { ...cart, at: Date.now() }]); cart = newCart(); cartOpen = false; mem.set('cart', cart); render(); }, resume: b => { const h = heldBills(), [x] = h.splice(b.dataset.i, 1); if (!x) return; if (cart.items.length) h.push({ ...cart, at: Date.now() }); mem.set('held', h); cart = Object.assign(newCart(), x); mem.set('cart', cart); render(); },
  cartOpen: () => { cartOpen = true; drawCart(); }, cartClose: () => { cartOpen = false; drawCart(); }, cartClear: async () => { if (await ask(t('clear') + '?', t('clear'))) { cart = newCart(); cartOpen = false; drawCart(); } },
  plus: b => { const l = cart.items[b.dataset.i]; l.qty = Core.r3(l.qty + 1); drawCart(); }, minus: b => { const l = cart.items[b.dataset.i]; l.qty = Core.r3(l.qty - 1); if (l.qty <= 0) cart.items.splice(b.dataset.i, 1); drawCart(); }, drop: b => { cart.items.splice(b.dataset.i, 1); drawCart(); },
  line: b => { const p = byId(cart.items[b.dataset.i].pid); if (p) qtyForm(p); }, method: b => { cart.method = b.dataset.v; drawCart(); }, note: b => { cart.recv = b.dataset.v; drawCart(); }, saveBill,
  pickCust: () => show(`<div>${head(t('pick'))}${btn('newCust', t('newCust'), 'pri', 'data-pick="1"')}<input id="pfind" type="search" placeholder="${t('findCust')}" aria-label="${t('findCust')}" autocomplete="off"><div class="list" style="margin:0" id="pcusts">${custRows('', 'picked')}</div></div>`),
  picked: b => { cart.cust = b.dataset.id; hide(); drawCart(); },
  copy: async () => { try { await navigator.clipboard.writeText(shareText); toast(t('copied')); } catch { toast(shareText); } },
  print: b => { $('#print').innerHTML = receiptHtml(byId(b.dataset.id)); window.print(); },
  showBill: b => receipt(byId(b.dataset.id), 0, false), voidBill: async b => { if (await ask(t('cancelAsk'), t('cancelBill')) && await put(...[byId(b.dataset.id), ...withBill(byId(b.dataset.id))].map(x => ({ ...x, void: Date.now() })))) { hide(); render(); toast(t('cancelled')); } },
  cust: b => custPage(byId(b.dataset.id)), newCust: b => custForm(null, b.dataset.pick), editCust: b => custForm(byId(b.dataset.id)),
  entry: b => entryForm(byId(b.dataset.id), b.dataset.v), entryPage: b => entryPage(byId(b.dataset.id)), amtChip: b => { b.form.elements.amt.value = fmt(Number(b.dataset.v)); drawAfter(b.form); },
  whoPaid: () => { show(`<div>${head(t('whoPaid'))}<input id="pfind" data-to="paidBy" type="search" placeholder="${t('findCust')}" aria-label="${t('findCust')}" autocomplete="off"><div class="list" style="margin:0" id="pcusts">${custRows('', 'paidBy')}</div></div>`); }, paidBy: b => entryForm(byId(b.dataset.id), 'got'),
  ktab: b => { ui.ktab = b.dataset.v; ui.nPays = 40; render(); }, kf: b => { ui.kf = b.dataset.v; render(); }, morePays: () => { ui.nPays += 100; $('#custs').innerHTML = payRows(); },
  promise: b => { const c = byId(b.dataset.id); show(`<form data-f="promise" data-id="${esc(c.id)}">${head(t('promise'))}<label>${t('promiseHint')}<input type="date" id="f-due" name="due" value="${esc(c.due || '')}"></label>${err}<button class="go2 wide">${t('save')}</button></form>`); },
  statement: b => { const c = byId(b.dataset.id), l = L.get(c.id), text = [`${shopName()} · ${c.name}`, '', ...l.rows.slice(-25).map(r => `${dstr(r.at)}  ${r.type === 'got' ? '− ' + rs(r.amt) + ' ' + t('gotPay') : '+ ' + rs(r.amt) + ' ' + (r.type === 'bill' ? t('billNo', { n: r.no }) : r.note === '@opening' ? t('oldOwe') : t('udhaar'))}  = ${rs(r.bal)}`), '', `${t('took')}: ${rs(l.took)}`, `${t('paidBack')}: ${rs(l.paid)}`, `${l.bal < 0 ? t('advance') : t('owes')}: ${rs(Math.abs(l.bal))}`].join('\n'); show(`<div>${head(t('statement'))}<pre class="rcpt" dir="auto">${esc(text)}</pre><div class="row">${share(text, c.phone)}</div>${btn('cust', t('back'), 'plain', `data-id="${esc(c.id)}"`)}</div>`); },
  delEntry: async b => { const e = byId(b.dataset.id); if (await ask(t('delEntry'), t('cancelEntry')) && await put({ ...e, void: Date.now() })) { render(); custPage(byId(e.cust)); } },
  item: b => itemPage(byId(b.dataset.id)), editItem: b => itemForm(byId(b.dataset.id)), low: () => { ui.low = !ui.low; render(); },
  move: b => { const p = byId(b.dataset.id), v = b.dataset.v, u = ` (${t(p.unit)})`; show(`<form data-f="move" data-id="${esc(p.id)}" data-v="${v}">${head(t({ in: 'stockIn', adj: 'fixCount', dmg: 'damaged' }[v]))}<span>${esc(pname(p))} · ${t('left', { q: N(qtyFmt(D.stock.get(p.id) || 0)), u: t(p.unit) })}</span>${fld('qty', t(v === 'adj' ? 'nowHave' : 'qty') + u, '', { num: 1, focus: 1 })}${v === 'in' ? `<div class="two">${fld('cost', t('cost'), p.cost || '', { num: 1, small: t('per', { u: t(p.unit) }) })}${fld('price', t('price'), p.price || '', { num: 1, small: t('per', { u: t(p.unit) }) })}</div>` : ''}${err}<button class="pri wide">${t('save')}</button></form>`); },
  delItem: async b => { if (await ask(t('delItem'), t('remove')) && await put({ ...byId(b.dataset.id), off: true })) { cart.items = cart.items.filter(l => l.pid !== b.dataset.id); mem.set('cart', cart); hide(); render(); } },
  range: b => { ui.range = b.dataset.v; ui.nBills = 15; render(); }, more: () => { ui.nBills += 50; render(); },
  expense: () => show(`<form data-f="expense">${head(t('addExp'))}${sel('cat', t('what'), 'food', ['food', 'rent', 'power', 'wage', 'transport', 'other'].map(c => [c, t(c)]))}${fld('amt', t('amount'), '', { num: 1, focus: 1 })}${fld('note', t('note'))}${err}<button class="pri wide">${t('save')}</button></form>`),
  delExp: async b => { if (await ask(t('delExp'), t('remove')) && await put({ ...byId(b.dataset.id), void: Date.now() })) render(); },
  startMine: async () => { if (await ask(t('startWhy'), t('startMine')) && await startShop()) { navigator.storage?.persist?.().catch(() => { }); history.replaceState(null, '', '#shop'); ui.view = 'shop'; render(); /* no hashchange, so the name box keeps the cursor */ $('#f-name')?.focus(); } },
  backup: async () => {
    const at = Date.now(), d = new Date(), filename = `dukanza-backup-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}.json`, data = JSON.stringify({ app: 'karyana', v: 1, at, records: [...recs.values()] });
    try {
      if (framed) { if (!downloads) throw 0; await downloads.save({ filename, data }); }
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
    } catch { return toast(t('saveFail')); }
    if (await put({ ...shop(), id: 'shop', k: 'shop', backupAt: at })) render();
  },
};
const FORM = {
  qty: f => { const p = byId(f.dataset.id), price = readNum(f, 'price'); if (f.dataset.rs) { const a = readNum(f, 'rs'); setLine(p, Core.qtyForRupees(a, price), price, a); } else setLine(p, readNum(f, 'qty'), price); hide(); },
  misc: f => { const a = readNum(f, 'amt'); cart.items.push({ pid: null, name: f.elements.name.value.trim() || t('miscName'), unit: 'pcs', qty: 1, price: a, cost: 0, amt: a }); hide(); drawCart(); },
  cust: async f => {
    const old = byId(f.dataset.id), name = readText(f, 'name'), open = old ? 0 : readNum(f, 'open', 0), c = { ...old, id: old?.id || uid(), k: 'c', name, phone: f.elements.phone.value.trim() };
    if (G.c.some(x => x.id !== c.id && Words.plain(x.name) === Words.plain(name))) { f.elements.name.focus(); throw new Bad(t('sameName')); }
    if (!await put(c, ...(open ? [{ id: uid(), k: 'e', cust: c.id, dir: 'gave', amt: open, note: '@opening', at: Date.now() }] : []))) return;
    if (f.dataset.pick) { cart.cust = c.id; hide(); drawCart(); } else { render(); custPage(c); }
  },
  entry: async f => {
    const a = readNum(f, 'amt'), c = byId(f.dataset.id), v = f.elements, day = v.date.value, today = isoDay(Date.now()); if (!day || day > today) { $('details', f).open = true; throw new Bad(t('badDate')); }
    const e = { id: uid(), k: 'e', cust: c.id, dir: f.dataset.v, amt: Core.r2(a), method: v.method?.value || 'cash', note: v.note.value.trim(), at: day === today ? Date.now() : new Date(day + 'T12:00').getTime() };
    if (await put(e, ...(e.dir === 'got' && c.due && owed(c) - e.amt <= 0 ? [{ ...c, due: '' }] : []))) { render(); entryPage(e, true); }
  },
  promise: async f => { const c = byId(f.dataset.id); if (await put({ ...c, due: f.elements.due.value })) { render(); custPage(byId(c.id)); } },
  item: async f => {
    const old = byId(f.dataset.id), v = f.elements, code = v.code.value.trim(), p = { ...old, id: old?.id || uid(), k: 'p', name: readText(f, 'name'), ur: v.ur.value.trim(), unit: v.unit.value, cat: v.cat.value, cost: readNum(f, 'cost', 0), price: readNum(f, 'price'), low: readNum(f, 'low', 0), code, img: f.dataset.img || '' }, open = old ? 0 : readNum(f, 'open', 0);
    if (code && products().some(x => x.code === code && x.id !== p.id)) { $('details', f).open = true; v.code.focus(); throw new Bad(t('dupCode')); }
    if (await put(p, ...(open ? [{ id: uid(), k: 'm', pid: p.id, type: 'open', qty: open, cost: p.cost, at: Date.now() }] : []))) { for (const l of cart.items) if (l.pid === p.id && l.unit !== p.unit) l.unit = p.unit; hide(); render(); toast(t('done')); }
  },
  move: async f => {
    const p = byId(f.dataset.id), v = f.dataset.v, q = readNum(f, 'qty', v === 'adj' && f.elements.qty.value.trim() === '0' ? 0 : undefined), out = [];
    const m = { id: uid(), k: 'm', pid: p.id, type: v, cost: p.cost, at: Date.now(), qty: v === 'adj' ? Core.r3(q - (D.stock.get(p.id) || 0)) : v === 'dmg' ? -q : q };
    if (v === 'in') { m.cost = readNum(f, 'cost', 0); out.push({ ...p, cost: m.cost || p.cost, price: readNum(f, 'price', p.price) }); }
    if (await put(m, ...out)) { hide(); render(); toast(t('done')); }
  },
  expense: async f => { const a = readNum(f, 'amt'); if (await put({ id: uid(), k: 'x', cat: f.elements.cat.value, amt: a, note: f.elements.note.value.trim(), at: Date.now() })) { hide(); render(); toast(t('done')); } },
  shop: async f => { const v = f.elements; const first = !shop().name && !products().length; if (await put({ ...shop(), id: 'shop', k: 'shop', name: v.name.value.trim(), phone: v.phone.value.trim(), address: v.address.value.trim(), cc: v.cc.value })) { if (first) location.hash = 'bill'; else render(); toast(t('done')); } },
};

// ---------- events ----------
addEventListener('click', e => { const b = e.target.closest?.('[data-a]'); if (b && !b.disabled && ACT[b.dataset.a]) ACT[b.dataset.a](b); });
addEventListener('submit', async e => {
  e.preventDefault(); const f = e.target; if (busy || !FORM[f.dataset.f]) return; busy = true; const p = $('.err', f); if (p) p.textContent = '';
  try { await FORM[f.dataset.f](f); } catch (x) { if (!(x instanceof Bad)) { busy = false; throw x; } p.textContent = x.message; } busy = false;
});
addEventListener('input', e => {
  const i = e.target, v = i.value;
  if (i.id === 'find') { ui.q = v; $('#tiles').innerHTML = tiles(); } else if (i.id === 'cfind') { ui.cq = v; $('#custs').innerHTML = ui.ktab === 'pays' ? payRows() : custRows(v, 'cust'); } else if (i.id === 'pfind') $('#pcusts').innerHTML = custRows(v, i.dataset.to || 'picked'); else if (i.form?.dataset.f === 'entry' && i.name === 'amt') drawAfter(i.form); else if (i.id === 'sfind') { ui.sq = v; $('#goods').innerHTML = goods(); }
  else if (i.closest('#cart')) { cart[i.name] = v; mem.set('cart', cart); $('#carterr').textContent = ''; sums(); }
  else if (i.form?.dataset.f === 'qty') { const f = i.form, x = f.elements, pr = num(x.price.value); if (i.name === 'rs') f.dataset.rs = 1; if (i.name === 'qty') delete f.dataset.rs; if (f.dataset.rs) x.qty.value = num(x.rs.value) > 0 && pr > 0 ? qtyFmt(Core.qtyForRupees(num(x.rs.value), pr)) : ''; else x.rs.value = num(x.qty.value) > 0 && pr > 0 ? Core.r2(num(x.qty.value) * pr) : ''; }
});
addEventListener('change', async e => {
  if (e.target.id !== 'restore' || !e.target.files[0]) return; const file = e.target.files[0]; e.target.value = '';
  let list; try { list = Core.readBackup(await file.text()); } catch { return ask(t('badBackup'), t('close'), t('back')); }
  if (await ask(t('restoreAsk', { b: list.filter(r => r.k === 's').length, c: list.filter(r => r.k === 'c').length }), t('replace')) && await replaceAll(list)) { render(); toast(t('restored')); }
});
addEventListener('keydown', e => { // a barcode scanner types the code and presses Enter
  if (e.target.id === 'find' && e.key === 'Enter') { const q = ui.q.trim(), l = found(), p = products().find(x => x.code && x.code === q) || (q && l.length === 1 ? l[0] : null); if (p) { ui.q = ''; e.target.value = ''; e.preventDefault(); tapItem(p); drawCart(); } }
  else if (ui.view === 'bill' && e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey && !document.querySelector('dialog[open]') && !/INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) $('#find')?.focus();
});
$('#dlg').addEventListener('click', e => { if (e.target === $('#dlg') && !$('#dlg').dataset.dirty) hide(); });
const route = () => { const v = location.hash.slice(1); ui.view = VIEW[v] ? v : 'bill'; cartOpen = false; render(); scrollTo(0, 0); };
addEventListener('hashchange', route);
DB.onOther = async () => { try { recs = new Map((await DB.all()).map(r => [r.id, r])); refresh(); if (!$('#dlg').open && !$('#cart')?.contains(document.activeElement)) render(); } catch { } };

async function start() { // called at the end of entry.js
  lang = LANGS.some(l => l[0] === mem.get('lang')) ? mem.get('lang') : 'en';
  saving = await DB.open(); let list = [];
  try { list = await DB.all(); } catch { saving = false; DB.h = null; }
  if (!list.length) { list = [{ id: 'shop', k: 'shop', sample: true, name: 'Sample Karyana Store', phone: '0300 5550100', address: 'Main Bazaar', cc: '92' }, ...sampleRecords(Date.now())]; try { await DB.write(list); } catch { saving = false; } }
  recs = new Map(list.map(r => [r.id, r])); refresh(); route();
  if (framed) { try { downloads = await window.claude?.use?.('downloads'); } catch { } } else if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
}
