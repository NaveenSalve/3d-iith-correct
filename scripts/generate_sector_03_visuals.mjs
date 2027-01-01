import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const bldg = JSON.parse(fs.readFileSync('src/sector03/data/sector_03_buildings.json', 'utf8')).buildings;
const sports = JSON.parse(fs.readFileSync('src/sector03/data/sector_03_sports_facilities.json', 'utf8')).facilities;
const res = JSON.parse(fs.readFileSync('src/sector03/data/sector_03_research_facilities.json', 'utf8'));
const roads = JSON.parse(fs.readFileSync('src/sector03/data/sector_03_roads.json', 'utf8'));
const walk = JSON.parse(fs.readFileSync('src/sector03/data/sector_03_walk_graph.json', 'utf8'));

const OUT_DIR = path.resolve('IITH_Campus360/Sector_03_Sports_Research/screenshots');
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
    if (a >= 255) { pixels[i] = r; pixels[i + 1] = g; pixels[i + 2] = b; pixels[i + 3] = 255; }
    else {
      const f = a / 255;
      pixels[i] = (pixels[i] * (1 - f) + r * f) | 0;
      pixels[i + 1] = (pixels[i + 1] * (1 - f) + g * f) | 0;
      pixels[i + 2] = (pixels[i + 2] * (1 - f) + b * f) | 0;
      pixels[i + 3] = 255;
    }
  };
  const fill = (r, g, b) => {
    for (let i = 0; i < W * H * 4; i += 4) { pixels[i] = r; pixels[i + 1] = g; pixels[i + 2] = b; pixels[i + 3] = 255; }
  };
  const line = (x0, y0, x1, y1, r, g, b, thick = 1, a = 255) => {
    const dx = x1 - x0, dy = y1 - y0;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
    const rad = Math.max(0, Math.floor(thick / 2));
    for (let s = 0; s <= steps; s++) {
      const x = x0 + (dx * s) / steps;
      const y = y0 + (dy * s) / steps;
      for (let oy = -rad; oy <= rad; oy++) {
        for (let ox = -rad; ox <= rad; ox++) setPx(x + ox, y + oy, r, g, b, a);
      }
    }
  };
  const fillPoly = (pts, r, g, b, a = 255) => {
    if (pts.length < 3) return;
    let minY = H, maxY = 0;
    for (const p of pts) { minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1]); }
    minY = Math.max(0, Math.floor(minY));
    maxY = Math.min(H - 1, Math.ceil(maxY));
    for (let y = minY; y <= maxY; y++) {
      const xs = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [x1, y1] = pts[j], [x2, y2] = pts[i];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(x1 + ((y - y1) * (x2 - x1)) / (y2 - y1));
        }
      }
      xs.sort((u, v) => u - v);
      for (let k = 0; k + 1 < xs.length; k += 2) {
        for (let x = Math.max(0, Math.floor(xs[k])); x <= Math.min(W - 1, Math.ceil(xs[k + 1])); x++) {
          setPx(x, y, r, g, b, a);
        }
      }
    }
  };
  const circle = (cx, cy, rad, r, g, b, a = 255) => {
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx * dx + dy * dy <= rad * rad) setPx(cx + dx, cy + dy, r, g, b, a);
      }
    }
  };
  const save = (file) => {
    const raw = Buffer.alloc(H * (1 + W * 4));
    for (let y = 0; y < H; y++) {
      raw[y * (1 + W * 4)] = 0;
      pixels.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4); ihdr[8] = 8; ihdr[9] = 6;
    const png = Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk('IHDR', ihdr),
      chunk('IDAT', zlib.deflateSync(raw, { level: 6 })),
      chunk('IEND', Buffer.alloc(0)),
    ]);
    fs.writeFileSync(path.join(OUT_DIR, file), png);
    console.log(`  [PNG] ${file} — ${(png.length / 1024).toFixed(1)} KB`);
  };
  return { W, H, fill, line, fillPoly, circle, save };
}

function renderPlan(file, bounds, opts = {}) {
  const c = makeCanvas(1280, 960);
  c.fill(15, 22, 31);
  const [minX, maxX, minZ, maxZ] = bounds;
  const pad = 64;
  const scale = Math.min((c.W - pad * 2) / (maxX - minX), (c.H - pad * 2) / (maxZ - minZ));
  const offX = (c.W - (maxX - minX) * scale) / 2;
  const offZ = (c.H - (maxZ - minZ) * scale) / 2;
  const proj = (x, z) => [offX + (x - minX) * scale, offZ + (z - minZ) * scale];

  // Grid
  const step = (maxX - minX) > 600 ? 100 : 25;
  for (let gx = Math.floor(minX / step) * step; gx <= maxX; gx += step) {
    const [sx] = proj(gx, 0);
    c.line(sx, 0, sx, c.H, 32, 46, 62, 1);
  }
  for (let gz = Math.floor(minZ / step) * step; gz <= maxZ; gz += step) {
    const [, sy] = proj(0, gz);
    c.line(0, sy, c.W, sy, 32, 46, 62, 1);
  }

  // Public roads
  for (const r of roads.publicRoads) {
    const col = r.isPath ? [150, 145, 130] : [80, 92, 108];
    const th = r.isPath ? 2 : 4;
    for (let i = 0; i < r.points.length - 1; i++) {
      const p1 = proj(r.points[i].x, r.points[i].z);
      const p2 = proj(r.points[i + 1].x, r.points[i + 1].z);
      c.line(p1[0], p1[1], p2[0], p2[1], col[0], col[1], col[2], th);
    }
  }

  // TiHAN test track ways (cyan-amber restricted)
  for (const w of res.tihanWays) {
    const th = w.lanes >= 3 ? 6 : 4;
    for (let i = 0; i < w.points.length - 1; i++) {
      const p1 = proj(w.points[i].x, w.points[i].z);
      const p2 = proj(w.points[i + 1].x, w.points[i + 1].z);
      c.line(p1[0], p1[1], p2[0], p2[1], 24, 175, 205, th);
    }
  }

  // Sports grounds & courts
  for (const s of sports) {
    const pts = s.footprint.map((p) => proj(p.x, p.z));
    const col =
      s.sport === 'running' ? [184, 76, 53]
      : s.sport === 'field_hockey' ? [36, 107, 120]
      : s.sport === 'soccer_and_cricket' ? [74, 128, 64]
      : [47, 95, 138];
    c.fillPoly(pts, col[0], col[1], col[2], 210);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length];
      c.line(a[0], a[1], b[0], b[1], 235, 240, 245, 2);
    }
  }

  // Buildings & wings
  for (const b of bldg) {
    if (!b.footprint) continue;
    const pts = b.footprint.map((p) => proj(p.x, p.z));
    const col =
      b.category === 'swimming_pool' ? [34, 153, 200]
      : b.category === 'amphitheatre' ? [190, 178, 155]
      : b.category === 'research_park' ? [102, 136, 168]
      : b.subzone === 'RESEARCH_TIHAN' ? [225, 160, 40]
      : b.parentBuildingId ? [232, 224, 210]
      : [120, 118, 112];
    c.fillPoly(pts, col[0], col[1], col[2], 215);
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b2 = pts[(i + 1) % pts.length];
      c.line(a[0], a[1], b2[0], b2[1], 250, 250, 248, 2);
    }
  }

  // Walk graph overlay
  if (opts.showWalk !== false) {
    const nmap = new Map(walk.nodes.map((n) => [n.id, n]));
    for (const e of walk.edges) {
      const a = nmap.get(e.from), b2 = nmap.get(e.to);
      if (!a || !b2) continue;
      const p1 = proj(a.x, a.z), p2 = proj(b2.x, b2.z);
      c.line(p1[0], p1[1], p2[0], p2[1], 50, 220, 130, 3);
    }
    for (const n of walk.nodes) {
      const [sx, sy] = proj(n.x, n.z);
      c.circle(sx, sy, n.type === 'entrance' ? 6 : 4, 250, 195, 50);
    }
  }

  // North arrow top-right
  c.line(c.W - 56, 86, c.W - 56, 36, 255, 255, 255, 3);
  c.line(c.W - 56, 36, c.W - 64, 52, 255, 255, 255, 3);
  c.line(c.W - 56, 36, c.W - 48, 52, 255, 255, 255, 3);

  c.save(file);
}

console.log('Generating Sector 03 programmatic CAD/GIS diagnostic PNGs:');
renderPlan('complete_aerial.png', [-520, 620, -1400, 540]);
renderPlan('north_up_top_view.png', [-500, 610, -1380, 480]);
renderPlan('sports_complex.png', [-130, 105, -1200, -960]);
renderPlan('amphitheatre.png', [60, 185, -1120, -990]);
renderPlan('swimming_pool.png', [-10, 95, -1180, -1095]);
renderPlan('athletics_track.png', [145, 305, -1230, -975]);
renderPlan('tihan.png', [195, 485, -1380, -895]);
renderPlan('tihan_test_track.png', [260, 465, -1375, -960], { showWalk: false });
renderPlan('trp.png', [-490, -280, 290, 460]);
renderPlan('environment.png', [370, 610, -660, -400]);
