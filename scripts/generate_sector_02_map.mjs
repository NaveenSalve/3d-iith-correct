import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const buildingsData = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_buildings.json', 'utf8'));
const contextData = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_context.json', 'utf8'));

const W = 1280;
const H = 1280;
const pixels = Buffer.alloc(W * H * 4);

function setPixel(x, y, r, g, b, a = 255) {
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const idx = (y * W + x) * 4;
  if (a >= 255) {
    pixels[idx] = r;
    pixels[idx + 1] = g;
    pixels[idx + 2] = b;
    pixels[idx + 3] = 255;
  } else {
    const f = a / 255;
    pixels[idx] = Math.round(pixels[idx] * (1 - f) + r * f);
    pixels[idx + 1] = Math.round(pixels[idx + 1] * (1 - f) + g * f);
    pixels[idx + 2] = Math.round(pixels[idx + 2] * (1 - f) + b * f);
    pixels[idx + 3] = 255;
  }
}

// Background dark slate terrain grid
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    const grid = x % 64 === 0 || y % 64 === 0;
    setPixel(x, y, grid ? 26 : 16, grid ? 34 : 22, grid ? 44 : 30, 255);
  }
}

const bnds = buildingsData.metadata.bounds;
const pad = 42;
const minX = bnds.minX - pad;
const minZ = bnds.minZ - pad;
const span = Math.max(bnds.widthM, bnds.depthM) + pad * 2;
const toPx = (wx, wz) => [
  Math.round(((wx - minX) / span) * (W - 80) + 40),
  Math.round(((wz - minZ) / span) * (H - 120) + 80),
];

function drawLine(x0, y0, x1, y1, color, thickness = 2) {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  const rad = Math.floor(thickness / 2);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    for (let dy = -rad; dy <= rad; dy++) {
      for (let dx = -rad; dx <= rad; dx++) {
        setPixel(x + dx, y + dy, color[0], color[1], color[2], color[3] ?? 255);
      }
    }
  }
}

function fillPolygon(pts, color) {
  let minY = H, maxY = 0;
  for (const [, y] of pts) {
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  minY = Math.max(0, minY);
  maxY = Math.min(H - 1, maxY);
  for (let y = minY; y <= maxY; y++) {
    const xs = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i];
      const [xj, yj] = pts[j];
      if ((yi > y) !== (yj > y)) {
        xs.push(xi + ((y - yi) * (xj - xi)) / (yj - yi));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k < xs.length - 1; k += 2) {
      const xStart = Math.max(0, Math.floor(xs[k]));
      const xEnd = Math.min(W - 1, Math.ceil(xs[k + 1]));
      for (let x = xStart; x <= xEnd; x++) {
        setPixel(x, y, color[0], color[1], color[2], color[3] ?? 255);
      }
    }
  }
}

// Draw roads & pathways
for (const r of contextData.roads) {
  const isPath = r.highway === 'footway' || r.highway === 'path' || r.highway === 'cycleway';
  const color = isPath ? [115, 130, 145, 220] : [72, 84, 98, 255];
  const thick = isPath ? 2 : 5;
  for (let i = 0; i < r.points.length - 1; i++) {
    const [x0, y0] = toPx(r.points[i].x, r.points[i].z);
    const [x1, y1] = toPx(r.points[i + 1].x, r.points[i + 1].z);
    drawLine(x0, y0, x1, y1, color, thick);
  }
}

// Draw buildings colored by cluster
const clusterColors = {
  new_hostels: [186, 78, 58, 245],
  old_hostels: [168, 178, 190, 240],
  old_girls_hostels: [168, 139, 242, 240],
  additional_hostels: [195, 204, 214, 200],
  mess_a: [24, 176, 125, 245],
  mess_b: [24, 176, 125, 245],
};

for (const b of buildingsData.buildings) {
  const pts = b.polygon.map((p) => toPx(p.x, p.z));
  const fill =
    b.status === 'PENDING_VERIFICATION'
      ? [245, 158, 11, 120]
      : clusterColors[b.cluster] ?? [150, 160, 175, 230];
  fillPolygon(pts, fill);
  const stroke = b.status !== 'VERIFIED' ? [251, 191, 36, 255] : [235, 240, 245, 255];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const c = pts[(i + 1) % pts.length];
    drawLine(a[0], a[1], c[0], c[1], stroke, 2);
  }
}

// Draw Hostel Circle ring
const [cx, cy] = toPx(buildingsData.hostelCircle.position.x, buildingsData.hostelCircle.position.z);
const cr = Math.round((buildingsData.hostelCircle.radiusM / span) * (W - 80));
for (let a = 0; a < 360; a++) {
  const rad = (a * Math.PI) / 180;
  for (let dr = -2; dr <= 2; dr++) {
    setPixel(
      Math.round(cx + Math.cos(rad) * (cr + dr)),
      Math.round(cy + Math.sin(rad) * (cr + dr)),
      56,
      189,
      248
    );
  }
}

// Draw HCU Pavilion marker
const [hx, hy] = toPx(buildingsData.hcu.position.x, buildingsData.hcu.position.z);
for (let dy = -7; dy <= 7; dy++) {
  for (let dx = -7; dx <= 7; dx++) {
    if (dx * dx + dy * dy <= 49) setPixel(hx + dx, hy + dy, 245, 158, 11);
  }
}

// North arrow at top-right
drawLine(W - 70, 95, W - 70, 35, [251, 191, 36], 4);
drawLine(W - 70, 35, W - 82, 55, [251, 191, 36], 4);
drawLine(W - 70, 35, W - 58, 55, [251, 191, 36], 4);

// Minimal PNG encoder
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

const raw = Buffer.alloc((W * 4 + 1) * H);
for (let y = 0; y < H; y++) {
  raw[y * (W * 4 + 1)] = 0;
  pixels.copy(raw, y * (W * 4 + 1) + 1, y * W * 4, (y + 1) * W * 4);
}
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8;
ihdr[9] = 6;
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw)),
  chunk('IEND', Buffer.alloc(0)),
]);

const outPath = path.resolve('IITH_Campus360/Sector_02_Residential_Hostel_Zone/screenshots/north_up_top_view.png');
fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, png);
console.log(`Generated ${outPath} (${(png.byteLength / 1024).toFixed(1)} KB)`);
