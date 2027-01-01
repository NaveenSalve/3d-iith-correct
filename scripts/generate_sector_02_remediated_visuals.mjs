import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const s02 = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_buildings.json', 'utf8'));
const ctx = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_context.json', 'utf8'));
const walk = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_walk_graph.json', 'utf8'));

const OUT_DIR = path.resolve('IITH_Campus360/Sector_02_Remediated/screenshots');
fs.mkdirSync(OUT_DIR, { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function makeCanvas(W = 1280, H = 960) {
  const pixels = Buffer.alloc(W * H * 4);
  const setPx = (x, y, r, g, b, a = 255) => {
    const ix = x | 0, iy = y | 0;
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
    const i = (iy * W + ix) * 4;
    if (a >= 255) { pixels[i] = r; pixels[i + 1] = g; pixels[i + 2] = b; pixels[i + 3] = 255; }
    else {
      const f = a / 255;
      pixels[i] = Math.round(pixels[i] * (1 - f) + r * f);
      pixels[i + 1] = Math.round(pixels[i + 1] * (1 - f) + g * f);
      pixels[i + 2] = Math.round(pixels[i + 2] * (1 - f) + b * f);
      pixels[i + 3] = 255;
    }
  };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const g = x % 64 === 0 || y % 64 === 0;
    setPx(x, y, g ? 24 : 13, g ? 33 : 19, g ? 44 : 27);
  }
  const line = (x0, y0, x1, y1, col, thick = 2) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const rad = Math.floor(thick / 2);
    for (let s = 0; s <= steps; s++) {
      const px = Math.round(x0 + ((x1 - x0) * s) / steps);
      const py = Math.round(y0 + ((y1 - y0) * s) / steps);
      for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) setPx(px + dx, py + dy, col[0], col[1], col[2], col[3] ?? 255);
    }
  };
  const disc = (cx, cy, r, col) => {
    for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (dx * dx + dy * dy <= r * r) setPx(cx + dx, cy + dy, col[0], col[1], col[2], col[3] ?? 255);
  };
  const poly = (pts, fill, stroke, strokeW = 2) => {
    if (pts.length < 3) return;
    let minY = H, maxY = 0;
    for (const [, y] of pts) { if (y < minY) minY = y; if (y > maxY) maxY = y; }
    minY = Math.max(0, Math.floor(minY)); maxY = Math.min(H - 1, Math.ceil(maxY));
    for (let y = minY; y <= maxY; y++) {
      const xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if ((yi > y) !== (yj > y)) xs.push(xi + ((y - yi) * (xj - xi)) / (yj - yi));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k < xs.length - 1; k += 2) for (let x = Math.max(0, Math.floor(xs[k])); x <= Math.min(W - 1, Math.ceil(xs[k + 1])); x++) setPx(x, y, fill[0], fill[1], fill[2], fill[3] ?? 255);
    }
    if (stroke) for (let i = 0; i < pts.length; i++) line(pts[i][0], pts[i][1], pts[(i + 1) % pts.length][0], pts[(i + 1) % pts.length][1], stroke, strokeW);
  };
  const save = (file) => {
    const raw = Buffer.alloc((W * 4 + 1) * H);
    for (let y = 0; y < H; y++) { raw[y * (W * 4 + 1)] = 0; pixels.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4); }
    const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
    const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
    fs.writeFileSync(path.join(OUT_DIR, file), png);
    console.log(`  [PNG] ${file} — ${(png.byteLength / 1024).toFixed(1)} KB`);
  };
  return { W, H, line, disc, poly, save };
}

const bColor = (b) => {
  if (b.id === 'IITH-AMN-NESCAFE') return [225, 65, 55, 245];
  if (b.id === 'IITH-AMN-OLD-GYM') return [56, 189, 248, 235];
  if (b.status === 'PENDING_VERIFICATION') return [245, 158, 11, 130];
  if (b.cluster === 'new_hostels') return [176, 74, 56, 240];
  if (b.cluster === 'old_hostels') return [148, 163, 184, 235];
  if (b.cluster === 'old_girls_hostels') return [167, 139, 250, 235];
  if (b.cluster === 'additional_hostels') return [203, 213, 225, 200];
  return [16, 185, 129, 240];
};

function renderPlan(file, bounds, opts = {}) {
  const c = makeCanvas(1280, 960);
  const spanX = bounds.maxX - bounds.minX, spanZ = bounds.maxZ - bounds.minZ;
  const scale = Math.min((c.W - 80) / spanX, (c.H - 80) / spanZ);
  const offX = (c.W - spanX * scale) / 2, offY = (c.H - spanZ * scale) / 2;
  const toPx = (wx, wz) => [Math.round(offX + (wx - bounds.minX) * scale), Math.round(offY + (wz - bounds.minZ) * scale)];

  for (const r of ctx.roads) {
    const isPath = r.highway === 'footway' || r.highway === 'path' || r.highway === 'cycleway';
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = toPx(r.points[i].x, r.points[i].z), b = toPx(r.points[i + 1].x, r.points[i + 1].z);
      c.line(a[0], a[1], b[0], b[1], isPath ? [80, 98, 118, 200] : [58, 70, 84, 240], isPath ? 2 : 4);
    }
  }
  for (const b of s02.buildings) c.poly(b.polygon.map((p) => toPx(p.x, p.z)), bColor(b), [235, 240, 245, 255], 2);

  // HCU Pavilion (cleared!)
  const hp = s02.hcu.position;
  c.poly([toPx(hp.x - 6, hp.z - 4), toPx(hp.x + 6, hp.z - 4), toPx(hp.x + 6, hp.z + 4), toPx(hp.x - 6, hp.z + 4)], [245, 158, 11, 240], [255, 255, 255, 255], 2);

  // Hostel Circle
  const [cx, cy] = toPx(s02.hostelCircle.position.x, s02.hostelCircle.position.z);
  const cr = Math.max(8, Math.round(s02.hostelCircle.radiusM * scale));
  for (let a = 0; a < 360; a++) c.disc(Math.round(cx + Math.cos((a * Math.PI) / 180) * cr), Math.round(cy + Math.sin((a * Math.PI) / 180) * cr), 2, [56, 189, 248]);

  if (opts.showNav) {
    const nm = new Map(walk.nodes.map((n) => [n.id, n]));
    for (const e of walk.edges) {
      const a = nm.get(e.from), b = nm.get(e.to);
      if (!a || !b) continue;
      const pa = toPx(a.x, a.z), pb = toPx(b.x, b.z);
      c.line(pa[0], pa[1], pb[0], pb[1], [52, 211, 153, 210], 2);
    }
    for (const n of walk.nodes) {
      const p = toPx(n.x, n.z);
      c.disc(p[0], p[1], n.type === 'entrance' ? 5 : n.type === 'hub' ? 7 : 3, n.type === 'entrance' ? [251, 191, 36] : n.type === 'hub' ? [56, 189, 248] : [16, 185, 129]);
    }
  }
  c.line(c.W - 56, 86, c.W - 56, 28, [251, 191, 36], 4);
  c.line(c.W - 56, 28, c.W - 68, 48, [251, 191, 36], 4);
  c.line(c.W - 56, 28, c.W - 44, 48, [251, 191, 36], 4);
  c.save(file);
}

function renderIso(file) {
  const c = makeCanvas(1280, 960);
  const cx = 100, cz = -645;
  const iso = (x, y, z) => [Math.round(c.W / 2 + ((x - cx) * 0.92 - (z - cz) * 0.42) * 1.45), Math.round(c.H / 2 + 60 + ((x - cx) * 0.35 + (z - cz) * 0.78) * 1.15 - y * 2.1)];
  for (const r of ctx.roads) for (let i = 0; i < r.points.length - 1; i++) c.line(...iso(r.points[i].x, 0, r.points[i].z), ...iso(r.points[i + 1].x, 0, r.points[i + 1].z), [62, 74, 88], 2);
  for (const b of [...s02.buildings].sort((a, b) => a.position.z - b.position.z)) {
    const col = bColor(b);
    const side = [Math.round(col[0] * 0.65), Math.round(col[1] * 0.65), Math.round(col[2] * 0.65), 240];
    c.poly(b.polygon.map((p) => iso(p.x, 0, p.z)), side, [40, 48, 58, 255], 1);
    c.poly(b.polygon.map((p) => iso(p.x, b.heightM, p.z)), col, [240, 244, 248, 255], 2);
  }
  c.save(file);
}

console.log('Generating Sector 02 Remediated PNGs:');
renderIso('sector_02_aerial.png');
renderPlan('north_up_top_view.png', { minX: -245, maxX: 435, minZ: -975, maxZ: -330 }, {});
renderPlan('corrected_nescafe.png', { minX: 295, maxX: 390, minZ: -498, maxZ: -425 }, { showNav: true });
renderPlan('hcu_old_gym.png', { minX: 280, maxX: 392, minZ: -625, maxZ: -518 }, { showNav: true });
renderPlan('corrected_navigation.png', { minX: -230, maxX: 425, minZ: -945, maxZ: -355 }, { showNav: true });
renderPlan('hostel_route_tests.png', { minX: 145, maxX: 390, minZ: -685, maxZ: -365 }, { showNav: true });
renderPlan('full_sector.png', { minX: -245, maxX: 435, minZ: -975, maxZ: -330 }, { showNav: true });
