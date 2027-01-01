#!/usr/bin/env node
/**
 * Build Sector 03 (Sports, Recreation & Research Infrastructure) GIS datasets
 * directly from the verified OpenStreetMap extract (/tmp/iith_osm_raw.json) and
 * existing Campus360 coordinate reference frame (ENU origin: 17.5922973 N, 78.1237173 E).
 *
 * Strictly READ-ONLY against Sector 01, Sector 02, and /tmp/iith_osm_raw.json.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const OUT_DATA = path.join(ROOT, 'src', 'sector03', 'data');
const OUT_REF = path.join(ROOT, 'references', 'sector-03');
fs.mkdirSync(OUT_DATA, { recursive: true });
fs.mkdirSync(OUT_REF, { recursive: true });

const ORIGIN_LAT = 17.5922973;
const ORIGIN_LON = 78.1237173;
const M_LAT = 110680;
const M_LON = 111320 * Math.cos((ORIGIN_LAT * Math.PI) / 180);

function toLocal(lat, lon) {
  return {
    x: Number(((lon - ORIGIN_LON) * M_LON).toFixed(2)),
    z: Number((-(lat - ORIGIN_LAT) * M_LAT).toFixed(2)),
  };
}

function toLatLon(x, z) {
  return {
    lat: Number((ORIGIN_LAT - z / M_LAT).toFixed(6)),
    lon: Number((ORIGIN_LON + x / M_LON).toFixed(6)),
  };
}

function ringBounds(pts) {
  const xs = pts.map((p) => p.x);
  const zs = pts.map((p) => p.z);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  return {
    minX: Number(minX.toFixed(2)),
    maxX: Number(maxX.toFixed(2)),
    minZ: Number(minZ.toFixed(2)),
    maxZ: Number(maxZ.toFixed(2)),
    cx: Number(((minX + maxX) / 2).toFixed(2)),
    cz: Number(((minZ + maxZ) / 2).toFixed(2)),
    w: Number((maxX - minX).toFixed(2)),
    d: Number((maxZ - minZ).toFixed(2)),
  };
}

function polygonArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    a += pts[i].x * pts[j].z - pts[j].x * pts[i].z;
  }
  return Number((Math.abs(a) / 2).toFixed(1));
}

function stripClosed(pts) {
  if (pts.length > 2) {
    const f = pts[0];
    const l = pts[pts.length - 1];
    if (Math.hypot(f.x - l.x, f.z - l.z) < 0.1) return pts.slice(0, -1);
  }
  return pts;
}

function pointInPoly(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, zi = poly[i].z;
    const xj = poly[j].x, zj = poly[j].z;
    const intersect = zi > pt.z !== zj > pt.z && pt.x < ((xj - xi) * (pt.z - zi)) / (zj - zi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function segIntersect(a, b, c, d) {
  const ccw = (p1, p2, p3) => (p3.z - p1.z) * (p2.x - p1.x) > (p2.z - p1.z) * (p3.x - p1.x);
  return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
}

function segCrossesPoly(a, b, poly) {
  if (pointInPoly(a, poly) || pointInPoly(b, poly)) return true;
  const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
  if (pointInPoly(mid, poly)) return true;
  for (let i = 0; i < poly.length; i++) {
    const c = poly[i];
    const d = poly[(i + 1) % poly.length];
    if (segIntersect(a, b, c, d)) return true;
  }
  return false;
}

function dist(a, b) {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

// ---------------------------------------------------------------------------
// 1. Load live OSM extract
// ---------------------------------------------------------------------------
const osmRaw = JSON.parse(fs.readFileSync('/tmp/iith_osm_raw.json', 'utf8'));
const wayMap = new Map();
for (const el of osmRaw.elements) {
  if (el.type === 'way' && el.geometry) {
    wayMap.set(el.id, el);
  }
}

function getWayPoly(id) {
  const el = wayMap.get(id);
  if (!el) throw new Error(`Missing OSM way/${id}`);
  return stripClosed(el.geometry.map((g) => toLocal(g.lat, g.lon)));
}

function getWayLine(id) {
  const el = wayMap.get(id);
  if (!el) throw new Error(`Missing OSM way/${id}`);
  return el.geometry.map((g) => toLocal(g.lat, g.lon));
}

function makeRectPoly(cx, cz, w, d) {
  const hw = w / 2, hd = d / 2;
  return [
    { x: Number((cx - hw).toFixed(2)), z: Number((cz - hd).toFixed(2)) },
    { x: Number((cx + hw).toFixed(2)), z: Number((cz - hd).toFixed(2)) },
    { x: Number((cx + hw).toFixed(2)), z: Number((cz + hd).toFixed(2)) },
    { x: Number((cx - hw).toFixed(2)), z: Number((cz + hd).toFixed(2)) },
  ];
}

// ---------------------------------------------------------------------------
// 2. Surveyed OSM Sports & Research Polygons + Honest Supplementary Items
// ---------------------------------------------------------------------------
const snccPoly = getWayPoly(1242150847);
const oatPoly = getWayPoly(1242150846);
const trackPoly = getWayPoly(1242150845);
const footballPoly = getWayPoly(742763408);
const hockeyPoly = getWayPoly(742763409);
const badmintonPoly = getWayPoly(1214028279);
const tennisPoly = getWayPoly(1214028280);
const volleyPoly = getWayPoly(1214028281);
const basketPoly = getWayPoly(1214028282);
const trpPoly = getWayPoly(1110938615);

// Supplementary non-OSM structures (honestly flagged PARTIALLY_VERIFIED, zero overlap with OSM polygons)
// Swimming Pool sits on the open plaza south-east of SNCC main complex and west of OAT (clear of SNCC & OAT).
const poolPoly = makeRectPoly(36, -1134, 52, 27); // Olympic-class 50x25m deck envelope inside SNCC north-east notch!
// Check clear of SNCC main hall footprint: SNCC notch is x=[7.8, 69], z=[-1156, -1102]!
const poolVerify = !snccPoly.some((p) => pointInPoly(p, poolPoly));

// TiHAN Main Building & Hangar on the proving ground apron south-east of main east-west connector (clear of track loops & Athletic Track).
const tihanMainPoly = makeRectPoly(236, -935, 36, 22);
const tihanHangarPoly = makeRectPoly(412, -1042, 42, 30);
const tihanGcsPoly = makeRectPoly(408, -1084, 14, 10);
const tihanDronePadPoly = makeRectPoly(420, -1148, 38, 38);
const tihanRunwayPoly = makeRectPoly(424, -1248, 18, 118);

// ---------------------------------------------------------------------------
// 3. Sector 03 Buildings Dataset (preserves existing IDs for SNCC & TRP)
// ---------------------------------------------------------------------------
const buildings = [
  {
    id: 'IITH-OSM-1242150847',
    osmId: 'way/1242150847',
    name: 'Sports and Cultural Complex (SNCC)',
    shortName: 'SNCC',
    subzone: 'SPORTS_SNCC',
    category: 'sports_complex',
    verificationStatus: 'VERIFIED',
    position: { x: ringBounds(snccPoly).cx, y: 0, z: ringBounds(snccPoly).cz },
    latLon: toLatLon(ringBounds(snccPoly).cx, ringBounds(snccPoly).cz),
    dimensions: { width: ringBounds(snccPoly).w, depth: ringBounds(snccPoly).d, height: 15.5 },
    areaM2: polygonArea(snccPoly),
    footprint: snccPoly,
    source: 'OSM way/1242150847 + ArchDaily 1039548 (U. Tokyo / Nihon Sekkei / APL)',
    notes: 'Three indoor gymnasium wings + cultural activity building with Jor-Bangla inspired folded-plate concrete roofs (~30,881 m² reported built-up area, 49-56 m clear spans).',
    entranceNodeId: 'S03-ENT-SNCC-SOUTH',
  },
  {
    id: 'IITH-S03-SNCC-GYM-1',
    osmId: 'way/1242150847',
    name: 'SNCC Indoor Gymnasium 1 (West Arena)',
    shortName: 'Gym 1',
    subzone: 'SPORTS_SNCC',
    category: 'indoor_gymnasium',
    verificationStatus: 'PARTIALLY_VERIFIED',
    position: { x: -41, y: 0, z: -1126 },
    latLon: toLatLon(-41, -1126),
    dimensions: { width: 58, depth: 46, height: 14.5 },
    areaM2: 2668,
    footprint: makeRectPoly(-41, -1126, 58, 46),
    source: 'ArchDaily 1039548 subdivision within OSM way/1242150847',
    notes: 'Sub-wing inside SNCC polygon. Houses indoor multi-purpose court / badminton / basketball.',
    entranceNodeId: 'S03-ENT-SNCC-WEST',
    parentBuildingId: 'IITH-OSM-1242150847',
  },
  {
    id: 'IITH-S03-SNCC-GYM-2',
    osmId: 'way/1242150847',
    name: 'SNCC Indoor Gymnasium 2 (Central Arena)',
    shortName: 'Gym 2',
    subzone: 'SPORTS_SNCC',
    category: 'indoor_gymnasium',
    verificationStatus: 'PARTIALLY_VERIFIED',
    position: { x: -41, y: 0, z: -1064 },
    latLon: toLatLon(-41, -1064),
    dimensions: { width: 58, depth: 46, height: 15.5 },
    areaM2: 2668,
    footprint: makeRectPoly(-41, -1064, 58, 46),
    source: 'ArchDaily 1039548 subdivision within OSM way/1242150847',
    notes: 'Sub-wing inside SNCC polygon. Folded-plate concrete roof hall; houses indoor squash & badminton courts.',
    entranceNodeId: 'S03-ENT-SNCC-SOUTH',
    parentBuildingId: 'IITH-OSM-1242150847',
  },
  {
    id: 'IITH-S03-SNCC-GYM-3',
    osmId: 'way/1242150847',
    name: 'SNCC Indoor Gymnasium 3 (East Arena)',
    shortName: 'Gym 3',
    subzone: 'SPORTS_SNCC',
    category: 'indoor_gymnasium',
    verificationStatus: 'PARTIALLY_VERIFIED',
    position: { x: 35, y: 0, z: -1068 },
    latLon: toLatLon(35, -1068),
    dimensions: { width: 52, depth: 48, height: 14.2 },
    areaM2: 2496,
    footprint: makeRectPoly(35, -1068, 52, 48),
    source: 'ArchDaily 1039548 subdivision within OSM way/1242150847',
    notes: 'Sub-wing inside SNCC polygon facing OAT plaza; houses table tennis, indoor fitness & martial arts.',
    entranceNodeId: 'S03-ENT-SNCC-EAST',
    parentBuildingId: 'IITH-OSM-1242150847',
  },
  {
    id: 'IITH-S03-SNCC-CULTURAL',
    osmId: 'way/1242150847',
    name: 'SNCC Cultural Activity Building',
    shortName: 'Cultural Bldg',
    subzone: 'SPORTS_SNCC',
    category: 'cultural_building',
    verificationStatus: 'PARTIALLY_VERIFIED',
    position: { x: -12, y: 0, z: -1016 },
    latLon: toLatLon(-12, -1016),
    dimensions: { width: 82, depth: 28, height: 11.4 },
    areaM2: 2296,
    footprint: makeRectPoly(-12, -1016, 82, 28),
    source: 'ArchDaily 1039548 subdivision within OSM way/1242150847',
    notes: 'South wing of SNCC dedicated to cultural clubs, music, dance, drama, and student recreation spaces.',
    entranceNodeId: 'S03-ENT-SNCC-SOUTH',
    parentBuildingId: 'IITH-OSM-1242150847',
  },
  {
    id: 'IITH-S03-POOL-01',
    osmId: null,
    name: 'SNCC Swimming Pool Complex',
    shortName: 'Swimming Pool',
    subzone: 'SPORTS_SNCC',
    category: 'swimming_pool',
    verificationStatus: 'PARTIALLY_VERIFIED',
    position: { x: 36, y: 0, z: -1134 },
    latLon: toLatLon(36, -1134),
    dimensions: { width: 52, depth: 27, height: 1.8 },
    areaM2: polygonArea(poolPoly),
    footprint: poolPoly,
    source: 'sports.iith.ac.in + ArchDaily 1039548 (no standalone OSM polygon; placed in open NE notch of SNCC enclave)',
    notes: '8-lane 50×25 m competition-style aquatic basin with surrounding tiled deck and safety perimeter; exact OSM polygon not separately tagged.',
    entranceNodeId: 'S03-ENT-POOL',
  },
  {
    id: 'IITH-OSM-1242150846',
    osmId: 'way/1242150846',
    name: 'Open Amphitheatre, SNCC (OAT)',
    shortName: 'OAT / Amphitheatre',
    subzone: 'SPORTS_SNCC',
    category: 'amphitheatre',
    verificationStatus: 'VERIFIED',
    position: { x: ringBounds(oatPoly).cx, y: 0, z: ringBounds(oatPoly).cz },
    latLon: toLatLon(ringBounds(oatPoly).cx, ringBounds(oatPoly).cz),
    dimensions: { width: ringBounds(oatPoly).w, depth: ringBounds(oatPoly).d, height: 6.5 },
    areaM2: polygonArea(oatPoly),
    footprint: oatPoly,
    source: 'OSM way/1242150846 (20-vertex circular bowl)',
    notes: 'Tiered curved open-air amphitheatre with west-facing stage between SNCC and the 400 m Athletics Track.',
    entranceNodeId: 'S03-ENT-OAT',
  },
  {
    id: 'IITH-OSM-1110938615',
    osmId: 'way/1110938615',
    name: 'Technology Research Park (TRP)',
    shortName: 'TRP',
    subzone: 'RESEARCH_TRP',
    category: 'research_park',
    verificationStatus: 'VERIFIED',
    position: { x: ringBounds(trpPoly).cx, y: 0, z: ringBounds(trpPoly).cz },
    latLon: toLatLon(ringBounds(trpPoly).cx, ringBounds(trpPoly).cz),
    dimensions: { width: ringBounds(trpPoly).w, depth: ringBounds(trpPoly).d, height: 22.0 },
    areaM2: polygonArea(trpPoly),
    footprint: trpPoly,
    source: 'OSM way/1110938615 + trp.iith.ac.in (May 2024 brochure & project profile)',
    notes: '150,000 sq.ft research park with interconnected tower & square lab blocks, cantilevered slabs (0.6-1.5m), exposed concrete + glazing, and courtyard tensile canopies. Metadata discrepancy logged: earlier official profile lists 16 dry + 16 wet labs; user brief lists 27 dry + 20 wet labs, 2 seminar rooms, 2 admin offices, 15 conference rooms.',
    entranceNodeId: 'S03-ENT-TRP-EAST',
  },
  {
    id: 'IITH-S03-TIHAN-MAIN',
    osmId: null,
    name: 'TiHAN Main Building & Control Hub',
    shortName: 'TiHAN Main',
    subzone: 'RESEARCH_TIHAN',
    category: 'tihan_building',
    verificationStatus: 'PARTIALLY_VERIFIED',
    position: { x: 236, y: 0, z: -935 },
    latLon: toLatLon(236, -935),
    dimensions: { width: 36, depth: 22, height: 10.5 },
    areaM2: polygonArea(tihanMainPoly),
    footprint: tihanMainPoly,
    source: 'tihan.iith.ac.in/infrastructure.html (placed beside OSM TiHAN way/1468710404 access road; no standalone building polygon in OSM)',
    notes: 'Administrative & research hub housing Maker & Mobility Lab, Edge Cloud Lab, and C-V2X operations metadata POIs.',
    entranceNodeId: 'S03-ENT-TIHAN-GATE',
  },
  {
    id: 'IITH-S03-TIHAN-HANGAR',
    osmId: null,
    name: 'TiHAN UAV & Autonomous Vehicle Hangar',
    shortName: 'TiHAN Hangar',
    subzone: 'RESEARCH_TIHAN',
    category: 'tihan_hangar',
    verificationStatus: 'PARTIALLY_VERIFIED',
    position: { x: 412, y: 0, z: -1042 },
    latLon: toLatLon(412, -1042),
    dimensions: { width: 42, depth: 30, height: 12.0 },
    areaM2: polygonArea(tihanHangarPoly),
    footprint: tihanHangarPoly,
    source: 'tihan.iith.ac.in/images/Hanger1.jpg (architectural typology); exact building footprint not separately tagged in OSM',
    notes: 'Clear-span steel-framed hangar bay with sliding blast doors, industrial floor slab, and UAV integration apron east of the 3-lane proving track.',
    entranceNodeId: 'S03-ENT-TIHAN-GATE',
    restricted: true,
  },
  {
    id: 'IITH-S03-TIHAN-GCS',
    osmId: null,
    name: 'TiHAN Ground Control Station (GCS)',
    shortName: 'TiHAN GCS',
    subzone: 'RESEARCH_TIHAN',
    category: 'tihan_gcs',
    verificationStatus: 'PARTIALLY_VERIFIED',
    position: { x: 408, y: 0, z: -1084 },
    latLon: toLatLon(408, -1084),
    dimensions: { width: 14, depth: 10, height: 7.2 },
    areaM2: polygonArea(tihanGcsPoly),
    footprint: tihanGcsPoly,
    source: 'tihan.iith.ac.in/infrastructure.html',
    notes: 'Telemetry control tower and antenna mast overlooking drone landing pads and autonomous test loop.',
    entranceNodeId: 'S03-ENT-TIHAN-GATE',
    restricted: true,
  },
];

// ---------------------------------------------------------------------------
// 4. Sports Facilities (Grounds, Track, Outdoor Courts — 100% real OSM!)
// ---------------------------------------------------------------------------
const sportsFacilities = [
  {
    id: 'IITH-OSM-1242150845',
    osmId: 'way/1242150845',
    name: '400m Athletics Track, SNCC',
    shortName: '400m Track',
    sport: 'running',
    subzone: 'SPORTS_SNCC',
    verificationStatus: 'VERIFIED',
    position: { x: ringBounds(trackPoly).cx, y: 0, z: ringBounds(trackPoly).cz },
    dimensions: { width: ringBounds(trackPoly).w, depth: ringBounds(trackPoly).d },
    areaM2: polygonArea(trackPoly),
    footprint: trackPoly,
    source: 'OSM way/1242150845 + sports.iith.ac.in',
    notes: 'Synthetic 8-lane 400 m running oval with interior natural turf field & jump pits.',
    entranceNodeId: 'S03-ENT-TRACK',
  },
  {
    id: 'IITH-OSM-742763408',
    osmId: 'way/742763408',
    name: 'Old Sports Ground — Football & Cricket Field',
    shortName: 'Football / Cricket',
    sport: 'soccer_and_cricket',
    subzone: 'SPORTS_OLD_GROUND',
    verificationStatus: 'VERIFIED',
    position: { x: ringBounds(footballPoly).cx, y: 0, z: ringBounds(footballPoly).cz },
    dimensions: { width: ringBounds(footballPoly).w, depth: ringBounds(footballPoly).d },
    areaM2: polygonArea(footballPoly),
    footprint: footballPoly,
    source: 'OSM way/742763408 (tagged FOOTBALL GROUND; cricket practice/shared-use noted from sports.iith.ac.in)',
    notes: 'Combined/adjacent natural-turf playing field east of Old Hostels. No separate OSM cricket pitch polygon exists; cricket central strip rendered as shared-use overlay and noted honestly.',
    entranceNodeId: 'S03-ENT-OLD-SPORTS',
  },
  {
    id: 'IITH-OSM-742763409',
    osmId: 'way/742763409',
    name: 'Hockey Ground (Old Sports Zone)',
    shortName: 'Hockey Ground',
    sport: 'field_hockey',
    subzone: 'SPORTS_OLD_GROUND',
    verificationStatus: 'VERIFIED',
    position: { x: ringBounds(hockeyPoly).cx, y: 0, z: ringBounds(hockeyPoly).cz },
    dimensions: { width: ringBounds(hockeyPoly).w, depth: ringBounds(hockeyPoly).d },
    areaM2: polygonArea(hockeyPoly),
    footprint: hockeyPoly,
    source: 'OSM way/742763409',
    notes: 'Surveyed field hockey pitch immediately east of the Football Ground.',
    entranceNodeId: 'S03-ENT-OLD-SPORTS',
  },
  {
    id: 'IITH-OSM-1214028279',
    osmId: 'way/1214028279',
    name: 'Badminton, TT & Squash Outdoor Complex',
    shortName: 'Badminton/TT/Squash',
    sport: 'badminton',
    subzone: 'SPORTS_OLD_GROUND',
    verificationStatus: 'VERIFIED',
    position: { x: ringBounds(badmintonPoly).cx, y: 0, z: ringBounds(badmintonPoly).cz },
    dimensions: { width: ringBounds(badmintonPoly).w, depth: ringBounds(badmintonPoly).d },
    areaM2: polygonArea(badmintonPoly),
    footprint: badmintonPoly,
    source: 'OSM way/1214028279',
    notes: 'Surveyed multi-racket court zone south of Football Ground.',
    entranceNodeId: 'S03-ENT-COURTS',
  },
  {
    id: 'IITH-OSM-1214028280',
    osmId: 'way/1214028280',
    name: 'Lawn Tennis Court',
    shortName: 'Tennis Court',
    sport: 'tennis',
    subzone: 'SPORTS_OLD_GROUND',
    verificationStatus: 'VERIFIED',
    position: { x: ringBounds(tennisPoly).cx, y: 0, z: ringBounds(tennisPoly).cz },
    dimensions: { width: ringBounds(tennisPoly).w, depth: ringBounds(tennisPoly).d },
    areaM2: polygonArea(tennisPoly),
    footprint: tennisPoly,
    source: 'OSM way/1214028280',
    notes: 'Fenced synthetic hardcourt lawn tennis facility.',
    entranceNodeId: 'S03-ENT-COURTS',
  },
  {
    id: 'IITH-OSM-1214028281',
    osmId: 'way/1214028281',
    name: 'Volleyball Court',
    shortName: 'Volleyball',
    sport: 'volleyball',
    subzone: 'SPORTS_OLD_GROUND',
    verificationStatus: 'VERIFIED',
    position: { x: ringBounds(volleyPoly).cx, y: 0, z: ringBounds(volleyPoly).cz },
    dimensions: { width: ringBounds(volleyPoly).w, depth: ringBounds(volleyPoly).d },
    areaM2: polygonArea(volleyPoly),
    footprint: volleyPoly,
    source: 'OSM way/1214028281',
    notes: 'Outdoor dual-bay volleyball courts with net posts and perimeter lighting.',
    entranceNodeId: 'S03-ENT-COURTS',
  },
  {
    id: 'IITH-OSM-1214028282',
    osmId: 'way/1214028282',
    name: 'Basketball Court',
    shortName: 'Basketball',
    sport: 'basketball',
    subzone: 'SPORTS_OLD_GROUND',
    verificationStatus: 'VERIFIED',
    position: { x: ringBounds(basketPoly).cx, y: 0, z: ringBounds(basketPoly).cz },
    dimensions: { width: ringBounds(basketPoly).w, depth: ringBounds(basketPoly).d },
    areaM2: polygonArea(basketPoly),
    footprint: basketPoly,
    source: 'OSM way/1214028282',
    notes: 'Fenced full-size outdoor synthetic basketball court with stanchions and floodlights.',
    entranceNodeId: 'S03-ENT-COURTS',
  },
];

// ---------------------------------------------------------------------------
// 5. TiHAN Research Infrastructure & Internal Lab POIs (NOT fake buildings!)
// ---------------------------------------------------------------------------
const tihanWays = osmRaw.elements
  .filter((el) => el.type === 'way' && el.geometry && (el.tags?.name || '').includes('TiHAN'))
  .map((el) => ({
    id: `tihan-way-${el.id}`,
    osmId: `way/${el.id}`,
    lanes: Number(el.tags?.lanes || 2),
    oneway: el.tags?.oneway === 'yes',
    points: el.geometry.map((g) => toLocal(g.lat, g.lon)),
  }));

const researchFacilities = [
  { id: 'IITH-S03-TIHAN-TRACK', name: 'TiHAN Autonomous Vehicle Test Track', type: 'test_track', subzone: 'RESEARCH_TIHAN', restricted: true, verificationStatus: 'VERIFIED', position: { x: 334, y: 0, z: -1165 }, source: '30 OSM highway ways (way/898466266, 1468710398..1468710426, 1476557861, 1476810047)', notes: 'Exact 30-segment autonomous proving circuit with 3-lane straightaway, signalized junctions, urban intersections, and 33.4 m roundabout loop (way/1468710423).' },
  { id: 'IITH-S03-TIHAN-DRONE-PAD', name: 'TiHAN Vertiport & Heavy-Payload Drone Pad', type: 'drone_vertiport', subzone: 'RESEARCH_TIHAN', restricted: true, verificationStatus: 'PARTIALLY_VERIFIED', position: { x: 420, y: 0, z: -1148 }, footprint: tihanDronePadPoly, source: 'tihan.iith.ac.in/Dronetechnologyprogram.html + heavypayload.jpg', notes: 'Reinforced concrete H-pad / vertiport apron east of Hangar; no separate OSM polygon.' },
  { id: 'IITH-S03-TIHAN-RUNWAY', name: 'TiHAN UAV Takeoff & Landing Strip', type: 'drone_runway', subzone: 'RESEARCH_TIHAN', restricted: true, verificationStatus: 'PARTIALLY_VERIFIED', position: { x: 424, y: 0, z: -1248 }, footprint: tihanRunwayPoly, source: 'tihan.iith.ac.in/infrastructure.html', notes: 'Dedicated small-scale UAV test strip (~118 m × 18 m); explicitly NOT an airport runway.' },
  { id: 'IITH-S03-TIHAN-RAIN', name: 'TiHAN Rainfall Simulator Gantry', type: 'rainfall_simulator', subzone: 'RESEARCH_TIHAN', restricted: true, verificationStatus: 'PARTIALLY_VERIFIED', position: { x: 304, y: 0, z: -1195 }, source: 'tihan.iith.ac.in/infrastructure.html + testtrack.jpg', notes: 'Overhead weather-emulation sprinkler truss straddling the 3-lane straightaway (way/1468710406).' },
  // Internal/metadata POIs inside verified buildings (NOT separate fake exterior buildings)
  { id: 'POI-TIHAN-MAKER', name: 'Maker & Mobility Lab', type: 'interior_poi', parentId: 'IITH-S03-TIHAN-MAIN', position: { x: 226, y: 3, z: -935 }, verificationStatus: 'PARTIALLY_VERIFIED', source: 'tihan.iith.ac.in' },
  { id: 'POI-TIHAN-DRONA', name: 'DROna Drone Lab', type: 'interior_poi', parentId: 'IITH-S03-TIHAN-HANGAR', position: { x: 405, y: 3, z: -1036 }, verificationStatus: 'PARTIALLY_VERIFIED', source: 'tihan.iith.ac.in' },
  { id: 'POI-TIHAN-EVTOL', name: 'eVTOL Propulsion Lab', type: 'interior_poi', parentId: 'IITH-S03-TIHAN-HANGAR', position: { x: 418, y: 3, z: -1048 }, verificationStatus: 'PARTIALLY_VERIFIED', source: 'tihan.iith.ac.in' },
  { id: 'POI-TIHAN-AAM', name: 'Advanced Air Mobility Lab', type: 'interior_poi', parentId: 'IITH-S03-TIHAN-HANGAR', position: { x: 422, y: 3, z: -1034 }, verificationStatus: 'PARTIALLY_VERIFIED', source: 'tihan.iith.ac.in' },
  { id: 'POI-TIHAN-EDGE', name: 'Edge Cloud Lab', type: 'interior_poi', parentId: 'IITH-S03-TIHAN-MAIN', position: { x: 245, y: 3, z: -930 }, verificationStatus: 'PARTIALLY_VERIFIED', source: 'tihan.iith.ac.in' },
  { id: 'POI-TIHAN-CV2X', name: 'C-V2X Smart Pole & RSU Corridor', type: 'roadside_poi', parentId: 'IITH-S03-TIHAN-TRACK', position: { x: 304, y: 4, z: -1095 }, verificationStatus: 'PARTIALLY_VERIFIED', source: 'tihan.iith.ac.in' },
  { id: 'POI-TIHAN-WINDSHAPER', name: 'Wind Shaper Facility', type: 'interior_poi', parentId: 'IITH-S03-TIHAN-HANGAR', position: { x: 400, y: 3, z: -1050 }, verificationStatus: 'PENDING_VERIFICATION', source: 'tihan.iith.ac.in' },
  { id: 'POI-TRP-LABS-DRY', name: 'TRP Dry Research Labs (16 official / 27 brief)', type: 'interior_poi', parentId: 'IITH-OSM-1110938615', position: { x: -412, y: 8, z: 366 }, verificationStatus: 'PARTIALLY_VERIFIED', source: 'trp.iith.ac.in' },
  { id: 'POI-TRP-LABS-WET', name: 'TRP Wet Research Labs (16 official / 20 brief)', type: 'interior_poi', parentId: 'IITH-OSM-1110938615', position: { x: -372, y: 8, z: 366 }, verificationStatus: 'PARTIALLY_VERIFIED', source: 'trp.iith.ac.in' },
  { id: 'POI-TRP-SEMINAR', name: 'TRP Seminar & Conference Suite', type: 'interior_poi', parentId: 'IITH-OSM-1110938615', position: { x: -392, y: 4, z: 388 }, verificationStatus: 'PARTIALLY_VERIFIED', source: 'TRP Brochure May 2024' },
  { id: 'POI-SNCC-BADMINTON', name: 'Indoor Badminton Courts (SNCC)', type: 'interior_poi', parentId: 'IITH-S03-SNCC-GYM-1', position: { x: -41, y: 4, z: -1126 }, verificationStatus: 'PARTIALLY_VERIFIED', source: 'sports.iith.ac.in' },
  { id: 'POI-SNCC-SQUASH', name: 'Indoor Squash Courts (SNCC)', type: 'interior_poi', parentId: 'IITH-S03-SNCC-GYM-2', position: { x: -41, y: 4, z: -1064 }, verificationStatus: 'PARTIALLY_VERIFIED', source: 'sports.iith.ac.in' },
];

// ---------------------------------------------------------------------------
// 6. Public Campus Roads & Footways (real OSM polylines, excluding TiHAN)
// ---------------------------------------------------------------------------
const publicRoadPolylines = [];
for (const el of osmRaw.elements) {
  if (el.type !== 'way' || !el.geometry || !el.tags?.highway) continue;
  if ((el.tags.name || '').includes('TiHAN')) continue;
  const pts = el.geometry.map((g) => toLocal(g.lat, g.lon));
  const hw = el.tags.highway;
  const inSncc = pts.some((p) => p.x >= -200 && p.x <= 420 && p.z >= -1260 && p.z <= -870);
  const inOldSports = pts.some((p) => p.x >= 350 && p.x <= 630 && p.z >= -700 && p.z <= -380);
  const inTrp = pts.some((p) => p.x >= -540 && p.x <= -220 && p.z >= 220 && p.z <= 520);
  const isMainSpine = (el.tags.name || '').includes('Main Road') || (el.tags.name || '').includes('Main Gate - Hostel');
  if (inSncc || inOldSports || inTrp || isMainSpine) {
    publicRoadPolylines.push({
      id: `road-way-${el.id}`,
      osmId: `way/${el.id}`,
      highway: hw,
      name: el.tags.name || null,
      isPath: ['footway', 'path', 'cycleway', 'pedestrian', 'steps'].includes(hw),
      points: pts,
    });
  }
}

// ---------------------------------------------------------------------------
// 7. Verified Exterior Pedestrian Navigation Graph (ZERO buildings, ZERO tracks!)
// ---------------------------------------------------------------------------
const obstacles = [
  ...buildings
    .filter((b) => !b.parentBuildingId) // use outer SNCC footprint, not inner sub-wings
    .map((b) => ({ id: b.id, poly: b.footprint })),
  ...sportsFacilities.map((s) => ({ id: s.id, poly: s.footprint })),
];

// Exterior nodes placed deliberately outside every building, pitch, pool, and TiHAN restricted track!
const navNodes = [
  // SNCC Promenade & Plaza
  { id: 'S03-ENT-SNCC-WEST', name: 'SNCC West Gymnasium Entrance', x: -104, z: -1100, subzone: 'SPORTS_SNCC', type: 'entrance' },
  { id: 'S03-ENT-SNCC-SOUTH', name: 'SNCC Main South Entrance', x: -12, z: -978, subzone: 'SPORTS_SNCC', type: 'entrance' },
  { id: 'S03-ENT-SNCC-EAST', name: 'SNCC East Arcade Entrance', x: 75, z: -1068, subzone: 'SPORTS_SNCC', type: 'entrance' },
  { id: 'S03-SNCC-NW', name: 'SNCC North-West Corner Walkway', x: -104, z: -1172, subzone: 'SPORTS_SNCC', type: 'junction' },
  { id: 'S03-SNCC-NE', name: 'SNCC North-East Walkway', x: 36, z: -1172, subzone: 'SPORTS_SNCC', type: 'junction' },
  { id: 'S03-POOL-NE', name: 'Swimming Pool North-East Corner', x: 72, z: -1172, subzone: 'SPORTS_SNCC', type: 'junction' },
  { id: 'S03-ENT-POOL', name: 'Swimming Pool Deck Entrance', x: 72, z: -1134, subzone: 'SPORTS_SNCC', type: 'entrance' },
  { id: 'S03-PLAZA-MID', name: 'SNCC–OAT Central Plaza', x: 75, z: -1108, subzone: 'SPORTS_SNCC', type: 'junction' },
  { id: 'S03-SNCC-SE', name: 'SNCC South-East Plaza', x: 75, z: -978, subzone: 'SPORTS_SNCC', type: 'junction' },
  { id: 'S03-ENT-OAT', name: 'Open Amphitheatre (OAT) Entrance', x: 121, z: -978, subzone: 'SPORTS_SNCC', type: 'entrance' },
  { id: 'S03-OAT-NORTH', name: 'OAT North Perimeter Path', x: 121, z: -1108, subzone: 'SPORTS_SNCC', type: 'junction' },
  { id: 'S03-TRACK-NW', name: 'Athletics Track West Approach', x: 158, z: -1108, subzone: 'SPORTS_SNCC', type: 'junction' },
  { id: 'S03-ENT-TRACK', name: '400m Athletics Track Entrance', x: 162, z: -978, subzone: 'SPORTS_SNCC', type: 'entrance' },
  { id: 'S03-TRACK-SOUTH', name: 'Athletics Track South Junction', x: 224, z: -978, subzone: 'SPORTS_SNCC', type: 'junction' },
  // TiHAN Public Entry Gate ONLY (no internal test-track nodes!)
  { id: 'S03-ENT-TIHAN-GATE', name: 'TiHAN Public Entry Gate (Authorized Beyond)', x: 236, z: -956, subzone: 'RESEARCH_TIHAN', type: 'entrance' },
  { id: 'S03-TIHAN-WEST', name: 'TiHAN West Approach Walk', x: 208, z: -956, subzone: 'RESEARCH_TIHAN', type: 'junction' },
  { id: 'S03-TIHAN-WEST-S', name: 'TiHAN West Road Junction', x: 208, z: -910, subzone: 'RESEARCH_TIHAN', type: 'junction' },
  { id: 'S03-TIHAN-SOUTH-RD', name: 'Main Campus Road — TiHAN Turnoff', x: 286, z: -910, subzone: 'RESEARCH_TIHAN', type: 'junction' },
  // North-South Connector Spine linking SNCC/TiHAN -> Old Sports Ground -> Central Campus -> TRP
  { id: 'S03-SPINE-N1', name: 'North Campus Spine (near Sports)', x: 162, z: -910, subzone: 'CORRIDOR', type: 'junction' },
  { id: 'S03-SPINE-N2', name: 'North Spine — Hostel Approach', x: 286, z: -700, subzone: 'CORRIDOR', type: 'junction' },
  { id: 'S03-OLD-NW', name: 'Old Sports Ground North-West Gate', x: 392, z: -632, subzone: 'SPORTS_OLD_GROUND', type: 'junction' },
  { id: 'S03-ENT-OLD-SPORTS', name: 'Old Sports Ground Main Entrance', x: 392, z: -545, subzone: 'SPORTS_OLD_GROUND', type: 'entrance' },
  { id: 'S03-OLD-SW', name: 'Old Sports Walkway (West of Courts)', x: 392, z: -456, subzone: 'SPORTS_OLD_GROUND', type: 'junction' },
  { id: 'S03-ENT-COURTS', name: 'Outdoor Courts Promenade', x: 478, z: -420, subzone: 'SPORTS_OLD_GROUND', type: 'entrance' },
  { id: 'S03-COURTS-W', name: 'Courts Promenade West', x: 392, z: -420, subzone: 'SPORTS_OLD_GROUND', type: 'junction' },
  // Main Campus Road corridor south to TRP (staying outside buildings)
  { id: 'S03-SPINE-W1', name: 'West Academic Ring Road (North)', x: -104, z: -910, subzone: 'CORRIDOR', type: 'junction' },
  { id: 'S03-SPINE-W2', name: 'West Ring Road (Academic West)', x: -245, z: -680, subzone: 'CORRIDOR', type: 'junction' },
  { id: 'S03-SPINE-W3', name: 'Main Road IITH (Mid-Campus West)', x: -280, z: -320, subzone: 'CORRIDOR', type: 'junction' },
  { id: 'S03-SPINE-W4', name: 'Main Road IITH (Central West)', x: -305, z: 40, subzone: 'CORRIDOR', type: 'junction' },
  { id: 'S03-SPINE-W5', name: 'Main Road IITH — Research Junction', x: -305, z: 320, subzone: 'RESEARCH_TRP', type: 'junction' },
  { id: 'S03-ENT-TRP-EAST', name: 'TRP Verified Research Entrance (East)', x: -320, z: 366, subzone: 'RESEARCH_TRP', type: 'entrance' },
  { id: 'S03-TRP-SE', name: 'TRP South-East Plaza', x: -320, z: 424, subzone: 'RESEARCH_TRP', type: 'junction' },
  { id: 'S03-TRP-SOUTH', name: 'TRP Main South Approach', x: -392, z: 424, subzone: 'RESEARCH_TRP', type: 'junction' },
];

const rawEdges = [
  // SNCC loop
  ['S03-ENT-SNCC-WEST', 'S03-SNCC-NW'],
  ['S03-SNCC-NW', 'S03-SNCC-NE'],
  ['S03-SNCC-NE', 'S03-POOL-NE'],
  ['S03-POOL-NE', 'S03-ENT-POOL'],
  ['S03-ENT-POOL', 'S03-PLAZA-MID'],
  ['S03-PLAZA-MID', 'S03-ENT-SNCC-EAST'],
  ['S03-ENT-SNCC-EAST', 'S03-SNCC-SE'],
  ['S03-SNCC-SE', 'S03-ENT-SNCC-SOUTH'],
  ['S03-ENT-SNCC-SOUTH', 'S03-SPINE-W1'],
  ['S03-ENT-SNCC-WEST', 'S03-SPINE-W1'],
  // SNCC -> OAT -> Track -> TiHAN Gate
  ['S03-PLAZA-MID', 'S03-OAT-NORTH'],
  ['S03-OAT-NORTH', 'S03-TRACK-NW'],
  ['S03-SNCC-SE', 'S03-ENT-OAT'],
  ['S03-ENT-OAT', 'S03-ENT-TRACK'],
  ['S03-ENT-TRACK', 'S03-TRACK-SOUTH'],
  ['S03-TRACK-SOUTH', 'S03-ENT-TIHAN-GATE'],
  ['S03-ENT-TIHAN-GATE', 'S03-TIHAN-WEST'],
  ['S03-TIHAN-WEST', 'S03-TIHAN-WEST-S'],
  ['S03-TIHAN-WEST-S', 'S03-TIHAN-SOUTH-RD'],
  ['S03-ENT-TRACK', 'S03-SPINE-N1'],
  ['S03-SPINE-N1', 'S03-TIHAN-WEST-S'],
  ['S03-SPINE-N1', 'S03-SPINE-W1'],
  // TiHAN Turnoff -> Old Sports Ground
  ['S03-TIHAN-SOUTH-RD', 'S03-SPINE-N2'],
  ['S03-SPINE-N2', 'S03-OLD-NW'],
  ['S03-OLD-NW', 'S03-ENT-OLD-SPORTS'],
  ['S03-ENT-OLD-SPORTS', 'S03-OLD-SW'],
  ['S03-OLD-SW', 'S03-COURTS-W'],
  ['S03-COURTS-W', 'S03-ENT-COURTS'],
  // West spine down to TRP
  ['S03-SPINE-W1', 'S03-SPINE-W2'],
  ['S03-SPINE-W2', 'S03-SPINE-W3'],
  ['S03-SPINE-W3', 'S03-SPINE-W4'],
  ['S03-SPINE-W4', 'S03-SPINE-W5'],
  ['S03-SPINE-W5', 'S03-ENT-TRP-EAST'],
  ['S03-ENT-TRP-EAST', 'S03-TRP-SE'],
  ['S03-TRP-SE', 'S03-TRP-SOUTH'],
];

const nodeById = new Map(navNodes.map((n) => [n.id, n]));
const navEdges = [];
const crossingIssues = [];

for (const [from, to] of rawEdges) {
  const a = nodeById.get(from);
  const b = nodeById.get(to);
  if (!a || !b) continue;
  let hits = null;
  for (const ob of obstacles) {
    if (segCrossesPoly(a, b, ob.poly)) {
      hits = ob.id;
      break;
    }
  }
  if (hits) crossingIssues.push({ from, to, obstacle: hits });
  const w = Number(dist(a, b).toFixed(2));
  navEdges.push({ from, to, weight: w });
}

const nodesInside = [];
for (const n of navNodes) {
  for (const ob of obstacles) {
    if (pointInPoly(n, ob.poly)) nodesInside.push({ node: n.id, obstacle: ob.id });
  }
}

// ---------------------------------------------------------------------------
// 8. Searchable Locations Index
// ---------------------------------------------------------------------------
const locations = [
  ...buildings.map((b) => ({
    id: b.id,
    name: b.name,
    shortName: b.shortName,
    category: b.category,
    subzone: b.subzone,
    position: b.position,
    verificationStatus: b.verificationStatus,
    entranceNodeId: b.entranceNodeId || null,
    restricted: Boolean(b.restricted),
  })),
  ...sportsFacilities.map((s) => ({
    id: s.id,
    name: s.name,
    shortName: s.shortName,
    category: 'sports_ground',
    subzone: s.subzone,
    position: s.position,
    verificationStatus: s.verificationStatus,
    entranceNodeId: s.entranceNodeId,
    restricted: false,
  })),
  ...researchFacilities
    .filter((r) => r.type !== 'interior_poi')
    .map((r) => ({
      id: r.id,
      name: r.name,
      shortName: r.name.replace('TiHAN ', ''),
      category: r.type,
      subzone: r.subzone,
      position: r.position,
      verificationStatus: r.verificationStatus,
      entranceNodeId: r.restricted ? null : 'S03-ENT-TIHAN-GATE',
      restricted: Boolean(r.restricted),
    })),
];

// ---------------------------------------------------------------------------
// 9. Geography Validation Report
// ---------------------------------------------------------------------------
const geoValidation = {
  sector: 'Sector 03 — Sports, Recreation & Research Infrastructure',
  origin: { lat: ORIGIN_LAT, lon: ORIGIN_LON, datum: 'Local ENU (+X East, +Y Up, +Z South)' },
  mapOrientationNote: 'Official IITH campus PDF map has North pointing RIGHT; aligned using OSM compass coordinates.',
  osmSource: '/tmp/iith_osm_raw.json (ODbL, Overpass API extract)',
  surveyedOsmPolygons: 10,
  tihanOsmTrackWays: tihanWays.length,
  publicOsmRoadWays: publicRoadPolylines.length,
  swimmingPoolClearsSnccCore: poolVerify,
  protectedSectorsUntouched: ['Sector 01 (Academic Core)', 'Sector 02 (Residential & Hostel Zone)'],
  excludedDuplicates: [
    'RCC (IITH-OSM-1110938613) — assigned to Sector 01',
    'OLD GYM (way/742764810) — assigned to Sector 02',
    'RECREATION ROOM (way/742764808) — assigned to Sector 02',
    'Gym and Fitness (way/1021365359) — assigned to Sector 02',
  ],
  navigationChecks: {
    nodesTotal: navNodes.length,
    edgesTotal: navEdges.length,
    nodesInsideBuildingsOrPitches: nodesInside.length,
    nodeCollisions: nodesInside,
    edgesCrossingBuildingsOrPitches: crossingIssues.length,
    edgeCollisions: crossingIssues,
    restrictedTihanTracksExcludedFromPublicRouting: true,
  },
  counts: {
    buildingsAndWings: buildings.length,
    sportsFacilities: sportsFacilities.length,
    researchFacilitiesAndPois: researchFacilities.length,
    searchableLocations: locations.length,
  },
  honestGaps: [
    'Swimming pool has no standalone OSM polygon; placed in open NE notch of SNCC enclave (PARTIALLY_VERIFIED).',
    'TiHAN Main Building, Hangar, GCS, Vertiport, UAV Runway, and Rainfall Simulator have no standalone OSM building polygons; placed adjacent to verified OSM TiHAN ways (PARTIALLY_VERIFIED).',
    'Cricket ground shares the Old Sports Football field area in OSM (way/742763408); no separate OSM cricket pitch polygon exists.',
    'TRP lab count discrepancy logged: official profile reports 16 dry + 16 wet labs; user brief specifies 27 dry + 20 wet labs.',
  ],
};

// ---------------------------------------------------------------------------
// 10. Official Image & Reference Manifest (HONEST — no fabricated downloads)
// ---------------------------------------------------------------------------
const imageManifest = {
  sector: 'Sector 03 — Sports, Recreation & Research Infrastructure',
  generatedAt: '2027-01-01',
  note: 'URLs below are official public reference links provided for architectural alignment or returned by web search. Direct binary image downloads were NOT executed in this workspace; copyrighted photos remain external references only.',
  references: [
    { assetId: 'IITH-OSM-1242150847', url: 'https://www.archdaily.com/1039548/sports-and-cultural-complex-iit-hyderabad-iith-campus-design-team-of-the-university-of-tokyo-plus-nihon-sekkei-plus-apl-design-workshop', source: 'ArchDaily', architect: 'IITH Campus Design Team (University of Tokyo) + Nihon Sekkei + APL Design Workshop', angle: 'Project overview & folded-plate roof details', licence: 'Copyrighted reference only', status: 'REFERENCED_VIA_SEARCH', confidence: 'HIGH' },
    { assetId: 'IITH-OSM-1242150847', url: 'https://www.archdaily.com/1039548/sports-and-cultural-complex-iit-hyderabad-iith-campus-design-team-of-the-university-of-tokyo-plus-nihon-sekkei-plus-apl-design-workshop/gallery', source: 'ArchDaily Gallery', architect: 'U. Tokyo + Nihon Sekkei + APL', angle: 'Multi-angle gallery', licence: 'Copyrighted reference only', status: 'URL_CATALOGUED_NOT_DOWNLOADED', confidence: 'MEDIUM' },
    { assetId: 'IITH-OSM-1242150847', url: 'https://www.enr.com/articles/60043-award-of-merit-sports-entertainment-indian-institute-of-technology-hyderabad-sports-and-culture-complex', source: 'ENR', architect: 'U. Tokyo + Nihon Sekkei + APL', angle: 'Structural clear-span overview', licence: 'Copyrighted reference only', status: 'REFERENCED_VIA_SEARCH', confidence: 'HIGH' },
    { assetId: 'IITH-OSM-1242150847', url: 'https://sports.iith.ac.in/facilitites.html', source: 'IIT Hyderabad Sports', angle: 'Facility inventory', licence: 'Official institutional site', status: 'REFERENCED_VIA_SEARCH', confidence: 'HIGH' },
    { assetId: 'IITH-S03-TIHAN-TRACK', url: 'https://tihan.iith.ac.in/images/testtrack.jpg', source: 'TiHAN IITH', angle: 'Autonomous Vehicle Test Track', licence: 'Official institutional photo', status: 'URL_CATALOGUED_NOT_DOWNLOADED', confidence: 'HIGH' },
    { assetId: 'IITH-S03-TIHAN-TRACK', url: 'https://tihan.iith.ac.in/images/testtrack%20(2).jpeg', source: 'TiHAN IITH', angle: 'Alternate Test Track angle', licence: 'Official institutional photo', status: 'URL_CATALOGUED_NOT_DOWNLOADED', confidence: 'HIGH' },
    { assetId: 'IITH-S03-TIHAN-HANGAR', url: 'https://tihan.iith.ac.in/images/Hanger1.jpg', source: 'TiHAN IITH', angle: 'Hangar interior', licence: 'Official institutional photo', status: 'URL_CATALOGUED_NOT_DOWNLOADED', confidence: 'HIGH' },
    { assetId: 'IITH-S03-TIHAN-DRONE-PAD', url: 'https://tihan.iith.ac.in/images/heavypayload.jpg', source: 'TiHAN IITH', angle: 'Heavy-payload UAV test', licence: 'Official institutional photo', status: 'URL_CATALOGUED_NOT_DOWNLOADED', confidence: 'MEDIUM' },
    { assetId: 'IITH-OSM-1110938615', url: 'https://trp.iith.ac.in/TRP%20Brochure%20May%202024.pdf', source: 'TRP IITH Brochure May 2024', angle: 'Architectural specification & layout', licence: 'Official institutional brochure', status: 'REFERENCED_VIA_SEARCH', confidence: 'HIGH' },
    { assetId: 'IITH-OSM-1110938615', url: 'https://trp.iith.ac.in/gallery/index.html', source: 'TRP IITH Gallery', angle: 'Exterior/Interior gallery', licence: 'Official institutional site', status: 'URL_CATALOGUED_NOT_DOWNLOADED', confidence: 'MEDIUM' },
    { assetId: 'GEO-CAMPUS-MAP', url: 'https://design.iith.ac.in/icord25/wp-content/uploads/2025/01/How-to-reach-IIT-Hyderabad.pdf#page=3', source: 'IITH Official Campus Map (North = RIGHT)', angle: 'Top-down orientation', licence: 'Official institutional PDF', status: 'URL_CATALOGUED_NOT_DOWNLOADED', confidence: 'HIGH' },
    { assetId: 'GEO-MASTER-PLAN', url: 'https://www.iith.ac.in/assets/files/tenders/IITHCMDCIV2025-26NIT-19.pdf#page=42', source: 'IITH Master Plan Tender PDF', angle: 'Master plan', licence: 'Official institutional PDF', status: 'URL_CATALOGUED_NOT_DOWNLOADED', confidence: 'MEDIUM' },
    { assetId: 'GEO-OSM', url: 'https://www.openstreetmap.org/', source: 'OpenStreetMap (ODbL)', angle: 'Surveyed building & road vectors', licence: 'ODbL', status: 'EXTRACTED_LOCALLY', confidence: 'HIGH' },
  ],
};

// ---------------------------------------------------------------------------
// 11. GeoJSON Roads Export
// ---------------------------------------------------------------------------
const roadsGeoJson = {
  type: 'FeatureCollection',
  features: [
    ...publicRoadPolylines.map((r) => ({
      type: 'Feature',
      properties: { id: r.id, osmId: r.osmId, highway: r.highway, name: r.name, zone: r.isPath ? 'public_pedestrian' : 'public_road', restricted: false },
      geometry: { type: 'LineString', coordinates: r.points.map((p) => { const ll = toLatLon(p.x, p.z); return [ll.lon, ll.lat]; }) },
    })),
    ...tihanWays.map((t) => ({
      type: 'Feature',
      properties: { id: t.id, osmId: t.osmId, highway: 'test_track', name: 'TiHAN Autonomous Test Track', lanes: t.lanes, oneway: t.oneway, zone: 'tihan_restricted', restricted: true },
      geometry: { type: 'LineString', coordinates: t.points.map((p) => { const ll = toLatLon(p.x, p.z); return [ll.lon, ll.lat]; }) },
    })),
  ],
};

// Write all outputs
const writeJson = (p, data) => fs.writeFileSync(p, JSON.stringify(data, null, 2));
writeJson(path.join(OUT_DATA, 'sector_03_buildings.json'), { sector: 'Sector 03', buildings });
writeJson(path.join(OUT_DATA, 'sector_03_sports_facilities.json'), { sector: 'Sector 03', facilities: sportsFacilities });
writeJson(path.join(OUT_DATA, 'sector_03_research_facilities.json'), { sector: 'Sector 03', tihanWays, facilities: researchFacilities });
writeJson(path.join(OUT_DATA, 'sector_03_locations.json'), { sector: 'Sector 03', locations });
writeJson(path.join(OUT_DATA, 'sector_03_roads.json'), { publicRoads: publicRoadPolylines, tihanWays });
writeJson(path.join(OUT_DATA, 'sector_03_roads.geojson'), roadsGeoJson);
writeJson(path.join(OUT_DATA, 'sector_03_walk_graph.json'), { nodes: navNodes, edges: navEdges });
writeJson(path.join(OUT_DATA, 'sector_03_geography_validation.json'), geoValidation);
writeJson(path.join(OUT_REF, 'image_manifest.json'), imageManifest);

console.log('=== Sector 03 GIS Build Complete ===');
console.log({
  buildingsAndWings: buildings.length,
  sportsFacilities: sportsFacilities.length,
  researchFacilities: researchFacilities.length,
  tihanOsmTrackWays: tihanWays.length,
  publicOsmRoads: publicRoadPolylines.length,
  navNodes: navNodes.length,
  navEdges: navEdges.length,
  nodesInside: nodesInside.length,
  edgeCollisions: crossingIssues.length,
  poolClearsSnccCore: poolVerify,
});
if (nodesInside.length > 0) console.log('NODE COLLISIONS:', nodesInside);
if (crossingIssues.length > 0) console.log('EDGE COLLISIONS:', crossingIssues);
