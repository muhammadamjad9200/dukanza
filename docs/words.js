// Understands what shopkeepers say or type, in English, Roman Urdu and Urdu. Works offline. Tests: tests/words.test.js
(function (root) {
  const C = typeof module !== 'undefined' ? require('./core.js') : root.Core;
  const map = (o) => { const m = new Map(); for (const k in o) for (const w of o[k].split(' ')) m.set(w, k); return m; };
  const NUMS = map({ 0.5: 'half aadha adha aadhi adhi آدھا آدھی', 0.75: 'pauna پونا', 1.5: 'dedh derh dairh deirh ڈیڑھ', 2.5: 'dhai dhaai adhai ڈھائی', 1: 'one ek aik ایک', 2: 'two do دو', 3: 'three teen tin تین', 4: 'four char chaar چار', 5: 'five panch paanch پانچ', 6: 'six chhe chay چھ چھے', 7: 'seven saat sat سات', 8: 'eight aath ath آٹھ', 9: 'nine nau نو', 10: 'ten das دس', 11: 'eleven gyarah گیارہ', 12: 'twelve barah bara بارہ', 15: 'fifteen pandrah pandra پندرہ', 20: 'twenty bees bis بیس', 25: 'pachees pachis پچیس', 30: 'thirty tees تیس', 40: 'forty chalees chalis چالیس', 50: 'fifty pachas pachaas پچاس', 60: 'sixty saath ساٹھ', 70: 'seventy sattar ستر', 80: 'eighty assi اسی', 90: 'ninety nabbe نوے' });
  const PRE = map({ 0.25: 'sawa سوا', 0.5: 'sarhe saarhe sadhe saadhe ساڑھے', '-0.25': 'paune ponay pone پونے' });
  const TIMES = map({ 100: 'hundred sau سو', 1000: 'thousand hazar hazaar ہزار' });
  const UNITS = map({ kg: 'kg kgs kilo kilos kilogram kilograms کلو کلوگرام کے-جی', g: 'g gm gms gram grams گرام', pao: 'pao pau paao pav pow پاؤ پاو', l: 'l ltr litre litres liter liters leter لیٹر', ml: 'ml', dz: 'dozen dozens darjan darzan درجن', pc: 'pc pcs piece pieces adad packet packets pack paket عدد پیکٹ پیک' });
  const RS = new Set('rs rupee rupees rupay rupaye rupaiye rupya rupye روپے روپیہ روپئے'.split(' '));
  const KI = new Set('ki ka ke kay kee کی کا کے'.split(' '));
  const SKIP = new Set('de dena dey dein dedo de-do chahiye chahye please bhai of the a wala wali walay bhi mujhe give me دے دینا دیں چاہیے چاہئے بھائی والا والی مجھے بھی'.split(' '));
  const SEP = /\s*(?:[,،;۔\n+]|\b(?:aur|and|or)\b|(?<=\s|^)اور(?=\s|$))\s*/gi;

  const plain = s => String(s ?? '').toLowerCase().replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x06F0).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x0660).replace(/٫/g, '.')
    .replace(/ي|ى/g, 'ی').replace(/ك/g, 'ک').replace(/ه/g, 'ہ').replace(/[\u064B-\u0652\u0670\u200c-\u200f]/g, '');
  // Roman Urdu has no fixed spelling: cheeni / chini / cheenee all become the same key.
  const key = w => /^[a-z]/.test(w) ? w.replace(/ee|ea|ie/g, 'i').replace(/oo|ou/g, 'u').replace(/ay$|ey$|ai$/g, 'e').replace(/(.)\1+/g, '$1').replace(/w/g, 'v').replace(/q/g, 'k').replace(/(..)h$/, '$1') || w : w.replace(/ؤ/g, 'و').replace(/آ/g, 'ا');
  const words = s => plain(s).replace(/(\d)([a-z\u0600-\u06ff])/g, '$1 $2').split(/[^a-z0-9.\u0600-\u06ff]+/).filter(Boolean);
  function near(a, b) { // one letter wrong, missing or extra (two in long words)
    const lim = Math.min(a.length, b.length) >= 7 ? 2 : 1; if (Math.abs(a.length - b.length) > lim) return false;
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; }
    return p[b.length] <= lim;
  }
  const same = (a, b) => a === b ? 1 : Math.min(a.length, b.length) >= 3 && (b.startsWith(a) || a.startsWith(b)) ? .85 : Math.min(a.length, b.length) >= 4 && near(a, b) ? .7 : 0;
  function score(q, main, extra) { // how well the asked words fit an item
    let t = 0, hit = 0; const used = new Set();
    for (const w of q) { let best = 0, at = -1; main.forEach((m, i) => { const s = same(w, m); if (s > best) { best = s; at = i; } }); for (const m of extra) { const s = same(w, m) * .97; if (s > best) { best = s; at = -1; } } t += best; if (at >= 0 && !used.has(at)) { used.add(at); hit++; } }
    return q.length ? t / q.length + .08 * hit / Math.max(1, main.length) : 0;
  }
  const kept = new Map(), keys = s => { s = s || ''; let k = kept.get(s); if (!k) { if (kept.size > 5000) kept.clear(); kept.set(s, k = words(s).map(key)); } return k; };
  const PLAIN = new Set('loose khula khuli khule big small bara bari chota choti new half full large family special'.split(' ').map(key)); // say nothing about what the item is
  const memo = new Map();
  function guess(name, catalog) { // the ready-list entry that a typed name most likely means
    const k = plain(name).trim(); if (!k) return null; if (memo.has(k)) return memo.get(k);
    const q = keys(k).filter(w => !/^[\d.]+$/.test(w) && !UNITS.has(w)); let best = catalog.find(c => plain(c.name) === k || plain(c.ur) === k) || null, top = .6;
    if (q.length && !best) for (const c of catalog) { c.k ||= [keys(c.name), keys(c.ur), keys(c.alt)]; const s = Math.max(score(q, c.k[0], c.k[2]), score(q, c.k[1], [])); if (s > top) { top = s; best = c; } }
    const own = q.filter(w => !PLAIN.has(w)); if (!best && q.length > 1 && own.length) best = guess(own.at(-1), catalog) || guess(own[0], catalog); // "Lux soap", "Tapal chai": the brand is unknown, the other word is enough
    if (memo.size > 3000) memo.clear(); memo.set(k, best); return best;
  }
  function find(q, items, catalog) { // q: words. items: in order of preference
    let best = null, top = .55;
    for (const p of items) { const g = guess(p.name, catalog), s = Math.max(score(q, keys(p.name), g ? keys(g.alt).concat(keys(g.name)) : []), score(q, keys(p.ur || g?.ur || ''), [])); if (s > top + 1e-9) { top = s; best = p; } }
    return best;
  }
  function value(ns) { // [2,'x100',50] -> 250, ['+0.5',3] -> 3.5
    let v = null, pre = 0; for (const n of ns) if (typeof n === 'string' && n[0] === '+') pre = Number(n.slice(1)); else if (typeof n === 'string') v = (v || 1) * Number(n.slice(1)); else v = v !== null && v >= 20 && n < v ? v + n : n;
    return v === null ? (pre ? 1 + pre : null) : v + pre;
  }
  function order(text, items, catalog) {
    const out = [];
    for (const part of plain(text).replace(/(\d),(?=\d{3}\b)/g, '$1').replace(SEP, ' ; ').split(';')) {
      const raw = part.replace(/(\d)([a-z\u0600-\u06ff])/g, '$1 $2').replace(/([a-z\u0600-\u06ff])\.(?=\s|$)/g, '$1').split(/[^a-z0-9.\u0600-\u06ff]+/).filter(x => x && x !== '.'), segs = []; let s = null, first = null, prev = '';
      const open = () => { s = { n: [], u: null, rs: false, w: [] }; segs.push(s); };
      for (const w of raw) {
        const giving = (w === 'do' || w === 'دو') && (prev === 'de' || prev === 'دے'); prev = w; if (giving || SKIP.has(w)) continue;
        const n = /^(\d+\.?\d*|\.\d+)$/.test(w) ? Number(w) : NUMS.has(w) ? Number(NUMS.get(w)) : PRE.has(w) ? '+' + PRE.get(w) : TIMES.has(w) ? 'x' + TIMES.get(w) : null, u = UNITS.get(w), amount = n !== null || u;
        if (!s) open();
        if (first === null) first = amount ? 'n' : 'w';
        if (n !== null) { if (first === 'n' && s.w.length) open(); s.n.push(n); }
        else if (RS.has(w)) { if (s.n.length) s.rs = true; }
        else if (KI.has(w)) { if (s.n.length && !s.u && !s.w.length) s.rs = true; else if (s.n.length && !s.u && first === 'w') s.rs = true; }
        else if (u) { if (first === 'n' && s.w.length && u !== 'pc') open(); s.u ||= u; }
        else { if (first === 'w' && s.n.length) open(); s.w.push(key(w)); }
      }
      for (const g of segs) {
        if (!g.w.length) continue; const n = value(g.n), p = find(g.w, items, catalog);
        if (!p) { out.push({ said: g.w.join(' '), p: null }); continue; }
        const loose = C.isLoose(p.unit), l = { said: g.w.join(' '), p };
        if (g.rs) { l.amt = n; l.qty = C.qtyForRupees(n, p.price); }
        else if (loose) l.qty = C.r3((n ?? 1) * ({ g: .001, ml: .001, pao: .25 }[g.u] || 1));
        else if (['g', 'ml', 'pao'].includes(g.u)) l.qty = 1; // "tea 190 gram" names the size, not 190 packs
        else if (p.unit === 'dozen') l.qty = C.r3(g.u === 'dz' || n === null ? n ?? 1 : n / 12);
        else l.qty = (n ?? 1) * (g.u === 'dz' ? 12 : 1);
        if (l.qty > 0 || l.amt > 0) out.push(l);
      }
    }
    return out;
  }
  const lines = t => String(t || '').split(/\n+/).map(s => s.trim()).filter(Boolean).slice(0, 500);
  // "Sugar 150" / "Sugar 138 150" / "Sugar 138 150 20" -> name, buying, selling, quantity
  function itemLines(t) { return lines(t).map(s => { const a = s.split(/[\s|\t]+|,(?!\d{3}\b)|\s-\s/).filter(Boolean), n = []; while (a.length > 1 && n.length < 3) { const v = C.num(a.at(-1)); if (!(v >= 0) || /^rs$/i.test(a.at(-1))) break; n.unshift(v); a.pop(); if (/^rs\.?$/i.test(a.at(-1))) a.pop(); } return { name: a.join(' ').replace(/[-:=]+$/, '').trim(), cost: n.length > 1 ? n[0] : 0, price: n.length > 1 ? n[1] : n[0] || 0, qty: n[2] || 0 }; }).filter(x => x.name && !(C.num(x.name) >= 0)); }
  // "Ali 0300 1234567 500" in any order -> name, phone, old balance
  function nameLines(t) { return lines(t).map(s => { let phone = ''; s = s.replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x06F0); s = s.replace(/(?:\+92|0092|0)\s?3\d{2}[ -]?\d{7}\b|\+\d[\d-]{8,14}\b|\b0\d{9,10}\b|\b[6-9]\d{9}\b/, m => { phone = m.trim(); return ' '; }); const m = s.match(/(?:rs\.?\s*)?(\d[\d,]*(?:\.\d+)?)\s*(?:\/-)?\s*$/i), open = m ? C.num(m[1]) : 0; if (m) s = s.slice(0, m.index); return { name: s.replace(/[\s,;:=|-]+$/, '').replace(/\s+/g, ' ').trim(), phone, open: open || 0 }; }).filter(x => x.name); }
  const api = { order, guess, find, itemLines, nameLines, plain, words, key };
  if (typeof module !== 'undefined') module.exports = api; else root.Words = api;
})(this);
