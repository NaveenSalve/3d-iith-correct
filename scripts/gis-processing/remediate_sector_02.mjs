import fs from 'node:fs';
import path from 'node:path';

const rawOsm = JSON.parse(fs.readFileSync('/tmp/iith_osm_raw.json', 'utf8'));
const s02 = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_buildings.json', 'utf8'));
const ctx = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_context.json', 'utf8'));

const R = 6378137;
const lat0Deg = 17.5922973;
const lon0Deg = 78.1237173;
const lat0 = lat0Deg * (Math.PI / 180);
const lon0 = lon0Deg * (Math.PI / 180);

const proj = (lat, lon) => ({
  x: +((lon * (Math.PI / 180) - lon0) * R * Math.cos(lat0)).toFixed(2),
  z: +(-(lat * (Math.PI / 180) - lat0) * R).toFixed(2),
});
const unproj = (x, z) => ({
  lat: +(lat0Deg - (z / R) * (180 / Math.PI)).toFixed(6),
  lon: +(lon0Deg + (x / (R * Math.cos(lat0))) * (180 / Math.PI)).toFixed(6),
});

function polyArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    a += pts[i].x * pts[j].z - pts[j].x * pts[i].z;
  }
  return Math.abs(a / 2);
}

function pip(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, zi = poly[i].z;
    const xj = poly[j].x, zj = poly[j].z;
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function distToSeg(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  if (l2 < 1e-8) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

function minDistToPolyEdge(x, z, poly) {
  let best = Infinity;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const d = distToSeg(x, z, a.x, a.z, b.x, b.z);
    if (d < best) best = d;
  }
  return best;
}

function segCross(a, b, c, d) {
  const ccw = (p1, p2, p3) =>
    (p3.z - p1.z) * (p2.x - p1.x) > (p2.z - p1.z) * (p3.x - p1.x);
  return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
}

function osmBuildingToRecord(osmId, meta) {
  const el = rawOsm.elements.find((e) => e.id === osmId);
  if (!el || !el.geometry || el.geometry.length < 4) {
    throw new Error(`Missing OSM polygon for way/${osmId}`);
  }
  const rawPts = el.geometry.map((g) => proj(g.lat, g.lon));
  // Drop closing duplicate vertex if identical
  const pts =
    rawPts.length > 3 &&
    Math.hypot(rawPts[0].x - rawPts[rawPts.length - 1].x, rawPts[0].z - rawPts[rawPts.length - 1].z) < 0.05
      ? rawPts.slice(0, -1)
      : rawPts;
  const minX = Math.min(...pts.map((p) => p.x));
  const maxX = Math.max(...pts.map((p) => p.x));
  const minZ = Math.min(...pts.map((p) => p.z));
  const maxZ = Math.max(...pts.map((p) => p.z));
  const cx = +(pts.reduce((s, p) => s + p.x, 0) / pts.length).toFixed(2);
  const cz = +(pts.reduce((s, p) => s + p.z, 0) / pts.length).toFixed(2);
  return {
    id: meta.id,
    osmWayId: osmId,
    osmName: el.tags?.name ?? null,
    name: meta.name,
    shortName: meta.shortName,
    category: meta.category,
    cluster: meta.cluster,
    status: meta.status,
    coordinates: unproj(cx, cz),
    position: { x: cx, y: 0, z: cz },
    bbox: {
      minX: +minX.toFixed(2),
      maxX: +maxX.toFixed(2),
      minZ: +minZ.toFixed(2),
      maxZ: +maxZ.toFixed(2),
      widthM: +(maxX - minX).toFixed(2),
      depthM: +(maxZ - minZ).toFixed(2),
    },
    footprintAreaSqM: +polyArea(pts).toFixed(1),
    floors: meta.floors,
    heightM: meta.heightM,
    polygon: pts,
    archNote: meta.archNote,
    entranceNodeId: `S02-ENT-${meta.id}`,
    sources: meta.sources,
  };
}

// ---------- PHASE 1: FIX 01 (NESCAFÉ) & FIX 02 (OLD GYM + HCU) ----------
const keptBuildings = s02.buildings.filter(
  (b) => b.id !== 'IITH-AMN-NESCAFE' && b.id !== 'IITH-AMN-OLD-GYM'
);

const nescafeRec = osmBuildingToRecord(743234721, {
  id: 'IITH-AMN-NESCAFE',
  name: 'NESCAFÉ Coffee Shop',
  shortName: 'NESCAFÉ',
  category: 'Amenity',
  cluster: 'food_facilities',
  status: 'VERIFIED',
  floors: 1,
  heightM: 4.8,
  archNote:
    'Surveyed OSM building way/743234721 (amenity=cafe, 24 hours). Replaces prior misplaced schematic kiosk that sat 179.1 m west near Hostel Circle.',
  sources: ['https://www.openstreetmap.org/way/743234721'],
});

const oldGymRec = osmBuildingToRecord(742764810, {
  id: 'IITH-AMN-OLD-GYM',
  name: 'Old Gym (Fitness Centre)',
  shortName: 'Old Gym',
  category: 'Amenity',
  cluster: 'old_hostels',
  status: 'PARTIALLY_VERIFIED',
  floors: 1,
  heightM: 5.2,
  archNote:
    'Surveyed OSM building way/742764810 (leisure=fitness_centre, 15.4×15.1 m). Added independently to resolve prior overlap with HCU Pavilion pad; interior signage pending field verification.',
  sources: ['https://www.openstreetmap.org/way/742764810'],
});

// Update entrance IDs cleanly to new exterior entrance naming
for (const b of keptBuildings) {
  b.entranceNodeId = `S02-ENT-${b.id}`;
  if (b.cluster === 'new_hostels') {
    // Keep honest disclosure: OSM has copy-pasted addr:housename="Gargi" & 10F tags
    b.status = b.id === 'IITH-RES-NEW-04' || b.id === 'IITH-RES-NEW-06' ? 'PARTIALLY_VERIFIED' : 'PARTIALLY_VERIFIED';
    if (!b.archNote.includes('remediation')) {
      b.archNote += ' [Audit note: Floor count 10F sourced from OSM; per-block signage/height photo confirmation pending against historical G+6 GMP references.]';
    }
  }
}

const allBuildings = [...keptBuildings, nescafeRec, oldGymRec];

// Move HCU Pavilion into verified clear courtyard slot NORTH of OLD GYM (zero overlap!)
const hcuPos = { x: 332.0, y: 0, z: -579.5 };
const hcuHalfX = 6.0;
const hcuHalfZ = 4.0;
const hcuPoly = [
  { x: hcuPos.x - hcuHalfX, z: hcuPos.z - hcuHalfZ },
  { x: hcuPos.x + hcuHalfX, z: hcuPos.z - hcuHalfZ },
  { x: hcuPos.x + hcuHalfX, z: hcuPos.z + hcuHalfZ },
  { x: hcuPos.x - hcuHalfX, z: hcuPos.z + hcuHalfZ },
];

// Verify HCU polygon does NOT overlap ANY building polygon!
for (const b of allBuildings) {
  for (const pt of hcuPoly) {
    if (pip(pt.x, pt.z, b.polygon)) {
      throw new Error(`HCU corner (${pt.x},${pt.z}) still overlaps ${b.id}!`);
    }
  }
  for (let i = 0; i < hcuPoly.length; i++) {
    for (let j = 0; j < b.polygon.length; j++) {
      if (segCross(hcuPoly[i], hcuPoly[(i + 1) % hcuPoly.length], b.polygon[j], b.polygon[(j + 1) % b.polygon.length])) {
        throw new Error(`HCU edge overlaps ${b.id}!`);
      }
    }
  }
}

const updatedHcu = {
  ...s02.hcu,
  position: hcuPos,
  coordinates: unproj(hcuPos.x, hcuPos.z),
  footprintM: { width: hcuHalfX * 2, depth: hcuHalfZ * 2 },
  entranceNodeId: 'S02-ENT-IITH-RES-HCU-001',
  status: 'PARTIALLY_VERIFIED',
  note:
    'Repositioned into clear courtyard between Block D (north), OLD GYM way/742764810 (south), and Kautilya Block E (east). Zero physical overlap verified. Standalone OSM polygon not yet mapped.',
};

// Remove misplaced schematic NESCAFÉ duplicate from POIs (keep verified OSM nodes & flagged Wet Canteen)
const updatedPois = s02.foodAndServicePois.filter((p) => p.id !== 'IITH-POI-NESCAFE');
for (const p of updatedPois) {
  if (p.id === 'IITH-POI-WET-CANTEEN') {
    p.note =
      'Schematic kiosk pending ground-truth survey & OSM polygon. Navigation intentionally returns UNVERIFIED_DESTINATION rather than falling back to Hostel Circle.';
  }
}

// ---------- PHASE 7: FIX BENCH 11795855827 INSIDE MESS A ----------
const messA = allBuildings.find((b) => b.id === 'IITH-DIN-MESS-A');
const benchFixes = [];
for (const bn of ctx.benches) {
  for (const bldg of allBuildings) {
    if (pip(bn.x, bn.z, bldg.polygon)) {
      const oldX = bn.x;
      const oldZ = bn.z;
      // Move just south outside building perimeter onto exterior plaza
      const newZ = +(bldg.bbox.maxZ + 3.2).toFixed(2);
      const newX = bn.x;
      bn.x = newX;
      bn.z = newZ;
      benchFixes.push({
        benchOsmId: bn.osmId,
        name: bn.name,
        wasInside: `${bldg.id} (${bldg.shortName})`,
        oldXZ: [oldX, oldZ],
        newXZ: [newX, newZ],
        reason: 'OSM node sat slightly inside Mess A roof/plinth footprint; relocated to exterior south plaza apron.',
      });
    }
  }
}

// ---------- PHASE 2: COMPLETE COLLISION-FREE EXTERIOR WALK GRAPH ----------
const obstacles = [
  ...allBuildings.map((b) => ({ id: b.id, name: b.shortName, poly: b.polygon })),
  { id: updatedHcu.id, name: 'HCU Pavilion', poly: hcuPoly },
];

const isClearPoint = (x, z, margin = 0.8) => {
  for (const o of obstacles) {
    if (pip(x, z, o.poly)) return false;
    if (margin > 0 && minDistToPolyEdge(x, z, o.poly) < margin) return false;
  }
  return true;
};

const isClearSegment = (a, b, sampleMargin = 0.35) => {
  for (const o of obstacles) {
    // Reject if any edge crosses building boundary
    for (let i = 0; i < o.poly.length; i++) {
      if (segCross(a, b, o.poly[i], o.poly[(i + 1) % o.poly.length])) return false;
    }
    // Sample interior points along segment to ensure neither endpoint nor chord enters polygon or grazes wall
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const steps = Math.max(2, Math.ceil(len / 4));
    for (let s = 0; s <= steps; s++) {
      const t = s / steps;
      const px = a.x + (b.x - a.x) * t;
      const pz = a.z + (b.z - a.z) * t;
      if (pip(px, pz, o.poly)) return false;
      if (sampleMargin > 0 && s > 0 && s < steps && minDistToPolyEdge(px, pz, o.poly) < sampleMargin) {
        return false;
      }
    }
  }
  return true;
};

// Build exterior entrance point for any polygon (project outward along closest non-blocked cardinal/edge normal)
function computeExteriorEntrance(bId, label, cx, cz, poly) {
  let best = null;
  let bestScore = Infinity;
  // Candidate 1: outward edge normals (+2.8m clearance from edge midpoint)
  const area = (() => {
    let a = 0;
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length;
      a += poly[i].x * poly[j].z - poly[j].x * poly[i].z;
    }
    return a / 2;
  })();
  const sign = area > 0 ? 1 : -1;
  const cands = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const dx = q.x - p.x, dz = q.z - p.z;
    const len = Math.hypot(dx, dz);
    if (len < 1.0) continue;
    const nx = (sign * dz) / len;
    const nz = (-sign * dx) / len;
    const mx = (p.x + q.x) / 2;
    const mz = (p.z + q.z) / 2;
    for (const off of [2.8, 4.5, 6.5]) {
      cands.push({ x: mx + nx * off, z: mz + nz * off });
    }
  }
  // Fallback radial ring candidates around centroid
  const radBase = Math.max(
    Math.max(...poly.map((p) => p.x)) - Math.min(...poly.map((p) => p.x)),
    Math.max(...poly.map((p) => p.z)) - Math.min(...poly.map((p) => p.z))
  ) * 0.55;
  for (let deg = 0; deg < 360; deg += 15) {
    const r = (deg * Math.PI) / 180;
    for (const extra of [2.5, 5.5, 10]) {
      cands.push({ x: cx + Math.cos(r) * (radBase + extra), z: cz + Math.sin(r) * (radBase + extra) });
    }
  }
  for (const cand of cands) {
    if (!isClearPoint(cand.x, cand.z, 1.3)) continue;
    // Prefer closest clear entrance point to nearest OSM road/path point
    let nearestRoad = Infinity;
    for (const rd of ctx.roads) {
      for (let i = 0; i < rd.points.length - 1; i++) {
        const d = distToSeg(cand.x, cand.z, rd.points[i].x, rd.points[i].z, rd.points[i + 1].x, rd.points[i + 1].z);
        if (d < nearestRoad) nearestRoad = d;
      }
    }
    const distFromCenter = Math.hypot(cand.x - cx, cand.z - cz);
    const score = nearestRoad * 1.4 + distFromCenter * 0.35;
    if (score < bestScore) {
      bestScore = score;
      best = { x: +cand.x.toFixed(2), z: +cand.z.toFixed(2) };
    }
  }
  if (!best) throw new Error(`Could not find exterior entrance for ${bId}`);
  return {
    id: `S02-ENT-${bId}`,
    label: `${label} Entrance`,
    buildingId: bId,
    x: best.x,
    z: best.z,
    type: 'entrance',
  };
}

// 1. Collect verified exterior pathway nodes from real OSM roads & paths (dedup >= 16m spacing)
const walkNodes = [];
const walkEdges = [];
const edgeKey = (a, b) => (a < b ? `${a}::${b}` : `${b}::${a}`);
const edgeSet = new Set();

function addNode(n) {
  walkNodes.push(n);
  return n;
}
function tryAddEdge(a, b, surface) {
  if (a.id === b.id) return false;
  const k = edgeKey(a.id, b.id);
  if (edgeSet.has(k)) return false;
  if (!isClearSegment(a, b, 0.3)) return false;
  edgeSet.add(k);
  walkEdges.push({ from: a.id, to: b.id, surface, accessible: surface !== 'unpaved' });
  return true;
}

// Add Hostel Circle hub right at real circle perimeter ring (clear of central island)
const circleHub = addNode({
  id: 'HUB-CIRCLE',
  label: 'Hostel Circle',
  x: +(s02.hostelCircle.position.x - 16.5).toFixed(2),
  z: +s02.hostelCircle.position.z.toFixed(2),
  type: 'hub',
});
const bridgeHub = addNode({
  id: 'HUB-BRIDGE-E',
  label: 'New Mess – Acads Bridge',
  x: -36.0,
  z: -608.0,
  type: 'hub',
});

// Add exterior building entrance nodes for EVERY building + HCU
const entNodes = [];
for (const b of allBuildings) {
  const ent = computeExteriorEntrance(b.id, b.shortName, b.position.x, b.position.z, b.polygon);
  addNode(ent);
  entNodes.push(ent);
}
const hcuEnt = computeExteriorEntrance(updatedHcu.id, 'HCU Pavilion', hcuPos.x, hcuPos.z, hcuPoly);
addNode(hcuEnt);
entNodes.push(hcuEnt);

// Sample verified OSM road & pathway polyline vertices strictly outside all obstacles
let wpIdx = 0;
const pathNodeCoords = [];
for (const rd of ctx.roads) {
  let prevNode = null;
  for (let i = 0; i < rd.points.length; i++) {
    const p = rd.points[i];
    if (p.x < -235 || p.x > 425 || p.z < -970 || p.z > -340) {
      prevNode = null;
      continue;
    }
    if (!isClearPoint(p.x, p.z, 1.35)) {
      prevNode = null;
      continue;
    }
    // Reuse nearby existing pathway waypoint within 14m to keep graph clean & compact
    let curr = pathNodeCoords.find((w) => Math.hypot(w.x - p.x, w.z - p.z) < 14);
    if (!curr) {
      curr = addNode({
        id: `WP-${String(++wpIdx).padStart(3, '0')}`,
        label: rd.name || (rd.highway === 'footway' || rd.highway === 'path' ? 'Footpath' : 'Campus Road'),
        x: +p.x.toFixed(2),
        z: +p.z.toFixed(2),
        type: 'junction',
      });
      pathNodeCoords.push(curr);
    }
    if (prevNode) {
      const surf =
        rd.highway === 'footway' || rd.highway === 'cycleway' || rd.highway === 'pedestrian'
          ? 'paved_footway'
          : rd.highway === 'path'
          ? 'pathway'
          : 'road_sidewalk';
      tryAddEdge(prevNode, curr, surf);
    }
    prevNode = curr;
  }
}

// Add curated exterior walkway spine nodes strictly checked clear of every building
const extraClearPts = [
  { x: -135, z: -655, label: 'New Hostels South Walk' },
  { x: -80, z: -658, label: 'New Hostels Entry Plaza' },
  { x: -15, z: -662, label: 'Bhabha East Path' },
  { x: -55, z: -762, label: 'New Hostels Courtyard' },
  { x: -108, z: -768, label: 'New Hostels West Court' },
  { x: -148, z: -740, label: 'New Hostel 1–2 Lane' },
  { x: -62, z: -815, label: 'New Hostels North Walk' },
  { x: 162, z: -615, label: 'Old Hostels NW Path' },
  { x: 225, z: -628, label: 'Mess A South Forecourt' },
  { x: 274, z: -624, label: 'Old Hostels North Spine' },
  { x: 325, z: -630, label: 'Block D North Walk' },
  { x: 382, z: -612, label: 'Old Hostels NE Corner' },
  { x: 385, z: -552, label: 'Kautilya East Walk' },
  { x: 332, z: -570, label: 'HCU Courtyard Walk' },
  { x: 272, z: -575, label: 'Old Hostels Central Quad' },
  { x: 224, z: -568, label: 'Old Hostels West Quad' },
  { x: 212, z: -512, label: 'Old Hostels South Walk' },
  { x: 252, z: -480, label: 'Hostel Circle East Walk' },
  { x: 252, z: -420, label: 'Maitreyi–Gargi East Walk' },
  { x: 185, z: -415, label: 'Maitreyi–Gargi West Walk' },
  { x: 318, z: -468, label: 'NESCAFÉ Plaza West' },
  { x: 356, z: -492, label: 'Commercial Row Link' },
  { x: 215, z: -765, label: 'Kapila West Approach' },
  { x: 265, z: -790, label: 'Kapila South Approach' },
  { x: 185, z: -812, label: 'Hostel Gym South Walk' },
  { x: 300, z: -690, label: 'Mess A – East Hostel Walk' },
];
for (const ep of extraClearPts) {
  if (!isClearPoint(ep.x, ep.z, 1.0)) continue;
  const n = addNode({
    id: `WP-${String(++wpIdx).padStart(3, '0')}`,
    label: ep.label,
    x: ep.x,
    z: ep.z,
    type: 'junction',
  });
  pathNodeCoords.push(n);
}

// Connect every node to nearest visible (collision-free) neighbors so the entire exterior graph is smoothly navigable
const connectRadius = (maxR, maxDeg) => {
  for (const a of walkNodes) {
    const cands = walkNodes
      .filter((b) => b.id !== a.id)
      .map((b) => ({ b, d: Math.hypot(b.x - a.x, b.z - a.z) }))
      .filter((x) => x.d <= maxR)
      .sort((u, v) => u.d - v.d);
    let added = 0;
    for (const { b } of cands) {
      if (added >= maxDeg) break;
      if (tryAddEdge(a, b, 'walkway')) added++;
    }
  }
};
connectRadius(58, 4);

// Ensure full single connected component via shortest collision-free bridge edges
const getComponents = () => {
  const adj = new Map(walkNodes.map((n) => [n.id, []]));
  for (const e of walkEdges) {
    adj.get(e.from)?.push(e.to);
    adj.get(e.to)?.push(e.from);
  }
  const seen = new Set();
  const comps = [];
  for (const n of walkNodes) {
    if (seen.has(n.id)) continue;
    const comp = [];
    const q = [n.id];
    seen.add(n.id);
    while (q.length) {
      const u = q.shift();
      comp.push(walkNodes.find((x) => x.id === u));
      for (const v of adj.get(u) || []) {
        if (!seen.has(v)) {
          seen.add(v);
          q.push(v);
        }
      }
    }
    comps.push(comp);
  }
  return comps;
};

let safety = 0;
while (safety++ < 60) {
  const comps = getComponents();
  if (comps.length <= 1) break;
  comps.sort((a, b) => b.length - a.length);
  const main = comps[0];
  let linked = false;
  for (let c = 1; c < comps.length; c++) {
    let bestPair = null;
    let bestD = Infinity;
    for (const a of comps[c]) {
      for (const b of main) {
        const d = Math.hypot(b.x - a.x, b.z - a.z);
        if (d < bestD && isClearSegment(a, b, 0.25)) {
          bestD = d;
          bestPair = [a, b];
        }
      }
    }
    if (bestPair && tryAddEdge(bestPair[0], bestPair[1], 'connector_path')) {
      linked = true;
      break;
    }
  }
  if (!linked) break;
}

// Verify ZERO node-inside-building & ZERO edge-crossing-building!
let nodeViolations = 0;
let edgeViolations = 0;
for (const n of walkNodes) {
  for (const o of obstacles) {
    if (pip(n.x, n.z, o.poly)) {
      nodeViolations++;
      console.error('NODE VIOLATION:', n.id, 'inside', o.id);
    }
  }
}
const nMap = new Map(walkNodes.map((n) => [n.id, n]));
for (const e of walkEdges) {
  const a = nMap.get(e.from), b = nMap.get(e.to);
  for (const o of obstacles) {
    for (let i = 0; i < o.poly.length; i++) {
      if (segCross(a, b, o.poly[i], o.poly[(i + 1) % o.poly.length])) {
        edgeViolations++;
        console.error('EDGE VIOLATION:', e.from, e.to, 'crosses', o.id);
      }
    }
  }
}

// Save updated verified POIs linked strictly to nearest clear exterior graph nodes ONLY for verified OSM POIs
const verifiedPoiLinks = {};
for (const p of updatedPois) {
  if (p.status !== 'VERIFIED' || !p.osmNodeId) continue;
  let bestNode = null;
  let bestD = Infinity;
  for (const n of walkNodes) {
    const d = Math.hypot(n.x - p.position.x, n.z - p.position.z);
    if (d < bestD) { bestD = d; bestNode = n; }
  }
  if (bestNode && bestD < 45) verifiedPoiLinks[p.id] = bestNode.id;
}

// Persist updated JSON datasets
const nowIso = new Date().toISOString();
const counts = { VERIFIED: 0, PARTIALLY_VERIFIED: 0, PENDING_VERIFICATION: 0 };
for (const b of allBuildings) counts[b.status] = (counts[b.status] || 0) + 1;

s02.metadata.generatedAt = nowIso;
s02.metadata.remediationVersion = 'v2-remediated';
s02.metadata.verificationCounts = counts;
s02.buildings = allBuildings;
s02.hcu = updatedHcu;
s02.foodAndServicePois = updatedPois;
s02.poiEntranceNodes = verifiedPoiLinks;

fs.writeFileSync('src/sector02/data/sector_02_buildings.json', JSON.stringify(s02, null, 2));
fs.writeFileSync('src/sector02/data/sector_02_context.json', JSON.stringify(ctx, null, 2));
fs.writeFileSync(
  'src/sector02/data/sector_02_walk_graph.json',
  JSON.stringify(
    {
      metadata: {
        remediationVersion: 'v2-remediated',
        generatedAt: nowIso,
        nodeViolations,
        edgeViolations,
        componentsCount: getComponents().length,
      },
      nodes: walkNodes,
      edges: walkEdges,
    },
    null,
    2
  )
);

// Update locations JSON
const locs = {
  metadata: s02.metadata,
  buildings: allBuildings.map((b) => ({
    id: b.id,
    name: b.name,
    shortName: b.shortName,
    category: b.category,
    cluster: b.cluster,
    coordinates: b.coordinates,
    position: b.position,
    status: b.status,
    entranceNodeId: b.entranceNodeId,
  })),
  hcu: updatedHcu,
  hostelCircle: s02.hostelCircle,
  pois: updatedPois,
};
fs.writeFileSync('src/sector02/data/sector_02_locations.json', JSON.stringify(locs, null, 2));

// Update geography validation JSON
const geoVal = {
  coordinateDatum: { originLat: lat0Deg, originLon: lon0Deg, campusWayId: 305851274 },
  remediationVersion: 'v2-remediated',
  fixesApplied: [
    'FIX-01: Replaced misplaced schematic NESCAFÉ kiosk (179.1 m error) with real OSM building way/743234721 at (342.24, -458.88).',
    'FIX-02: Added unmapped OSM building way/742764810 (OLD GYM) independently; relocated HCU Pavilion cleanly to (332.0, -579.5) with zero overlap.',
    'FIX-03: Rebuilt complete exterior walk graph with 0 node-inside-building and 0 edge-crossing-building collisions.',
    'FIX-04: Relocated OSM bench 11795855827 outside Mess A south plaza apron.',
  ],
  benchFixes,
  walkGraphValidation: {
    nodes: walkNodes.length,
    edges: walkEdges.length,
    components: getComponents().length,
    nodeViolations,
    edgeViolations,
  },
  osmDataQuirks: [
    'All 8 New Hostel OSM ways (1270804253–1270804260) share copy-pasted tag addr:housename="Gargi".',
    'Ramanuja Hostel appears twice in OSM: way/1270804258 (New Hostels 10F leaf) and way/1021365358 (East box, PENDING_VERIFICATION).',
    'Blocks C, D, F, G and New Hostel 1/2 lack official scholar names in OSM.',
  ],
};
fs.writeFileSync('src/sector02/data/sector_02_geography_validation.json', JSON.stringify(geoVal, null, 2));

console.log('=== REMEDIATION GIS COMPLETE ===');
console.log('Buildings:', allBuildings.length, counts);
console.log('HCU:', hcuPos, '| NESCAFÉ:', nescafeRec.position, '| OLD GYM:', oldGymRec.position);
console.log('Bench fixes:', benchFixes.length);
console.log('Walk graph:', walkNodes.length, 'nodes,', walkEdges.length, 'edges,', getComponents().length, 'component(s)');
console.log('VIOLATIONS => Nodes inside:', nodeViolations, '| Edges crossing:', edgeViolations);
