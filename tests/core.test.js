const test = require('node:test'), eq = require('node:assert/strict').deepEqual, { throws } = require('node:assert/strict');
const C = require('../docs/core.js');
const sale = o => ({ k: 's', id: Math.random() + '', no: 1, at: 100, items: [], total: 0, paid: 0, method: 'cash', ...o });
const line = o => ({ pid: 'a', name: 'A', unit: 'kg', qty: 1, price: 100, cost: 80, ...o });

test('reads typed numbers, including Urdu digits', () => {
  eq(C.num('1,250'), 1250); eq(C.num('Rs 50'), 50); eq(C.num('۲۵۰'), 250); eq(C.num('.25'), .25); eq(C.num('0'), 0);
  for (const x of ['', 'abc', '1.2.3', '5kg']) eq(Number.isNaN(C.num(x)), true, x);
});
test('bill: loose quantity, by rupees, discount and rounding', () => {
  eq(C.billTotals([line({ qty: .25, price: 150 })], ''), { sub: 37.5, disc: 0, total: 38 });
  const q = C.qtyForRupees(50, 165);
  eq(C.billTotals([line({ qty: q, price: 165, amt: 50 })], '').total, 50);
  eq(C.billTotals([line({})], '30').total, 70);
  eq(C.billTotals([line({})], '500').total, 0);
  eq(C.billTotals([line({})], '-5').total, 100);
  eq(C.billTotals([line({ qty: 3, price: .1 })], '').sub, .3);
});
test('stock and udhaar follow bills, payments and cancellations', () => {
  const s = sale({ cust: 'c1', items: [line({ qty: 2 })], total: 200, paid: 50 });
  const g = C.group([s, { k: 'm', id: 'm', pid: 'a', qty: 10, at: 1 }, { k: 'e', id: 'e', cust: 'c1', dir: 'got', amt: 100, at: 200 }]);
  let d = C.derive(g); eq([d.stock.get('a'), d.owed.get('c1')], [8, 50]);
  s.void = 1; d = C.derive(g); eq([d.stock.get('a'), d.owed.get('c1')], [10, -100]);
  eq(d.nextNo, 2); // cancelled bill numbers are not reused
});
test('customer history ends on the same balance as the list', () => {
  const g = C.group([sale({ cust: 'c', total: 300, paid: 100, at: 5 }), sale({ cust: 'c', total: 90, paid: 90, at: 6 }), { k: 'e', id: 'x', cust: 'c', dir: 'gave', amt: 40, at: 1 }, { k: 'e', id: 'y', cust: 'c', dir: 'got', amt: 100, at: 9 }]);
  eq(C.ledger(g, 'c').map(r => r.bal), [40, 240, 140]); eq(C.derive(g).owed.get('c'), 140);
});
test('report: profit, expenses, damage, money received', () => {
  const g = C.group([
    sale({ items: [line({ qty: 2 })], total: 190, paid: 190 }),                       // 40 profit - 10 discount
    sale({ items: [line({ qty: 1 })], total: 100, paid: 20, cust: 'c' }),              // 20 profit, 80 udhaar
    sale({ items: [line({ pid: null, cost: 0, price: 60 })], total: 60, paid: 60, method: 'online' }), // cost unknown
    sale({ items: [line({})], total: 100, paid: 100, void: 1 }), sale({ items: [line({})], total: 100, paid: 100, at: 999 }),
    { k: 'e', id: '1', cust: 'c', dir: 'got', amt: 30, at: 100 }, { k: 'x', id: '2', amt: 15, at: 100 },
    { k: 'm', id: '3', pid: 'a', type: 'dmg', qty: -.5, cost: 80, at: 100 }, { k: 'm', id: '4', pid: 'a', type: 'in', qty: 5, cost: 80, at: 100 }]);
  const r = C.report(g, 100, 200);
  eq([r.sales, r.bills, r.gross, r.noCost, r.expenses, r.damage, r.net], [350, 3, 50, 60, 15, 40, -5]);
  eq([r.cash, r.online, r.udhaar, r.collected, r.bought], [240, 60, 80, 30, 400]);
  eq(r.sales + r.collected, r.cash + r.online + r.udhaar);
});
test('WhatsApp numbers', () => {
  for (const p of ['0300 5550101', '+92 300 5550101', '00923005550101', '3005550101', '923005550101']) eq(C.waPhone(p, '92'), '923005550101', p);
  eq(C.waPhone('', '92'), ''); eq(C.waPhone('9215550101', '92'), '929215550101');
});
test('backup: good file accepted, broken files refused', () => {
  const p = { id: 'p1', k: 'p', name: 'A', price: 1, cost: 1 }, f = r => JSON.stringify({ app: 'karyana', v: 1, records: r });
  eq(C.readBackup(f([p])), [p]);
  for (const t of ['nope', '{}', 'null', f([p, p]), f([{ ...p, price: '<b>' }]), f([{ id: 'z', k: 'evil' }]), f([null])]) throws(() => C.readBackup(t));
});
test('khata: took - paid = still owes, for every customer', () => {
  const day = 864e5, now = 100 * day, e = (id, dir, amt, at) => ({ k: 'e', id, cust: 'c', dir, amt, at });
  const g = C.group([sale({ cust: 'c', total: 1000, paid: 200, at: 10 * day }), e('1', 'got', 300, 20 * day), e('2', 'gave', 150.5, 30 * day), { ...e('3', 'got', 999, 40 * day), void: 1 }]);
  const l = C.ledgers(g).get('c'); eq([l.took, l.paid, l.bal, l.paidAt / day, l.since / day], [950.5, 300, 650.5, 20, 10]); eq(l.bal, C.derive(g).owed.get('c')); eq(l.took - l.paid, l.bal);
  eq([C.isLate(l, '', now), C.isLate(l, '', 45 * day), C.isLate({ ...l, bal: 0 }, '', now), C.isLate(l, '1970-01-02', 45 * day)], [true, false, false, true]); eq(C.isLate(l, '1970-04-20', now), false);
});
test('money at the counter pays the bill, then old udhaar', () => {
  eq(C.splitPaid(500, 300, 1000), { bill: 300, extra: 200, left: 800, tooMuch: false }); eq(C.splitPaid(100, 300, 1000), { bill: 100, extra: 0, left: 1200, tooMuch: false });
  eq(C.splitPaid(1300, 300, 1000).left, 0); eq(C.splitPaid(1301, 300, 1000).tooMuch, true); eq(C.splitPaid(301, 300, -50).tooMuch, true);
});
