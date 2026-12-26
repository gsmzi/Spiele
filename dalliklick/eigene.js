/*
 * Eigene Bilder für Dalli Klick. Sie liegen in der Datenbank dieses Browsers (IndexedDB) und werden nirgends
 * hochgeladen. Nur wenn das Handy einen Fernseher steuert, schickt es das gerade gespielte Bild dorthin:
 * verschlüsselt, verkleinert und in Teilen, weil der Fernseher es sonst nirgends laden könnte.
 */
window.EigeneBilder = (function () {
  'use strict';

  const DATABASE = 'spiele-dalliklick';
  const STORE = 'bilder';
  const LONGEST = 1600;        // längere Seite in Pixeln, größere Fotos werden verkleinert
  const THUMB = 240;
  const TV_LONGEST = 1100;
  const PART_LENGTH = 40000;   // Zeichen je Nachricht, damit Spielstände nicht lange warten müssen

  let pictures = [];           // { id, name, blob, thumb, at }
  const urls = new Map();

  // ==================== DATENBANK ====================
  // Ohne Datenbank, zum Beispiel im privaten Fenster, bleiben die Bilder bis zum Schließen der Seite.
  const database = new Promise(resolve => {
    try {
      const request = indexedDB.open(DATABASE, 1);
      request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' });
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    } catch (e) {
      resolve(null);
    }
  });

  async function access(mode, run) {
    const db = await database;
    if (!db) return null;
    return new Promise(resolve => {
      const request = run(db.transaction(STORE, mode).objectStore(STORE));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    });
  }

  const ready = access('readonly', store => store.getAll()).then(found => {
    pictures = (found || []).sort((a, b) => a.at - b.at);
  }).catch(() => {});

  // ==================== BILDER VORBEREITEN ====================
  async function decode(blob) {
    const image = new Image();
    const url = URL.createObjectURL(blob);
    image.src = url;
    try {
      await image.decode();
      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  function shrink(image, longest) {
    const scale = Math.min(1, longest / Math.max(image.naturalWidth, image.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas;
  }

  // Lösung aus dem Dateinamen; „IMG_2034.jpg“ sagt nichts, dann bleibt sie leer.
  function nameFrom(fileName) {
    const name = fileName.replace(/\.\w+$/, '').replace(/[_\s-]+/g, ' ').replace(/ ?\d{6,}/g, '').trim().slice(0, 60);
    if (!/\p{L}{2}/u.test(name) || /^(img|dsc|dscn|dscf|pxl|mvimg|foto|photo|bild|image|screenshot|whatsapp)\b/i.test(name)) return '';
    return name[0].toUpperCase() + name.slice(1);
  }

  async function add(files) {
    let failed = 0;
    for (const file of files) {
      try {
        const image = await decode(file);
        const canvas = shrink(image, LONGEST);
        const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.88));
        const picture = {
          id: `x${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, name: nameFrom(file.name), blob,
          thumb: shrink(image, THUMB).toDataURL('image/jpeg', 0.8), at: Date.now() + pictures.length / 1000
        };
        pictures = [...pictures, picture];
        await access('readwrite', store => store.put(picture));
      } catch (e) {
        failed++;            // keine Bilddatei oder ein Format, das der Browser nicht kennt
      }
    }
    return failed;
  }

  const find = id => pictures.find(p => p.id === id);

  function rename(id, name) {
    const picture = { ...find(id), name: name.trim() };
    pictures = pictures.map(p => (p.id === id ? picture : p));
    access('readwrite', store => store.put(picture));
  }

  function remove(id) {
    pictures = pictures.filter(p => p.id !== id);
    access('readwrite', store => store.delete(id));
  }

  // Adresse zum Anzeigen; null, solange das Bild hier nicht vorliegt
  function url(id) {
    const picture = find(id);
    if (!urls.has(id) && picture) urls.set(id, URL.createObjectURL(picture.blob));
    return urls.get(id) || null;
  }

  // ==================== ZUM FERNSEHER ====================
  // Handy: das Bild in Teilen verschicken; send(teil) liefert false, wenn die Verbindung weg ist
  async function sendTo(id, send) {
    const picture = find(id);
    if (!picture) return;
    const data = shrink(await decode(picture.blob), TV_LONGEST).toDataURL('image/jpeg', 0.82);
    const parts = Math.ceil(data.length / PART_LENGTH);
    for (let part = 0; part < parts; part++) {
      if (!send({ id, part, parts, data: data.slice(part * PART_LENGTH, (part + 1) * PART_LENGTH) })) return;
      await new Promise(resolve => setTimeout(resolve, 60));
    }
  }

  // Fernseher: Teile sammeln; true, sobald das Bild vollständig ist
  let incoming = { id: null, chunks: [] };
  function receive({ id, part, parts, data }) {
    if (urls.has(id)) return false;
    if (incoming.id !== id) incoming = { id, chunks: [] };
    incoming.chunks[part] = data;
    if (Object.keys(incoming.chunks).length < parts) return false;
    urls.set(id, incoming.chunks.join(''));
    incoming = { id: null, chunks: [] };
    return true;
  }

  return { ready, add, rename, remove, url, sendTo, receive, get list() { return pictures; } };
})();
