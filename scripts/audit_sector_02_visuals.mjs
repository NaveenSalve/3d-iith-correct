import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const rawOsm = JSON.parse(fs.readFileSync('/tmp/iith_osm_raw.json', 'utf8'));
const s02 = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_buildings.json', 'utf8'));
const ctx = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_context.json', 'utf8'));
const walk = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_walk_graph.json', 'utf8'));
const navAudit = JSON.parse(fs.readFileSync('Sector_02_Audit_Report/reports/navigation_test_report.json', 'utf8'));

const R = 6378137;
const lat0 = 17.5922973 * (Math.PI / 180);
const lon0 = 78.1237173 * (Math.PI / 180);
const proj = (lat, lon) => ({
  x: (lon * (Math.PI / 180) - lon0) * R * Math.cos(lat0),
  z: -(lat * (Math.PI / 180) - lat0) * R,
});

const getOsmPoly = (id) => {
  const el = rawOsm.elements.find((e) => e.id === id);
  return el?.geometry ? el.geometry.map((g) => proj(g.lat, g.lon)) : [];
};
const realNescPoly = getOsmPoly(743234721);
const oldGymPoly = getOsmPoly(742764810);

const OUT_DIR = path.resolve('Sector_02_Audit_Report/screenshots');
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
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function makeCanvas(W = 1280, H = 960) {
  const pixels = Buffer.alloc(W * H * 4);
  const setPx = (x, y, r, g, b, a = 255) => {
    const ix = x | 0, iy = y | 0;
    if (ix < 0 || ix >= W || iy < 0 || iy >= H) return;
    const i = (iy * W + ix) * 4;
    if (a >= 255) {
      pixels[i] = r; pixels[i + 1] = g; pixels[i + 2] = b; pixels[i + 3] = 255;
    } else {
      const f = a / 255;
      pixels[i] = Math.round(pixels[i] * (1 - f) + r * f);
      pixels[i + 1] = Math.round(pixels[i + 1] * (1 - f) + g * f);
      pixels[i + 2] = Math.round(pixels[i + 2] * (1 - f) + b * f);
      pixels[i + 3] = 255;
    }
  };
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const grid = x % 64 === 0 || y % 64 === 0;
      setPx(x, y, grid ? 24 : 13, grid ? 33 : 19, grid ? 44 : 27);
    }
  }
  const line = (x0, y0, x1, y1, col, thick = 2) => {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const rad = Math.floor(thick / 2);
    for (let s = 0; s <= steps; s++) {
      const px = Math.round(x0 + ((x1 - x0) * s) / steps);
      const py = Math.round(y0 + ((y1 - y0) * s) / steps);
      for (let dy = -rad; dy <= rad; dy++) {
        for (let dx = -rad; dx <= rad; dx++) setPx(px + dx, py + dy, col[0], col[1], col[2], col[3] ?? 255);
      }
    }
  };
  const disc = (cx, cy, r, col) => {
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r * r) setPx(cx + dx, cy + dy, col[0], col[1], col[2], col[3] ?? 255);
      }
    }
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
      for (let k = 0; k < xs.length - 1; k += 2) {
        for (let x = Math.max(0, Math.floor(xs[k])); x <= Math.min(W - 1, Math.ceil(xs[k + 1])); x++) {
          setPx(x, y, fill[0], fill[1], fill[2], fill[3] ?? 255);
        }
      }
    }
    if (stroke) {
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        line(a[0], a[1], b[0], b[1], stroke, strokeW);
      }
    }
  };
  const save = (filename) => {
    const raw = Buffer.alloc((W * 4 + 1) * H);
    for (let y = 0; y < H; y++) {
      raw[y * (W * 4 + 1)] = 0;
      pixels.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
    const png = Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr),
      chunk('IDAT', zlib.deflateSync(raw)),
      chunk('IEND', Buffer.alloc(0)),
    ]);
    fs.writeFileSync(path.join(OUT_DIR, filename), png);
    console.log(`  [PNG] ${filename} — ${(png.byteLength / 1024).toFixed(1)} KB`);
  };
  return { W, H, line, disc, poly, save };
}

const clusterColor = (b) => {
  if (b.status === 'PENDING_VERIFICATION') return [245, 158, 11, 130];
  if (b.cluster === 'new_hostels') return [176, 74, 56, 240];
  if (b.cluster === 'old_hostels') return [148, 163, 184, 235];
  if (b.cluster === 'old_girls_hostels') return [167, 139, 250, 235];
  if (b.cluster === 'additional_hostels') return [203, 213, 225, 200];
  return [16, 185, 129, 240];
};

function renderPlan(filename, bounds, opts = {}) {
  const c = makeCanvas(1280, 960);
  const { minX, maxX, minZ, maxZ } = bounds;
  const spanX = maxX - minX, spanZ = maxZ - minZ;
  const scale = Math.min((c.W - 80) / spanX, (c.H - 80) / spanZ);
  const offX = (c.W - spanX * scale) / 2, offY = (c.H - spanZ * scale) / 2;
  const toPx = (wx, wz) => [Math.round(offX + (wx - minX) * scale), Math.round(offY + (wz - minZ) * scale)];

  // Roads & paths
  for (const r of ctx.roads) {
    const isPath = r.highway === 'footway' || r.highway === 'path' || r.highway === 'cycleway';
    const col = opts.highlightEnv
      ? isPath ? [56, 189, 248, 220] : [203, 213, 225, 220]
      : isPath ? [80, 98, 118, 200] : [58, 70, 84, 240];
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = toPx(r.points[i].x, r.points[i].z);
      const b = toPx(r.points[i + 1].x, r.points[i + 1].z);
      c.line(a[0], a[1], b[0], b[1], col, isPath ? 2 : 4);
    }
  }

  // Modelled buildings
  for (const b of s02.buildings) {
    const pts = b.polygon.map((p) => toPx(p.x, p.z));
    const stroke = b.status !== 'VERIFIED' ? [251, 191, 36, 255] : [235, 240, 245, 255];
    c.poly(pts, clusterColor(b), stroke, 2);
  }

  // Unmapped real OSM buildings in HOT RED/MAGENTA!
  if (realNescPoly.length) c.poly(realNescPoly.map((p) => toPx(p.x, p.z)), [244, 63, 94, 220], [255, 228, 230, 255], 3);
  if (oldGymPoly.length) c.poly(oldGymPoly.map((p) => toPx(p.x, p.z)), [236, 72, 153, 220], [255, 228, 230, 255], 3);

  // Hostel Circle
  const [cx, cy] = toPx(s02.hostelCircle.position.x, s02.hostelCircle.position.z);
  const cr = Math.max(8, Math.round(s02.hostelCircle.radiusM * scale));
  for (let a = 0; a < 360; a++) {
    const rad = (a * Math.PI) / 180;
    c.disc(Math.round(cx + Math.cos(rad) * cr), Math.round(cy + Math.sin(rad) * cr), 2, [56, 189, 248]);
  }

  // HCU Pavilion
  const [hx, hy] = toPx(s02.hcu.position.x, s02.hcu.position.z);
  const hcuPts = [
    toPx(s02.hcu.position.x - 7.5, s02.hcu.position.z - 5.5),
    toPx(s02.hcu.position.x + 7.5, s02.hcu.position.z - 5.5),
    toPx(s02.hcu.position.x + 7.5, s02.hcu.position.z + 5.5),
    toPx(s02.hcu.position.x - 7.5, s02.hcu.position.z + 5.5),
  ];
  c.poly(hcuPts, [245, 158, 11, 200], [255, 255, 255, 255], 2);

  // Schematic Nescafe vs Real OSM arrow (179.1m error!)
  if (opts.showNescafeOffset) {
    const sN = toPx(162, -474);
    const rN = toPx(340.61, -460.83);
    c.disc(sN[0], sN[1], 8, [251, 191, 36]);
    c.disc(rN[0], rN[1], 8, [244, 63, 94]);
    c.line(sN[0], sN[1], rN[0], rN[1], [244, 63, 94], 4);
  }

  // Benches
  if (opts.highlightEnv) {
    for (const bn of ctx.benches) {
      const [bx, by] = toPx(bn.x, bn.z);
      const isMessA = bn.osmId === 11795855827;
      c.disc(bx, by, isMessA ? 9 : 5, isMessA ? [244, 63, 94] : [132, 204, 22]);
    }
  }

  // Walk graph overlay
  if (opts.showNav) {
    const nodeMap = new Map(walk.nodes.map((n) => [n.id, n]));
    const badEdges = new Set(navAudit.edgeCollisions.map((e) => e.edge));
    for (const e of walk.edges) {
      const a = nodeMap.get(e.from), b = nodeMap.get(e.to);
      if (!a || !b) continue;
      const key = `${e.from} <-> ${e.to}`;
      const pa = toPx(a.x, a.z), pb = toPx(b.x, b.z);
      c.line(pa[0], pa[1], pb[0], pb[1], badEdges.has(key) ? [239, 68, 68] : [52, 211, 153], badEdges.has(key) ? 4 : 2);
    }
    const insideSet = new Set(navAudit.nodesInsideBuildings.map((n) => n.nodeId));
    for (const n of walk.nodes) {
      const p = toPx(n.x, n.z);
      const col = n.type === 'hub' && insideSet.has(n.id) ? [244, 63, 94] : insideSet.has(n.id) ? [251, 191, 36] : [56, 189, 248];
      c.disc(p[0], p[1], n.type === 'hub' ? 7 : 5, col);
    }
  }

  // North arrow
  c.line(c.W - 56, 86, c.W - 56, 28, [251, 191, 36], 4);
  c.line(c.W - 56, 28, c.W - 68, 48, [251, 191, 36], 4);
  c.line(c.W - 56, 28, c.W - 44, 48, [251, 191, 36], 4);
  void hx; void hy;
  c.save(filename);
}

// Isometric extruded overview ("aerial_view.png")
function renderAerialIso(filename) {
  const c = makeCanvas(1280, 960);
  const cx = 100, cz = -645;
  const iso = (x, y, z) => [
    Math.round(c.W / 2 + ((x - cx) * 0.92 - (z - cz) * 0.42) * 1.45),
    Math.round(c.H / 2 + 60 + ((x - cx) * 0.35 + (z - cz) * 0.78) * 1.15 - y * 2.1),
  ];
  for (const r of ctx.roads) {
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = iso(r.points[i].x, 0, r.points[i].z);
      const b = iso(r.points[i + 1].x, 0, r.points[i + 1].z);
      c.line(a[0], a[1], b[0], b[1], [62, 74, 88], 2);
    }
  }
  const sorted = [...s02.buildings].sort((a, b) => a.position.z - b.position.z);
  for (const b of sorted) {
    const col = clusterColor(b);
    const sideCol = [Math.round(col[0] * 0.65), Math.round(col[1] * 0.65), Math.round(col[2] * 0.65), 240];
    const base = b.polygon.map((p) => iso(p.x, 0, p.z));
    const top = b.polygon.map((p) => iso(p.x, b.heightM, p.z));
    c.poly(base, sideCol, [40, 48, 58, 255], 1);
    for (let i = 0; i < base.length; i += Math.max(1, Math.floor(base.length / 8))) {
      c.line(base[i][0], base[i][1], top[i][0], top[i][1], [150, 160, 175, 180], 1);
    }
    c.poly(top, col, [240, 244, 248, 255], 2);
  }
  if (realNescPoly.length) c.poly(realNescPoly.map((p) => iso(p.x, 6, p.z)), [244, 63, 94, 220], [255, 255, 255, 255], 2);
  if (oldGymPoly.length) c.poly(oldGymPoly.map((p) => iso(p.x, 6, p.z)), [236, 72, 153, 220], [255, 255, 255, 255], 2);
  c.save(filename);
}

console.log('Rendering Sector 02 Audit Diagnostic PNGs (programmatic CAD/GIS renders):');
renderAerialIso('aerial_view.png');
renderPlan('north_up_top_view.png', { minX: -245, maxX: 435, minZ: -975, maxZ: -330 }, { showNescafeOffset: true });
renderPlan('new_hostels.png', { minX: -210, maxX: 25, minZ: -840, maxZ: -585 }, {});
renderPlan('old_hostels.png', { minX: 155, maxX: 405, minZ: -645, maxZ: -505 }, {});
renderPlan('girls_hostels.png', { minX: 155, maxX: 295, minZ: -510, maxZ: -360 }, { showNav: true });
renderPlan('hostel_circle.png', { minX: 130, maxX: 390, minZ: -525, maxZ: -420 }, { showNescafeOffset: true });
renderPlan('dining_facilities.png', { minX: -165, maxX: 270, minZ: -720, maxZ: -575 }, { highlightEnv: true });
renderPlan('environment.png', { minX: -245, maxX: 435, minZ: -975, maxZ: -330 }, { highlightEnv: true });
renderPlan('navigation_test.png', { minX: -230, maxX: 425, minZ: -945, maxZ: -355 }, { showNav: true });
