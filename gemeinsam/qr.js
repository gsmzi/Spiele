/*
 * Kleiner QR-Code-Erzeuger (Bytes, Fehlerkorrektur M, Versionen 1 bis 10).
 * Das reicht für Adressen bis 213 Zeichen; längere lehnt encode() ab.
 */
window.QR = (function () {
  'use strict';

  // je Version: Codewörter insgesamt, Korrekturwörter je Block, Zahl der Blöcke, Mitten der Ausrichtungsmuster
  const VERSIONS = [
    [26, 10, 1, []], [44, 16, 1, [6, 18]], [70, 26, 1, [6, 22]], [100, 18, 2, [6, 26]], [134, 24, 2, [6, 30]],
    [172, 16, 4, [6, 34]], [196, 18, 4, [6, 22, 38]], [242, 22, 4, [6, 24, 42]], [292, 22, 5, [6, 26, 46]], [346, 26, 5, [6, 28, 50]]
  ];

  // ==================== FEHLERKORREKTUR (Reed-Solomon) ====================
  function multiply(a, b) {
    let product = 0;
    for (let i = 7; i >= 0; i--) {
      product = (product << 1) ^ ((product >> 7) * 0x11d);
      product ^= ((b >> i) & 1) * a;
    }
    return product;
  }

  function divisor(degree) {
    const poly = Array(degree - 1).fill(0).concat(1);
    let root = 1;
    for (let i = 0; i < degree; i++) {
      for (let j = 0; j < degree; j++) poly[j] = multiply(poly[j], root) ^ (poly[j + 1] || 0);
      root = multiply(root, 2);
    }
    return poly;
  }

  function remainder(data, poly) {
    const rest = poly.map(() => 0);
    for (const byte of data) {
      const factor = byte ^ rest.shift();
      rest.push(0);
      poly.forEach((c, i) => { rest[i] ^= multiply(c, factor); });
    }
    return rest;
  }

  // ==================== DATEN ====================
  function codewords(bytes) {
    const version = 1 + VERSIONS.findIndex(([total, ecc, blocks], i) =>
      bytes.length + (i < 9 ? 2 : 3) <= total - ecc * blocks);   // Kopf: 4 Bit Art, 8 oder 16 Bit Länge, 4 Bit Ende
    if (!version) throw new Error('Text ist zu lang für den QR-Code');
    const [total, ecc, blocks] = VERSIONS[version - 1];
    const capacity = total - ecc * blocks;

    const bits = [];
    const put = (value, length) => { for (let i = length - 1; i >= 0; i--) bits.push((value >> i) & 1); };
    put(4, 4);
    put(bytes.length, version < 10 ? 8 : 16);
    bytes.forEach(byte => put(byte, 8));
    put(0, Math.min(4, capacity * 8 - bits.length));
    while (bits.length % 8) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    for (let pad = 0xec; data.length < capacity; pad ^= 0xec ^ 0x11) data.push(pad);

    // Auf Blöcke verteilen (die hinteren sind um ein Wort länger) und ineinander verschränken
    const short = Math.floor(capacity / blocks);
    const longer = capacity % blocks;
    const poly = divisor(ecc);
    const parts = [];
    for (let i = 0, pos = 0; i < blocks; i++) {
      const length = short + (i >= blocks - longer ? 1 : 0);
      const part = data.slice(pos, pos + length);
      pos += length;
      parts.push({ part, check: remainder(part, poly) });
    }
    const words = [];
    for (let i = 0; i <= short; i++) parts.forEach(({ part }) => { if (i < part.length) words.push(part[i]); });
    for (let i = 0; i < ecc; i++) parts.forEach(({ check }) => words.push(check[i]));
    return { version, words };
  }

  // ==================== MUSTER ====================
  const MASKS = [
    (x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
    (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0
  ];

  function draw({ version, words }, mask) {
    const size = version * 4 + 17;
    const dark = Array.from({ length: size }, () => Array(size).fill(false));
    const fixed = Array.from({ length: size }, () => Array(size).fill(false));
    const set = (x, y, on) => {
      if (x < 0 || y < 0 || x >= size || y >= size) return;
      dark[y][x] = Boolean(on);
      fixed[y][x] = true;
    };

    for (let i = 0; i < size; i++) {
      set(6, i, i % 2 === 0);
      set(i, 6, i % 2 === 0);
    }
    for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
      for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
          const ring = Math.max(Math.abs(dx), Math.abs(dy));
          set(cx + dx, cy + dy, ring !== 2 && ring !== 4);
        }
      }
    }
    const centers = VERSIONS[version - 1][3];
    const last = centers.length - 1;
    centers.forEach((cx, i) => centers.forEach((cy, j) => {
      if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return;   // dort sitzen die Ecken
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }));

    // Format: Fehlerkorrektur M (00) und Maske, durch einen eigenen Code gesichert
    let check = mask;
    for (let i = 0; i < 10; i++) check = (check << 1) ^ ((check >> 9) * 0x537);
    const format = ((mask << 10) | check) ^ 0x5412;
    const bit = i => (format >> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(size - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, size - 15 + i, bit(i));
    set(8, size - 8, true);

    if (version >= 7) {
      let rest = version;
      for (let i = 0; i < 12; i++) rest = (rest << 1) ^ ((rest >> 11) * 0x1f25);
      const info = (version << 12) | rest;
      for (let i = 0; i < 18; i++) {
        const a = size - 11 + (i % 3);
        const b = Math.floor(i / 3);
        set(a, b, (info >> i) & 1);
        set(b, a, (info >> i) & 1);
      }
    }

    // Daten im Zickzack von rechts unten, immer zwei Spalten auf einmal
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      const upwards = ((right + 1) & 2) === 0;
      for (let step = 0; step < size; step++) {
        const y = upwards ? size - 1 - step : step;
        for (const x of [right, right - 1]) {
          if (fixed[y][x]) continue;
          const on = i < words.length * 8 && ((words[i >> 3] >> (7 - (i & 7))) & 1) === 1;
          dark[y][x] = on !== MASKS[mask](x, y);
          i++;
        }
      }
    }
    return dark;
  }

  // Je gleichmäßiger das Muster, desto besser lesen es Kameras: Strafpunkte nach der Norm
  function penalty(dark) {
    const size = dark.length;
    const lines = [...dark, ...dark.map((_, x) => dark.map(row => row[x]))].map(line => line.map(Number).join(''));
    let points = 0;
    for (const line of lines) {
      for (const run of line.match(/0{5,}|1{5,}/g) || []) points += run.length - 2;
      for (let i = 0; i + 11 <= size; i++) {
        const part = line.substr(i, 11);
        if (part === '10111010000' || part === '00001011101') points += 40;
      }
    }
    for (let y = 1; y < size; y++) {
      for (let x = 1; x < size; x++) {
        if (dark[y][x] === dark[y - 1][x] && dark[y][x] === dark[y][x - 1] && dark[y][x] === dark[y - 1][x - 1]) points += 3;
      }
    }
    const share = lines.slice(0, size).join('').replace(/0/g, '').length / (size * size);
    return points + Math.floor(Math.abs(share * 100 - 50) / 5) * 10;
  }

  // Liefert Zeilen mit true für dunkle Felder; ohne mask wird die beste Maske gesucht
  function encode(text, mask) {
    const data = codewords([...new TextEncoder().encode(text)]);
    if (mask !== undefined) return draw(data, mask);
    const all = MASKS.map((_, i) => draw(data, i));
    const scores = all.map(penalty);
    return all[scores.indexOf(Math.min(...scores))];
  }

  // Fertiges Bild mit weißem Rand
  function svg(text, label) {
    const NS = 'http://www.w3.org/2000/svg';
    const dark = encode(text);
    const border = 3;
    const root = document.createElementNS(NS, 'svg');
    const path = document.createElementNS(NS, 'path');
    const total = dark.length + 2 * border;
    root.setAttribute('viewBox', `0 0 ${total} ${total}`);
    root.setAttribute('class', 'qr');
    root.setAttribute('role', 'img');
    root.setAttribute('aria-label', label);
    root.setAttribute('shape-rendering', 'crispEdges');
    path.setAttribute('d', dark.map((row, y) => row.map((on, x) => (on ? `M${x + border} ${y + border}h1v1h-1z` : '')).join('')).join(''));
    root.append(path);
    return root;
  }

  return { encode, svg };
})();
