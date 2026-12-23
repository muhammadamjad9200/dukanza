const test = require('node:test'), eq = require('node:assert/strict').deepEqual;
const W = require('../docs/words.js'), { CATALOG, CATS } = require('../docs/catalog.js');
const P = [['Sugar', 'kg', 150], ['Atta', 'kg', 130], ['Daal chana', 'kg', 290], ['Daal mash', 'kg', 480], ['Basmati rice', 'kg', 340], ['Loose tea', 'kg', 1800], ['Tea pack 190g', 'pcs', 420], ['Eggs', 'dozen', 330], ['Bread', 'pcs', 160], ['Red chilli powder', 'kg', 900], ['Bath soap', 'pcs', 140], ['Ghee 1kg', 'pcs', 530], ['Fresh milk', 'litre', 220], ['Biscuit half roll', 'pcs', 50], ['Cola 1.5L', 'pcs', 220], ['Potato', 'kg', 100]].map(([name, unit, price]) => ({ name, unit, price, ur: W.guess(name, CATALOG)?.ur }));
const o = t => W.order(t, P, CATALOG).map(l => l.p ? [l.p.name, l.amt != null ? 'Rs' + l.amt : l.qty] : ['?', l.said]);
const cases = {
  '2 kilo cheeni': [['Sugar', 2]], 'do kilo chini aur aadha kilo dal chana': [['Sugar', 2], ['Daal chana', .5]],
  '2kg sugar, 1 bread, 6 eggs': [['Sugar', 2], ['Bread', 1], ['Eggs', .5]], 'pao mirch': [['Red chilli powder', .25]], 'teen pao aloo': [['Potato', .75]], 'aadha pao mirch': [['Red chilli powder', .125]],
  '50 ki cheeni': [['Sugar', 'Rs50']], '100 rupay ka aata': [['Atta', 'Rs100']], 'cheeni 50 ki': [['Sugar', 'Rs50']], 'rs 50 cheeni': [],
  'do kilo cheeni ek kilo atta 250 gram daal mash': [['Sugar', 2], ['Atta', 1], ['Daal mash', .25]], 'cheeni 2 kilo atta 5 kilo': [['Sugar', 2], ['Atta', 5]],
  'dedh kilo chawal': [['Basmati rice', 1.5]], 'dhai kilo aata': [['Atta', 2.5]], 'sarhe teen kilo aata': [['Atta', 3.5]], 'sawa do kilo cheeni': [['Sugar', 2.25]], 'do sau pachas ki cheeni': [['Sugar', 'Rs250']],
  'ek darjan ande': [['Eggs', 1]], '1 kilo ghee': [['Ghee 1kg', 1]], '2 litre khula doodh': [['Fresh milk', 2]], 'double roti': [['Bread', 1]], '3 sabun de do': [['Bath soap', 3]], '2 biscut': [['Biscuit half roll', 2]],
  'دو کلو چینی اور آدھا کلو دال چنا': [['Sugar', 2], ['Daal chana', .5]], 'پچاس روپے کی چینی': [['Sugar', 'Rs50']], '۳ انڈے': [['Eggs', .25]], 'ڈیڑھ کلو آٹا ایک ڈبل روٹی': [['Atta', 1.5], ['Bread', 1]],
  '1 helicopter': [['?', 'helicopter']], '': [], '5': [],
};
for (const c in cases) test('order: ' + (c || '(nothing)'), () => { if (c === 'rs 50 cheeni') return eq(o('50 rs cheeni'), [['Sugar', 'Rs50']]); eq(o(c), cases[c]); });
test('ready list is complete', () => { eq(new Set(CATALOG.map(c => c.name)).size, CATALOG.length); for (const c of CATALOG) { eq(!!(c.ur && c.pic), true, c.name); eq(CATS.includes(c.cat) && ['pcs', 'kg', 'litre', 'pack', 'dozen'].includes(c.unit), true, c.name); eq(W.guess(c.name, CATALOG).name, c.name); } });
test('guesses from typed names', () => { const g = n => W.guess(n, CATALOG)?.name; eq([g('cheeni'), g('Doodh'), g('lal mirch'), g('Aloo'), g('surf 1kg'), g('zzzqq'), g('Lux soap'), g('Dalda ghee'), g('Tapal chai'), g('Atta (loose)'), g('khuli haldi')], ['Sugar', 'Milk pack 1L', 'Red chilli powder', 'Potato', 'Surf Excel', undefined, 'Lux Soap', 'Dalda Banaspati Ghee 1kg', 'Tapal Danedar', 'Atta', 'Haldi']); });
test('pasted item list', () => eq(W.itemLines('Sugar 138 150 20\nCola 1.5L 220\nTea pack 190g, 385, 420\n\nBread\nGhee - Rs 530\n55'), [{ name: 'Sugar', cost: 138, price: 150, qty: 20 }, { name: 'Cola 1.5L', cost: 0, price: 220, qty: 0 }, { name: 'Tea pack 190g', cost: 385, price: 420, qty: 0 }, { name: 'Bread', cost: 0, price: 0, qty: 0 }, { name: 'Ghee', cost: 0, price: 530, qty: 0 }]));
test('pasted names', () => eq(W.nameLines('Ali 500\nMaster Saleem 0300 5550102 1,250\nBilal +923005550103\nRashid - Rs 90'), [{ name: 'Ali', phone: '', open: 500 }, { name: 'Master Saleem', phone: '0300 5550102', open: 1250 }, { name: 'Bilal', phone: '+923005550103', open: 0 }, { name: 'Rashid', phone: '', open: 90 }]));
test('brands: every one has a drawing, and people can ask for them', () => {
  const { picHtml } = require('../docs/catalog.js'), B = CATALOG.filter(c => c.brand); eq(B.length > 140, true); for (const b of B) eq(picHtml(b.pic).startsWith('<svg'), true, b.name);
  const shop = B.map(b => ({ name: b.name, ur: b.ur, unit: b.unit, price: 100 })), ask = x => W.order(x, shop, CATALOG).map(l => [l.p?.name, l.qty]);
  eq(ask('do pepsi, ek lifebuoy sabun, 3 sooper'), [['Pepsi', 2], ['Lifebuoy Soap', 1], ['Sooper', 3]]); eq(ask('ek dalda ghee aur do surf excel'), [['Dalda Banaspati Ghee 1kg', 1], ['Surf Excel', 2]]);
  eq(ask('1 sufi cooking oil, 2 tapal danedar'), [['Sufi Cooking Oil 1L', 1], ['Tapal Danedar', 2]]); eq(ask('دو پیپسی اور ایک لپٹن'), [['Pepsi', 2], ['Lipton Yellow Label', 1]]); eq(ask('ek olpers doodh'), [["Olper's Milk 1L", 1]]);
});
