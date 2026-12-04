// Draws the DeepMem logo into PNG files at build time, so the repository holds only text.
import zlib from 'node:zlib';

// Logo path from the original logo.svg, drawn in a 1024 x 1024 box.
const LOGO = 'M12 16 H33 C41.8 16 45.9 20.1 44.4 29.8 L42.3 43 C40.7 53.3 36.1 59 28.7 59 H6 Z M31.2 24.8 L19.5 36.2 H26 L19.8 49.1 L32.7 36.8 H26.1 Z';
const TX = 69.25, TY = -144.25, SC = 17.5;

function polygons() {
  const t = LOGO.match(/[A-Za-z]|-?\d*\.?\d+/g), out = []; let cur = null, x = 0, y = 0, i = 0;
  const P = (a, b) => [TX + a * SC, TY + b * SC];
  const num = () => parseFloat(t[i++]);
  while (i < t.length) {
    const c = t[i++];
    if (c === 'M') { x = num(); y = num(); cur = [P(x, y)]; out.push(cur); }
    else if (c === 'H') { x = num(); cur.push(P(x, y)); }
    else if (c === 'L') { x = num(); y = num(); cur.push(P(x, y)); }
    else if (c === 'C') {
      const x1 = num(), y1 = num(), x2 = num(), y2 = num(), x3 = num(), y3 = num();
      for (let k = 1; k <= 24; k++) { const s = k / 24, u = 1 - s; cur.push(P(u * u * u * x + 3 * u * u * s * x1 + 3 * u * s * s * x2 + s * s * s * x3, u * u * u * y + 3 * u * u * s * y1 + 3 * u * s * s * y2 + s * s * s * y3)); }
      x = x3; y = y3;
    }
  }
  return out;
}
const POLYS = polygons();
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

// even-odd fill, 4 x 4 samples per pixel
function coverage(px, py, s, ox, oy) {
  let hit = 0;
  for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
    const X = (px + (sx + 0.5) / 4 - ox) / s, Y = (py + (sy + 0.5) / 4 - oy) / s;
    let inside = false;
    for (const poly of POLYS) for (let a = 0, b = poly.length - 1; a < poly.length; b = a++) {
      const [xa, ya] = poly[a], [xb, yb] = poly[b];
      if ((ya > Y) !== (yb > Y) && X < (xb - xa) * (Y - ya) / (yb - ya) + xa) inside = !inside;
    }
    if (inside) hit++;
  }
  return hit / 16;
}
const CRC = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
const crc = b => { let c = 0xffffffff; for (const v of b) c = CRC[(c ^ v) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
function chunk(type, data) { const len = Buffer.alloc(4); len.writeUInt32BE(data.length); const td = Buffer.concat([Buffer.from(type), data]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]); }
function encode(w, h, rgb) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 3 + 1)] = 0; rgb.copy(raw, y * (w * 3 + 1) + 1, y * w * 3, (y + 1) * w * 3); }
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
// paint(w, h, bg, bands) then logo of size `logo` px at (lx, ly)
function draw(w, h, bg, fg, logo, lx, ly, bands = []) {
  const rgb = Buffer.alloc(w * h * 3), B = hex(bg), F = hex(fg), s = logo / 1024;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let c = B; for (const [y0, y1, col] of bands) if (y >= y0 && y < y1) c = hex(col);
    let a = 0;
    if (x >= lx && x < lx + logo && y >= ly && y < ly + logo) a = coverage(x, y, s, lx, ly);
    const o = (y * w + x) * 3; for (let k = 0; k < 3; k++) rgb[o + k] = Math.round(c[k] * (1 - a) + F[k] * a);
  }
  return encode(w, h, rgb);
}
export function makeIcons() {
  const sq = (n, bg, fg, frac) => { const l = Math.round(n * frac); return draw(n, n, bg, fg, l, Math.round((n - l) / 2), Math.round((n - l) / 2)); };
  return {
    'icon-180.png': sq(180, '#f4f5ee', '#064e3b', 0.86),
    'icon-192.png': sq(192, '#f4f5ee', '#064e3b', 0.86),
    'icon-512.png': sq(512, '#f4f5ee', '#064e3b', 0.86),
    'icon-512-maskable.png': sq(512, '#064e3b', '#ffffff', 0.62),
    // share image: brand green field, logo, paper band and rust rule at the bottom
    'og.png': draw(1200, 630, '#064e3b', '#ffffff', 300, 450, 120, [[546, 630, '#f4f5ee'], [598, 600, '#b44925']])
  };
}
