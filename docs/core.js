// Shop calculations. No screen code in here, so it can be tested on its own (tests/core.test.js).
// Everything the shop does is a record. Stock and udhaar are never stored: they are always added up from the records.
//   p product  c customer  s sale (bill)  e khata entry  x expense  m stock movement  shop settings
(function (root) {
  const KINDS = ['p', 'c', 's', 'e', 'x', 'm', 'shop'];
  const r2 = n => Math.round((n + Number.EPSILON) * 100) / 100;
  const r3 = n => Math.round((n + Number.EPSILON) * 1000) / 1000;

  // Reads what a person typed: "1,250", "Rs 50", "۲۵۰", "٫۵". Returns NaN when it is not a number.
  function num(v) {
    if (typeof v === 'number') return v;
    let s = String(v ?? '').trim();
    if (!s) return NaN;
    s = s.replace(/[۰-۹]/g, d => d.charCodeAt(0) - 0x06F0).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 0x0660)
      .replace(/٫/g, '.').replace(/[,٬\s]/g, '').replace(/^rs\.?/i, '');
    return /^-?(\d+\.?\d*|\.\d+)$/.test(s) ? Number(s) : NaN;
  }

  const fmt = n => {
    const v = r2(Number(n) || 0);
    return v.toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(v) ? 0 : 2, maximumFractionDigits: 2 });
  };
  const qtyFmt = n => String(r3(Number(n) || 0));
  const isLoose = u => u === 'kg' || u === 'litre';

  // A line sold "by rupees" (Rs 50 of sugar) keeps the exact rupees; otherwise quantity x price.
  const lineAmt = l => l.amt != null ? r2(l.amt) : r2(l.qty * l.price);
  const qtyForRupees = (rs, price) => price > 0 ? r3(rs / price) : 0;

  // The bill is rounded to a whole rupee, because nobody has paisa in the drawer.
  function billTotals(items, disc) {
    const sub = r2(items.reduce((t, l) => t + lineAmt(l), 0));
    const d = Math.min(Math.max(num(disc) || 0, 0), sub);
    return { sub, disc: r2(d), total: Math.round(sub - d) };
  }

  function group(records) {
    const g = { p: [], c: [], s: [], e: [], x: [], m: [], shop: null };
    for (const r of records) {
      if (r.k === 'shop') g.shop = r; else if (g[r.k]) g[r.k].push(r);
    }
    return g;
  }

  function derive(g) {
    const stock = new Map(), owed = new Map(), last = new Map(), counted = new Set(); // counted: items whose stock the shop keeps
    const add = (m, k, v) => m.set(k, (m.get(k) || 0) + v);
    let no = 0;
    for (const m of g.m) if (!m.void) { add(stock, m.pid, m.qty); counted.add(m.pid); }
    for (const s of g.s) {
      no = Math.max(no, s.no || 0);
      if (s.void) continue;
      for (const l of s.items) if (l.pid) add(stock, l.pid, -l.qty);
      if (s.cust) { add(owed, s.cust, s.total - s.paid); last.set(s.cust, Math.max(last.get(s.cust) || 0, s.at)); }
    }
    for (const e of g.e) {
      if (e.void) continue;
      add(owed, e.cust, e.dir === 'gave' ? e.amt : -e.amt);
      last.set(e.cust, Math.max(last.get(e.cust) || 0, e.at));
    }
    for (const [k, v] of stock) stock.set(k, r3(v));
    for (const [k, v] of owed) owed.set(k, r2(v));
    return { stock, owed, last, counted, nextNo: no + 1 };
  }

  // Every customer's history, oldest first, with the balance after each line, and what it adds up to:
  // took (all udhaar) - paid (all money received) = bal. since: when they last went from clear to owing. paidAt: last payment.
  function ledgers(g) {
    const out = new Map(), of = id => { let l = out.get(id); if (!l) out.set(id, l = { rows: [], took: 0, paid: 0, bal: 0, since: 0, paidAt: 0 }); return l; };
    for (const s of g.s) if (s.cust && !s.void) { if (s.total !== s.paid) of(s.cust).rows.push({ id: s.id, type: 'bill', at: s.at, amt: r2(s.total - s.paid), no: s.no }); if (s.paid > 0) { const l = of(s.cust); l.paidAt = Math.max(l.paidAt, s.at); } }
    for (const e of g.e) if (!e.void) of(e.cust).rows.push({ id: e.id, type: e.dir, at: e.at, amt: e.amt, note: e.note, method: e.method });
    for (const l of out.values()) {
      l.rows.sort((a, b) => a.at - b.at);
      for (const r of l.rows) {
        const was = l.bal, got = r.type === 'got'; if (got) { l.paid = r2(l.paid + r.amt); l.paidAt = Math.max(l.paidAt, r.at); } else l.took = r2(l.took + r.amt);
        r.bal = l.bal = r2(was + (got ? -r.amt : r.amt)); if (was <= 0 && l.bal > 0) l.since = r.at;
      }
    }
    return out;
  }
  const ledger = (g, cust) => ledgers(g).get(cust)?.rows || [];
  // Late: the promised date has gone by. With no promise: no payment for 30 days while owing.
  const isLate = (l, due, now) => !!l && l.bal > 0 && (due ? dayStart(now) > dayStart(new Date(due + 'T12:00').getTime()) : now - Math.max(l.paidAt, l.since) > 30 * 864e5);
  // Money given at the counter pays today's bill first; what is over comes off the old udhaar.
  function splitPaid(given, total, old) { const bill = Math.min(given, total), extra = r2(given - bill); return { bill, extra, left: r2(old + total - given), tooMuch: extra > Math.max(0, old) }; }

  // from <= at < to. Profit counts what an item cost when it was sold, not when the stock was bought.
  function report(g, from, to) {
    const inR = r => !r.void && r.at >= from && r.at < to;
    const o = { sales: 0, bills: 0, gross: 0, noCost: 0, expenses: 0, damage: 0, cash: 0, online: 0, udhaar: 0, collected: 0, bought: 0, top: [] };
    const top = new Map();
    for (const s of g.s) {
      if (!inR(s)) continue;
      o.bills++; o.sales += s.total; o.udhaar += s.total - s.paid;
      o[s.method === 'online' ? 'online' : 'cash'] += s.paid;
      let lines = 0, costed = 0;
      for (const l of s.items) {
        const a = lineAmt(l); lines += a;
        if (l.cost > 0) { o.gross += a - l.cost * l.qty; costed += a; } else o.noCost += a;
        const key = l.pid || 'misc', t = top.get(key) || { pid: l.pid, name: l.name, unit: l.unit, qty: 0, amt: 0 };
        t.qty = r3(t.qty + l.qty); t.amt = r2(t.amt + a); top.set(key, t);
      }
      if (costed > 0) o.gross += s.total - lines; // discount and rounding come out of profit
    }
    for (const e of g.e) if (inR(e) && e.dir === 'got') { o.collected += e.amt; o[e.method === 'online' ? 'online' : 'cash'] += e.amt; }
    for (const x of g.x) if (inR(x)) o.expenses += x.amt;
    for (const m of g.m) if (inR(m)) {
      if (m.type === 'dmg') o.damage += -m.qty * (m.cost || 0);
      if (m.type === 'in') o.bought += m.qty * (m.cost || 0);
    }
    for (const k in o) if (typeof o[k] === 'number') o[k] = r2(o[k]);
    o.net = r2(o.gross - o.expenses - o.damage);
    o.top = [...top.values()].sort((a, b) => b.amt - a.amt);
    return o;
  }

  const dayStart = (t, add = 0) => { const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() + add); return d.getTime(); };

  // 0300 1234567 -> 923001234567, the form WhatsApp links need.
  function waPhone(phone, cc) {
    let s = String(phone || '').trim(), d = s.replace(/\D/g, '');
    if (!d) return '';
    if (s.startsWith('+')) return d;
    if (d.startsWith('00')) return d.slice(2);
    if (d.startsWith('0')) return cc + d.slice(1);
    return d.length > 10 && d.startsWith(cc) ? d : cc + d;
  }

  // Checks a backup file before it replaces anything. Throws when the file cannot be trusted.
  function readBackup(text) {
    const bad = () => { throw new Error('bad-backup'); };
    let b; try { b = JSON.parse(text); } catch { bad(); }
    if (!b || b.app !== 'karyana' || !Array.isArray(b.records)) bad();
    const n = v => typeof v === 'number' && Number.isFinite(v), ids = new Set();
    for (const r of b.records) {
      if (!r || typeof r.id !== 'string' || !r.id || ids.has(r.id) || !KINDS.includes(r.k)) bad();
      ids.add(r.id);
      if (r.k === 'p' && !(typeof r.name === 'string' && n(r.price) && n(r.cost) && (!r.img || /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(r.img)))) bad();
      if (r.k === 'c' && !(typeof r.name === 'string' && (!r.due || /^\d{4}-\d\d-\d\d$/.test(r.due)))) bad();
      if ((r.k === 's' || r.k === 'e') && r.no !== undefined && !n(r.no)) bad();
      if (r.k === 's' && !(n(r.at) && n(r.total) && n(r.paid) && Array.isArray(r.items) && r.items.every(l => l && n(l.qty) && n(l.price)))) bad();
      if ((r.k === 'e' || r.k === 'x') && !(n(r.at) && n(r.amt))) bad();
      if (r.k === 'm' && !(n(r.at) && n(r.qty))) bad();
    }
    return b.records;
  }

  const api = { KINDS, r2, r3, num, fmt, qtyFmt, isLoose, lineAmt, qtyForRupees, billTotals, group, derive, ledger, ledgers, isLate, splitPaid, report, dayStart, waPhone, readBackup };
  if (typeof module !== 'undefined') module.exports = api; else root.Core = api;
})(this);
