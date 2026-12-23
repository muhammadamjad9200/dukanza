// The made-up shop people see first. Prices are only examples.
const SAMPLE_ITEMS = [
  // name, Urdu name, unit, sell, buy, left now, warn below, group, how often it sells
  ['Sugar', 'چینی', 'kg', 150, 138, 42, 20, 'grain', 9], ['Atta (loose)', 'آٹا', 'kg', 130, 118, 64, 25, 'grain', 8], ['Basmati rice', 'باسمتی چاول', 'kg', 340, 300, 38, 15, 'grain', 5], ['Daal chana', 'دال چنا', 'kg', 290, 262, 7.5, 10, 'grain', 5], ['Dalda Cooking Oil 1L', 'ڈالڈا کوکنگ آئل 1 لیٹر', 'pcs', 590, 555, 18, 10, 'oil', 6], ['Sufi Cooking Oil 1L', 'صوفی کوکنگ آئل 1 لیٹر', 'pcs', 580, 545, 14, 8, 'oil', 4], ['Habib Banaspati Ghee 1kg', 'حبیب بناسپتی گھی 1 کلو', 'pcs', 610, 575, 4, 6, 'oil', 4], ['Tapal Danedar', 'ٹپال دانے دار', 'pcs', 420, 385, 15, 6, 'tea', 5], ["Olper's Milk 1L", 'اولپرز دودھ 1 لیٹر', 'pcs', 360, 340, 22, 12, 'dairy', 8], ['Eggs', 'انڈے', 'dozen', 330, 300, 14, 8, 'dairy', 7], ['Dawn Bread', 'ڈان ڈبل روٹی', 'pcs', 160, 145, 3, 5, 'dairy', 7], ['Red chilli', 'لال مرچ', 'kg', 900, 780, 5.2, 2, 'spice', 3], ['Shan Biryani Masala', 'شان بریانی مصالحہ', 'pcs', 150, 132, 21, 8, 'spice', 3], ['National Salt', 'نیشنل نمک', 'pcs', 60, 48, 26, 10, 'spice', 3], ['Sooper', 'سوپر بسکٹ', 'pcs', 50, 44, 48, 24, 'snack', 10], ["Lay's Masala", 'لیز مصالحہ', 'pcs', 50, 43, 36, 20, 'snack', 9], ['Slanty', 'سلانٹی', 'pcs', 30, 25, 40, 20, 'snack', 6], ['Pepsi 1.5L', 'پیپسی 1.5 لیٹر', 'pcs', 220, 200, 16, 8, 'drink', 6], ['Rooh Afza', 'روح افزا', 'pcs', 480, 440, 7, 3, 'drink', 1], ['Lifebuoy Soap', 'لائف بوائے صابن', 'pcs', 140, 124, 20, 8, 'care', 4], ['Colgate', 'کولگیٹ', 'pcs', 220, 196, 12, 5, 'care', 2], ['Surf Excel', 'سرف ایکسل', 'pcs', 600, 560, 9, 4, 'home', 3], ['Lemon Max Bar', 'لیمن میکس بار', 'pcs', 70, 60, 25, 10, 'home', 4], ['Matches', 'ماچس', 'pcs', 10, 7, 80, 30, 'home', 5],
];
const SAMPLE_CUST = [['Rashid (corner house)', '0300 5550101'], ['Master Saleem', '0300 5550102'], ['Bilal Tailor', '0300 5550103'], ['Aunty Parveen', '0300 5550104'], ['Hotel Al-Madina', '0300 5550105'], ['Imran Rickshaw', '0300 5550106']];

function sampleRecords(now) {
  let s = 7; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const out = [], prods = SAMPLE_ITEMS.map((a, i) => ({ id: 'sp' + i, k: 'p', name: a[0], ur: a[1], unit: a[2], price: a[3], cost: a[4], low: a[6], cat: a[7], code: '' }));
  const custs = SAMPLE_CUST.map((c, i) => ({ id: 'sc' + i, k: 'c', name: c[0], phone: c[1] }));
  const bag = prods.flatMap((p, i) => Array(SAMPLE_ITEMS[i][8]).fill(p)), sold = {}, bal = new Map([['sc5', 1500]]);
  out.push({ id: 'so5', k: 'e', cust: 'sc5', dir: 'gave', amt: 1500, method: 'cash', note: '@opening', at: Core.dayStart(now, -45) });
  let no = 0;
  for (let d = 13; d >= 0; d--) {
    const day = Core.dayStart(now, -d), open = d ? day + 8 * 36e5 : Math.max(day, Math.min(day + 8 * 36e5, now - 36e5)), end = d ? day + 22 * 36e5 : now;
    const n = d ? 9 + Math.floor(rnd() * 7) : 8;
    for (let i = 0; i < n; i++) {
      const at = Math.round(open + (end - open) * (i + rnd() * .8) / n), items = [], seen = new Set();
      for (let j = 0, m = 1 + Math.floor(rnd() * 5); j < m; j++) {
        const p = pick(bag); if (seen.has(p.id)) continue; seen.add(p.id);
        const qty = p.cat === 'spice' && p.unit === 'kg' ? pick([.1, .25]) : p.unit === 'kg' ? pick([.5, 1, 1, 2, 5]) : pick([1, 1, 1, 2, 3]);
        items.push({ pid: p.id, name: p.name, unit: p.unit, qty, price: p.price, cost: p.cost });
        sold[p.id] = (sold[p.id] || 0) + qty;
      }
      const { total } = Core.billTotals(items, 0), r = rnd(), u = r < .16, c = u ? pick(custs.slice(0, 5)) : null;
      const paid = u ? (rnd() < .3 ? Math.floor(total / 200) * 100 : 0) : total; if (u) bal.set(c.id, (bal.get(c.id) || 0) + total - paid);
      out.push({ id: 'ss' + no, k: 's', no: ++no, at, items, disc: 0, total, method: !u && r > .85 ? 'online' : 'cash', cust: c?.id || null, paid });
    }
    if ([10, 7, 5, 3, 2, 1, 0].includes(d)) { // whoever owes most pays part of it
      const [id, b] = [...bal].sort((x, y) => y[1] - x[1])[0] || [], amt = Math.floor((b || 0) * .6 / 100) * 100;
      if (amt) { out.push({ id: 'sg' + d, k: 'e', cust: id, dir: 'got', amt, method: d % 2 ? 'online' : 'cash', note: '', at: d ? end + 6e5 : now - 6e4 }); bal.set(id, b - amt); }
    }
    if (d % 4 === 1) out.push({ id: 'sx' + d, k: 'x', cat: d === 13 ? 'power' : d === 5 ? 'transport' : 'food', amt: d === 13 ? 2400 : d === 5 ? 600 : 250, note: '', at: day + 13 * 36e5 });
  }
  prods.forEach((p, i) => out.push({ id: 'sm' + i, k: 'm', pid: p.id, type: 'open', qty: Core.r3(SAMPLE_ITEMS[i][5] + (sold[p.id] || 0)), cost: p.cost, at: Core.dayStart(now, -14) }));
  return [...prods, ...custs, ...out];
}
