# Dukanza

Billing, udhaar khata, stock and profit for a small karyana store. Works on phone and computer, without internet once it has been opened, in English, Roman Urdu and Urdu.

## Where things are
- `docs/` is the whole app (GitHub Pages serves a folder with this name). It needs no build step: put this folder on any https web host.
- `docs/core.js` holds the calculations, `words.js` understands spoken and typed orders, `catalog.js` is the ready item list and draws the pictures, `brands.js` the brands sold in Pakistan (plain drawn packets, not company logos), `entry.js` the fast entry screens, `i18n.js` every word on screen, `sample.js` the example shop, `db.js` saving, `app.js` the screens, `sw.js` offline use.
- When any file in `docs/` changes, also change `VERSION` in `docs/sw.js`, or phones keep the old one.

## Checks
- `node --test tests/*.test.js` checks the calculations and the order understanding.
- `node tests/shop.e2e.js` uses the app like a shopkeeper (needs Playwright); `tests/entry.e2e.js` does the same for voice, camera, contacts and lists, with stand-ins for the devices.

## How data works
- Each device keeps its own records in the browser (IndexedDB). Phone and computer do not share data yet; the backup file moves it from one to the other.
- Stock and udhaar balances are never stored. They are added up from bills, payments and stock entries, so they cannot disagree.
- Cancelled records are marked, not deleted. Every record has its own id and time, ready for syncing later.

## Privacy
- Voice uses the browser's own speech service, so Chrome sends the sound to Google while the microphone is on. Nothing else leaves the device.

## Next steps
1. Put it online and use it in the shop for 1 to 2 weeks.
2. Login and sync between phone and computer.
3. Accounts for other shops, subscriptions, helper logins, supplier khata.
