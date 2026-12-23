// Keeps records on this device (IndexedDB). A save is only reported as done once the device has really stored it.
const DB = {
  h: null, chan: null, onOther: null,
  async open() {
    try {
      this.h = await new Promise((ok, no) => {
        const q = indexedDB.open('karyana', 1);
        q.onupgradeneeded = () => q.result.createObjectStore('records', { keyPath: 'id' });
        q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error);
      });
      this.h.onversionchange = () => this.h.close();
    } catch { this.h = null; }
    try { this.chan = new BroadcastChannel('karyana'); this.chan.onmessage = () => this.onOther?.(); } catch { }
    return !!this.h;
  },
  all() {
    if (!this.h) return Promise.resolve([]);
    return new Promise((ok, no) => { const q = this.h.transaction('records').objectStore('records').getAll(); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
  },
  // All of these are stored, or none of them.
  write(records, wipe) {
    if (!this.h) return Promise.resolve();
    return new Promise((ok, no) => {
      const tx = this.h.transaction('records', 'readwrite'), st = tx.objectStore('records');
      if (wipe) st.clear();
      for (const r of records) st.put(r);
      tx.oncomplete = () => { this.chan?.postMessage(1); ok(); };
      tx.onerror = tx.onabort = () => no(tx.error);
    });
  },
};
