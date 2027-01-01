import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RAW_OSM_PATH = '/tmp/iith_osm_raw.json';
const BUILDINGS_PATH = path.join(ROOT, 'src/data/campus_buildings.json');
const GIS_PATH = path.join(ROOT, 'src/data/osm_campus_gis.json');

const OUT_APP = path.join(ROOT, 'src/sector02/data');
const OUT_PKG = path.join(ROOT, 'IITH_Campus360/Sector_02_Residential_Hostel_Zone/data');

fs.mkdirSync(OUT_APP, { recursive: true });
fs.mkdirSync(OUT_PKG, { recursive: true });

const ORIGIN_LAT = 17.5922973;
const ORIGIN_LON = 78.1237173;
const M_LAT = 110680;
const M_LON = 111320 * Math.cos((ORIGIN_LAT * Math.PI) / 180);

const toLL = (x, z) => ({
  lat: Number((ORIGIN_LAT - z / M_LAT).toFixed(6)),
  lon: Number((ORIGIN_LON + x / M_LON).toFixed(6)),
});
const toXY = (lat, lon) => ({
  x: Number(((lon - ORIGIN_LON) * M_LON).toFixed(2)),
  z: Number((-(lat - ORIGIN_LAT) * M_LAT).toFixed(2)),
});
const polyArea = (pts) => {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    a += pts[i].x * pts[j].z - pts[j].x * pts[i].z;
  }
  return Number((Math.abs(a) / 2).toFixed(1));
};

const allBuildings = JSON.parse(fs.readFileSync(BUILDINGS_PATH, 'utf8'));
const gis = JSON.parse(fs.readFileSync(GIS_PATH, 'utf8'));
const rawOsm = JSON.parse(fs.readFileSync(RAW_OSM_PATH, 'utf8'));

// Exact OSM building roster mapped into Sector 02 clusters (NO invented positions!)
const SECTOR_02_DEFS = [
  // --- CLUSTER A: New Hostels (8 GMP 10-storey leaf-inspired blocks) ---
  { id: 'IITH-RES-NEW-01', osmId: 1270804257, cluster: 'new_hostels', category: 'Boys Hostel', officialName: 'Raman Hostel', shortName: 'Raman', status: 'VERIFIED', archNote: '10F GMP leaf-inspired curved facade, white plaster & rust-red 45° vertical precast louvers. OSM addr:housename="Gargi" flagged as copy-paste tag artifact.' },
  { id: 'IITH-RES-NEW-02', osmId: 1270804258, cluster: 'new_hostels', category: 'Boys Hostel', officialName: 'Ramanuja Hostel', shortName: 'Ramanuja', status: 'VERIFIED', archNote: '10F GMP leaf-inspired block. Note: duplicate legacy OSM way/1021365358 also bears name Ramanuja Hostel in Additional Hostels zone.' },
  { id: 'IITH-RES-NEW-03', osmId: 1270804256, cluster: 'new_hostels', category: 'Boys Hostel', officialName: 'Kalam Hostel', shortName: 'Kalam', status: 'VERIFIED', archNote: '10F GMP leaf-inspired block with curved balconies & shaded courtyard permeability.' },
  { id: 'IITH-RES-NEW-04', osmId: 1270804259, cluster: 'new_hostels', category: 'Boys Hostel', officialName: 'New Hostel 1', shortName: 'New Hostel 1', status: 'PARTIALLY_VERIFIED', archNote: '10F GMP leaf-inspired footprint; official HCU name assignment pending confirmation (candidate: SN Bose / Ramanujan / Vivekananda).' },
  { id: 'IITH-RES-NEW-05', osmId: 1270804255, cluster: 'new_hostels', category: 'Boys Hostel', officialName: 'Sarabhai Hostel', shortName: 'Sarabhai', status: 'VERIFIED', archNote: '10F GMP leaf-inspired block flanking New Hostel courtyard.' },
  { id: 'IITH-RES-NEW-06', osmId: 1270804260, cluster: 'new_hostels', category: 'Boys Hostel', officialName: 'New Hostel 2', shortName: 'New Hostel 2', status: 'PARTIALLY_VERIFIED', archNote: '10F GMP leaf-inspired footprint; official HCU name assignment pending confirmation.' },
  { id: 'IITH-RES-NEW-07', osmId: 1270804253, cluster: 'new_hostels', category: 'Boys Hostel', officialName: 'Visweswaraya Hostel', shortName: 'Visweswaraya', status: 'VERIFIED', archNote: '10F GMP leaf-inspired block (OSM spelling: Vishveshwaraiah Hostel).' },
  { id: 'IITH-RES-NEW-08', osmId: 1270804254, cluster: 'new_hostels', category: 'Boys Hostel', officialName: 'Bhabha Hostel', shortName: 'Bhabha', status: 'VERIFIED', archNote: '10F GMP leaf-inspired block along south spine facing New Hostel Mess.' },

  // --- CLUSTER B: Old Hostels (8 classic 6-storey blocks) ---
  { id: 'IITH-RES-OLD-01', osmId: 742764799, cluster: 'old_hostels', category: 'Girls/Old Hostel', officialName: 'Aryabhatta Hostel', shortName: 'Aryabhatta', status: 'VERIFIED', archNote: '6F modular Old Hostel block (16-vertex OSM plan, radiant cooling / concrete shading slabs).' },
  { id: 'IITH-RES-OLD-02', osmId: 742764800, cluster: 'old_hostels', category: 'Girls/Old Hostel', officialName: 'Bhaskara Hostel', shortName: 'Bhaskara', status: 'VERIFIED', archNote: '6F modular Old Hostel block overlooking central lawn & Recreation Room.' },
  { id: 'IITH-RES-OLD-03', osmId: 742764801, cluster: 'old_hostels', category: 'Old Hostel', officialName: 'Hostel Block C', shortName: 'Block C', status: 'PARTIALLY_VERIFIED', archNote: '6F Old Hostel block. Official scholar name (Charaka / Susruta / Vyasa / Brahmagupta) pending ground signage verification.' },
  { id: 'IITH-RES-OLD-04', osmId: 742764802, cluster: 'old_hostels', category: 'Old Hostel', officialName: 'Hostel Block D', shortName: 'Block D', status: 'PARTIALLY_VERIFIED', archNote: '6F Old Hostel block. Official scholar name pending ground signage verification.' },
  { id: 'IITH-RES-OLD-05', osmId: 742764806, cluster: 'old_hostels', category: 'Boys Hostel', officialName: 'Kautilya Block (Block E)', shortName: 'Kautilya', status: 'VERIFIED', archNote: '6F Block E per OSM addr:housenumber; official HCU address locates Pavilion Block (HCU Office) between Kautilya and Vyasa.' },
  { id: 'IITH-RES-OLD-06', osmId: 742764805, cluster: 'old_hostels', category: 'Old Hostel', officialName: 'Hostel Block F', shortName: 'Block F', status: 'PARTIALLY_VERIFIED', archNote: '6F Old Hostel block (Apollo Pharmacy & Healthcenter adjacent at west end).' },
  { id: 'IITH-RES-OLD-07', osmId: 742764804, cluster: 'old_hostels', category: 'Old Hostel', officialName: 'Hostel Block G', shortName: 'Block G', status: 'PARTIALLY_VERIFIED', archNote: '6F Old Hostel block framing inner courtyard next to Tinker\'s Lab.' },
  { id: 'IITH-RES-OLD-08', osmId: 742764803, cluster: 'old_hostels', category: 'Boys Hostel', officialName: 'Varahamihira Hostel (Block H)', shortName: 'Varahamihira', status: 'VERIFIED', archNote: '6F Block H per OSM addr:housename="H Block Varahamihira".' },

  // --- CLUSTER C: Old Girls Hostels (2 curved 6-storey blocks) ---
  { id: 'IITH-RES-GIRLS-01', osmId: 742763426, cluster: 'old_girls_hostels', category: 'Girls Hostel', officialName: 'Maitreyi Hostel (Block I)', shortName: 'Maitreyi', status: 'VERIFIED', archNote: '6F curved leaf-profile Girls Hostel Block I south-east of Hostel Circle.' },
  { id: 'IITH-RES-GIRLS-02', osmId: 742763425, cluster: 'old_girls_hostels', category: 'Girls Hostel', officialName: 'Gargi Hostel (Block J)', shortName: 'Gargi', status: 'VERIFIED', archNote: '6F curved leaf-profile Girls Hostel Block J adjacent to Maitreyi.' },

  // --- CLUSTER D: Additional Hostels Area (Kapila, legacy Ramanuja, Gym) ---
  { id: 'IITH-RES-ADD-01', osmId: 1021365360, cluster: 'additional_hostels', category: 'Shared / Staff Hostel', officialName: 'Kapila Block (Project Staff & Interns)', shortName: 'Kapila', status: 'PARTIALLY_VERIFIED', archNote: 'OSM 126×127 m compound; listed in BOTH Girls and Boys HCU rosters (dual-sharing block for interns/staff).' },
  { id: 'IITH-RES-ADD-02', osmId: 1021365358, cluster: 'additional_hostels', category: 'Additional Hostel', officialName: 'Ramanuja Hostel (East Compound Footprint)', shortName: 'Ramanuja (E)', status: 'PENDING_VERIFICATION', archNote: 'Legacy 4-vertex OSM polygon east of Old Hostel Mess; overlaps/conflicts in name with New Hostels way/1270804258. Retained pending field verification.' },

  // --- DINING: Mess A (Old Hostel Mess) & Mess B (New Hostel Mess) ---
  { id: 'IITH-DIN-MESS-A', osmId: 742763407, cluster: 'mess_a', category: 'Dining Hall', officialName: 'Mess A — Old Hostel Mess', shortName: 'Mess A', status: 'VERIFIED', archNote: '2F 74×43 m dining hall serving Old Hostels & eastern zone (OSM opening_hours 07:30-22:00).' },
  { id: 'IITH-DIN-MESS-B', osmId: 1214028278, cluster: 'mess_b', category: 'Dining Hall', officialName: 'Mess B — New Hostel Mess', shortName: 'Mess B', status: 'VERIFIED', archNote: '2F 68×35 m dining hall serving New Hostels & western zone.' },

  // --- SHARED HOSTEL AMENITY BUILDINGS (Real OSM Footprints) ---
  { id: 'IITH-AMN-TINKERS', osmId: 742764807, cluster: 'old_hostels', category: 'Amenity', officialName: "Tinker's Lab", shortName: "Tinker's Lab", status: 'VERIFIED', archNote: '1F innovation maker lab embedded in Old Hostel courtyard.' },
  { id: 'IITH-AMN-REC', osmId: 742764808, cluster: 'old_hostels', category: 'Amenity', officialName: 'Hostel Recreation Room', shortName: 'Rec Room', status: 'VERIFIED', archNote: '2F indoor games/recreation pavilion inside Old Hostel quad.' },
  { id: 'IITH-AMN-GYM', osmId: 1021365359, cluster: 'additional_hostels', category: 'Amenity', officialName: 'Gym and Fitness Centre', shortName: 'Hostel Gym', status: 'VERIFIED', archNote: '2F fitness pavilion north of Old Hostel Mess near Kapila.' },
];

const sectorBuildings = SECTOR_02_DEFS.map((def) => {
  const b = allBuildings.find((item) => item.osmId === def.osmId);
  if (!b) throw new Error(`Missing OSM building way/${def.osmId}`);
  const xs = b.polygon.map((p) => p.x);
  const zs = b.polygon.map((p) => p.z);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const ll = toLL(b.position.x, b.position.z);
  return {
    id: def.id,
    osmWayId: def.osmId,
    osmName: b.name,
    name: def.officialName,
    shortName: def.shortName,
    category: def.category,
    cluster: def.cluster,
    status: def.status,
    coordinates: { lat: ll.lat, lon: ll.lon },
    position: b.position,
    bbox: {
      minX: Number(minX.toFixed(2)),
      maxX: Number(maxX.toFixed(2)),
      minZ: Number(minZ.toFixed(2)),
      maxZ: Number(maxZ.toFixed(2)),
      widthM: Number((maxX - minX).toFixed(2)),
      depthM: Number((maxZ - minZ).toFixed(2)),
    },
    footprintAreaSqM: polyArea(b.polygon),
    floors: b.floors,
    heightM: b.height,
    polygon: b.polygon,
    archNote: def.archNote,
    entranceNodeId: `S02-NODE-${def.id}`,
    sources: [
      `https://www.openstreetmap.org/way/${def.osmId}`,
      'https://hostel.iith.ac.in/',
      def.cluster === 'new_hostels'
        ? 'https://www.theplan.it/eng/award-2018-housing/student-housing-iit-campus-hyderabad-india-1'
        : 'https://hostel.iith.ac.in/gallery/index.html',
    ],
  };
});

// HCU Pavilion Block (official address: between Kautilya [358.91, -549.33] and Vyasa / Block D row)
const hcuLocation = {
  id: 'IITH-RES-HCU-001',
  name: 'Hostel Coordinating Unit (HCU) / Pavilion Block',
  shortName: 'HCU Pavilion',
  category: 'Office',
  cluster: 'hcu',
  position: { x: 332.0, y: 0, z: -568.0 },
  coordinates: toLL(332.0, -568.0),
  status: 'PARTIALLY_VERIFIED',
  note: 'Anchored in courtyard between Kautilya Block (Block E, way/742764806) and central Old Hostel row per official HCU address (hostel.iith.ac.in/contact-us/). No standalone OSM polygon mapped.',
};

// Hostel Circle (real OSM Bus Stop node/11728400508)
const hostelCirclePos = { x: 182.14, y: 0, z: -496.73 };
const hostelCircle = {
  id: 'IITH-RES-CIRCLE-001',
  name: 'Hostel Circle & Bus Stop',
  osmNodeId: 11728400508,
  position: hostelCirclePos,
  coordinates: toLL(hostelCirclePos.x, hostelCirclePos.z),
  radiusM: 18,
  status: 'VERIFIED',
  note: 'Exact Hostel Circle Bus Stop node (shelter=yes, lit=yes, bench=yes, bin=yes).',
};

// Verified & Pending Food / Service POIs
const foodAndServicePois = [
  { id: 'IITH-POI-CHAI-AMRUTH', name: 'Chai Amruth', kind: 'cafe', osmNodeId: 11801404855, pos: { x: -62.73, z: -731.13 }, status: 'VERIFIED' },
  { id: 'IITH-POI-AMUL', name: 'Amul Ice Cream Parlour', kind: 'food', osmNodeId: 11813537800, pos: { x: 334.79, z: -469.63 }, status: 'VERIFIED' },
  { id: 'IITH-POI-DOMINOS', name: "Domino's Pizza", kind: 'food', osmNodeId: 11801416080, pos: { x: 374.67, z: -508.0 }, status: 'VERIFIED' },
  { id: 'IITH-POI-ROLLZONE', name: 'Roll Zone', kind: 'food', osmNodeId: 11801416081, pos: { x: 375.06, z: -520.44 }, status: 'VERIFIED' },
  { id: 'IITH-POI-APOLLO', name: 'Apollo Pharmacy', kind: 'pharmacy', osmNodeId: 6956976770, pos: { x: 299.52, z: -550.84 }, status: 'VERIFIED' },
  { id: 'IITH-POI-HEALTH', name: 'IIT Hyderabad Healthcenter', kind: 'clinic', osmNodeId: 6957016211, pos: { x: 285.85, z: -550.56 }, status: 'VERIFIED' },
  { id: 'IITH-POI-SALON', name: 'Glo Unisex Salon Spa', kind: 'shop', osmNodeId: 6953222190, pos: { x: 352.75, z: -450.07 }, status: 'VERIFIED' },
  // Pending kiosk markers from schematic campus map south of Hostel Circle
  { id: 'IITH-POI-WET-CANTEEN', name: 'Wet Canteen', kind: 'canteen', osmNodeId: null, pos: { x: 205.0, z: -462.0 }, status: 'PENDING_VERIFICATION' },
  { id: 'IITH-POI-NESCAFE', name: 'NESCAFÉ Outlet', kind: 'cafe', osmNodeId: null, pos: { x: 162.0, z: -474.0 }, status: 'PENDING_VERIFICATION' },
].map((p) => ({
  ...p,
  coordinates: toLL(p.pos.x, p.pos.z),
  position: { x: p.pos.x, y: 0, z: p.pos.z },
}));

// Compute Sector 02 bounding envelope
const allX = [...sectorBuildings.flatMap((b) => b.polygon.map((p) => p.x)), hostelCirclePos.x];
const allZ = [...sectorBuildings.flatMap((b) => b.polygon.map((p) => p.z)), hostelCirclePos.z];
const bounds = {
  minX: Number((Math.min(...allX) - 45).toFixed(1)),
  maxX: Number((Math.max(...allX) + 45).toFixed(1)),
  minZ: Number((Math.min(...allZ) - 45).toFixed(1)),
  maxZ: Number((Math.max(...allZ) + 45).toFixed(1)),
};
bounds.centerX = Number(((bounds.minX + bounds.maxX) / 2).toFixed(1));
bounds.centerZ = Number(((bounds.minZ + bounds.maxZ) / 2).toFixed(1));
bounds.widthM = Number((bounds.maxX - bounds.minX).toFixed(1));
bounds.depthM = Number((bounds.maxZ - bounds.minZ).toFixed(1));

// Clip real OSM roads, cycleways, bridges & paths inside Sector 02
const inPad = (p) => p.x >= bounds.minX - 25 && p.x <= bounds.maxX + 25 && p.z >= bounds.minZ - 25 && p.z <= bounds.maxZ + 25;
const sectorRoads = [];
for (const r of gis.roads) {
  let cur = [];
  for (let i = 0; i < r.points.length; i++) {
    const p = r.points[i];
    const prevIn = i > 0 && inPad(r.points[i - 1]);
    const nextIn = i < r.points.length - 1 && inPad(r.points[i + 1]);
    if (inPad(p) || prevIn || nextIn) cur.push(p);
    else if (cur.length >= 2) {
      sectorRoads.push({ id: `${r.id}-s${sectorRoads.length}`, osmId: r.osmId, name: r.name || 'Hostel Access', highway: r.highway, points: cur });
      cur = [];
    } else cur = [];
  }
  if (cur.length >= 2) {
    sectorRoads.push({ id: `${r.id}-s${sectorRoads.length}`, osmId: r.osmId, name: r.name || 'Hostel Access', highway: r.highway, points: cur });
  }
}

// Extract benches & boulders inside Sector 02
const benches = [];
for (const el of rawOsm.elements) {
  if (el.type === 'node' && el.tags?.amenity === 'bench') {
    const p = toXY(el.lat, el.lon);
    if (p.x >= bounds.minX && p.x <= bounds.maxX && p.z >= bounds.minZ && p.z <= bounds.maxZ) {
      benches.push({ osmId: el.id, name: el.tags.name || 'Bench', x: p.x, z: p.z });
    }
  }
}

// Build connected A* Pedestrian Walk Graph from Sector 02 walkable spines + building entrances
const walkNodes = [];
const walkEdges = [];
const addNode = (id, label, x, z, type = 'junction') => {
  walkNodes.push({ id, label, x: Number(x.toFixed(2)), z: Number(z.toFixed(2)), type });
};
const addEdge = (a, b, surface = 'paved_walkway') => {
  walkEdges.push({ from: a, to: b, surface, accessible: true });
};

// Core verified hubs along actual OSM walkways
addNode('HUB-CIRCLE', 'Hostel Circle', hostelCirclePos.x, hostelCirclePos.z, 'hub');
addNode('HUB-NEW-SPINE-S', 'New Hostels South Spine', -90, -648, 'spine');
addNode('HUB-NEW-SPINE-C', 'New Hostels Courtyard', -74, -745, 'spine');
addNode('HUB-NEW-SPINE-N', 'New Hostels North Spine', -68, -792, 'spine');
addNode('HUB-BRIDGE-E', 'New Mess - Acads Bridge', -120, -578, 'spine');
addNode('HUB-OLD-MESS-JCT', 'Mess A Plaza', 196, -638, 'spine');
addNode('HUB-OLD-WEST', 'Old Hostels West Spine', 228, -568, 'spine');
addNode('HUB-OLD-MID', 'Old Hostels Central Quad', 284, -568, 'spine');
addNode('HUB-OLD-EAST', 'Old Hostels East Spine', 332, -568, 'spine');
addNode('HUB-GIRLS-JCT', 'Old Girls Hostels Walk', 216, -455, 'spine');
addNode('HUB-ADD-N', 'Additional Hostels Path', 224, -775, 'spine');
addNode('HUB-HCU', 'HCU Pavilion Office', hcuLocation.position.x, hcuLocation.position.z, 'entrance');

// Backbone connections matching real paths (New Mess - Old Hostel, Hostel Circle - Old Hostel, etc.)
addEdge('HUB-CIRCLE', 'HUB-NEW-SPINE-S', 'road_sidewalk');
addEdge('HUB-NEW-SPINE-S', 'HUB-BRIDGE-E', 'covered_spine');
addEdge('HUB-NEW-SPINE-S', 'HUB-NEW-SPINE-C', 'plaza');
addEdge('HUB-NEW-SPINE-C', 'HUB-NEW-SPINE-N', 'plaza');
addEdge('HUB-NEW-SPINE-S', 'HUB-OLD-MESS-JCT', 'paved_walkway'); // OSM New Mess - Old Hostel
addEdge('HUB-CIRCLE', 'HUB-OLD-WEST', 'paved_walkway'); // OSM Hostel Circle - Old Hostel
addEdge('HUB-OLD-WEST', 'HUB-OLD-MESS-JCT', 'plaza');
addEdge('HUB-OLD-WEST', 'HUB-OLD-MID', 'plaza');
addEdge('HUB-OLD-MID', 'HUB-OLD-EAST', 'plaza');
addEdge('HUB-OLD-EAST', 'HUB-HCU', 'plaza');
addEdge('HUB-CIRCLE', 'HUB-GIRLS-JCT', 'paved_walkway');
addEdge('HUB-OLD-MESS-JCT', 'HUB-ADD-N', 'road_sidewalk');

// Connect every Sector 02 building to nearest spine hub
const spineIds = ['HUB-CIRCLE', 'HUB-NEW-SPINE-S', 'HUB-NEW-SPINE-C', 'HUB-NEW-SPINE-N', 'HUB-OLD-MESS-JCT', 'HUB-OLD-WEST', 'HUB-OLD-MID', 'HUB-OLD-EAST', 'HUB-GIRLS-JCT', 'HUB-ADD-N'];
for (const b of sectorBuildings) {
  addNode(b.entranceNodeId, b.shortName, b.position.x, b.position.z, 'entrance');
  let bestId = spineIds[0];
  let bestD = Infinity;
  for (const sid of spineIds) {
    const s = walkNodes.find((n) => n.id === sid);
    const d = Math.hypot(s.x - b.position.x, s.z - b.position.z);
    if (d < bestD) { bestD = d; bestId = sid; }
  }
  addEdge(b.entranceNodeId, bestId, 'paved_walkway');
}
for (const p of foodAndServicePois) {
  const nid = `S02-NODE-${p.id}`;
  addNode(nid, p.name, p.pos.x, p.pos.z, 'poi');
  let bestId = 'HUB-CIRCLE';
  let bestD = Infinity;
  for (const sid of spineIds) {
    const s = walkNodes.find((n) => n.id === sid);
    const d = Math.hypot(s.x - p.pos.x, s.z - p.pos.z);
    if (d < bestD) { bestD = d; bestId = sid; }
  }
  addEdge(nid, bestId, 'paved_walkway');
}

// HCU official inventory reconciliation (preserving exact 23 vs 24 discrepancy!)
const inventoryReport = {
  title: 'IITH Official HCU Hostel Inventory Reconciliation',
  source: 'https://hostel.iith.ac.in/',
  discrepancyNote: 'HCU homepage states "23 hostel blocks (16 boys and 6 girls)" — arithmetic sum 16+6=22, NOT 23. Detailed published list contains 8 girls entries and 16 boys entries, with KAPILA listed in both (23 unique names / 24 list entries).',
  officialGirlsNames: ['Aryabhatta', 'Bhaskara', 'Maitreyi', 'Gargi', 'Kalpana Chawla', 'Anandi', 'Sarojini Naidu', 'Kapila (Project Staff & Interns)'],
  officialBoysNames: ['Charaka', 'Susruta', 'Kautilya', 'Vyasa', 'Brahmagupta', 'Varahamihira', 'Ramanuja', 'Vivekananda', 'SN Bose', 'Ramanujan', 'Raman', 'Kalam', 'Bhabha', 'Sarabhai', 'Visweswaraya', 'Kapila (Project Staff & Interns)'],
  osmDataQuirks: [
    'All 8 New Hostel OSM ways (1270804253–1270804260) contain copy-pasted tag addr:housename="Gargi" despite distinct hostel names.',
    'Ramanuja Hostel appears twice in OSM: way/1270804258 (New Hostels, 10F leaf) and way/1021365358 (Additional Hostels east, 4-vert box).',
    'Blocks C, D, F, G in Old Hostels lack scholar names in OSM and remain mapped as Hostel Block C/D/F/G pending ground signage.',
  ],
  physicalBuildingsCount: sectorBuildings.length,
  unmappedOfficialNames: ['Charaka', 'Susruta', 'Vyasa', 'Brahmagupta', 'Vivekananda', 'SN Bose', 'Ramanujan', 'Kalpana Chawla', 'Anandi', 'Sarojini Naidu'],
};

const boundaryGeoJson = {
  type: 'FeatureCollection',
  name: 'IITH_Sector_02_Boundary',
  features: [{
    type: 'Feature',
    properties: { sector: 'Sector 02 — Residential & Hostel Zone', license: 'ODbL 1.0 (OSM derived)' },
    geometry: {
      type: 'Polygon',
      coordinates: [[
        [toLL(bounds.minX, bounds.minZ).lon, toLL(bounds.minX, bounds.minZ).lat],
        [toLL(bounds.maxX, bounds.minZ).lon, toLL(bounds.maxX, bounds.minZ).lat],
        [toLL(bounds.maxX, bounds.maxZ).lon, toLL(bounds.maxX, bounds.maxZ).lat],
        [toLL(bounds.minX, bounds.maxZ).lon, toLL(bounds.minX, bounds.maxZ).lat],
        [toLL(bounds.minX, bounds.minZ).lon, toLL(bounds.minX, bounds.minZ).lat],
      ]],
    },
  }],
};

const roadsGeoJson = {
  type: 'FeatureCollection',
  name: 'IITH_Sector_02_Roads_And_Paths',
  features: sectorRoads.map((r) => ({
    type: 'Feature',
    properties: { id: r.id, osmId: r.osmId, name: r.name, highway: r.highway },
    geometry: { type: 'LineString', coordinates: r.points.map((p) => { const ll = toLL(p.x, p.z); return [ll.lon, ll.lat]; }) },
  })),
};

const buildingsPayload = {
  metadata: {
    sector: 'Sector 02 — Residential & Hostel Zone',
    originLat: ORIGIN_LAT,
    originLon: ORIGIN_LON,
    bounds,
    generatedAt: new Date().toISOString(),
    verificationCounts: {
      VERIFIED: sectorBuildings.filter((b) => b.status === 'VERIFIED').length,
      PARTIALLY_VERIFIED: sectorBuildings.filter((b) => b.status === 'PARTIALLY_VERIFIED').length,
      PENDING_VERIFICATION: sectorBuildings.filter((b) => b.status === 'PENDING_VERIFICATION').length,
    },
  },
  buildings: sectorBuildings,
  hcu: hcuLocation,
  hostelCircle,
  foodAndServicePois,
};

const writeBoth = (file, obj) => {
  const s = JSON.stringify(obj, null, 2);
  fs.writeFileSync(path.join(OUT_APP, file), s, 'utf8');
  fs.writeFileSync(path.join(OUT_PKG, file), s, 'utf8');
};

writeBoth('sector_02_buildings.json', buildingsPayload);
writeBoth('sector_02_locations.json', { metadata: buildingsPayload.metadata, buildings: sectorBuildings.map(({ id, name, shortName, category, cluster, coordinates, position, status, entranceNodeId }) => ({ id, name, shortName, category, cluster, coordinates, position, status, entranceNodeId })), hcu: hcuLocation, hostelCircle, pois: foodAndServicePois });
writeBoth('sector_02_context.json', { bounds, roads: sectorRoads, benches });
writeBoth('sector_02_walk_graph.json', { nodes: walkNodes, edges: walkEdges });
writeBoth('sector_02_roads.geojson', roadsGeoJson);
writeBoth('sector_02_boundary.geojson', boundaryGeoJson);
writeBoth('sector_02_building_inventory.json', inventoryReport);
writeBoth('sector_02_existing_assets_audit.json', {
  note: 'IITH_Campus360_Buildings.glb and IITH_Campus360_First_Asset_Collection.zip were not present in workspace; extracted live from Overpass API /tmp/iith_osm_raw.json.',
  matchedOsmBuildings: sectorBuildings.length,
  osmRoadsAndPathsClipped: sectorRoads.length,
  osmBenches: benches.length,
});
writeBoth('sector_02_geography_validation.json', {
  coordinateDatum: { originLat: ORIGIN_LAT, originLon: ORIGIN_LON, campusWayId: 305851274 },
  mapOrientationNote: 'Official schematic PDF campus map has North pointing RIGHT; all vectors here are registered to true North (-Z) from surveyed OSM coordinates.',
  clusterCentroids: {
    new_hostels: { count: 8, approxCenterXZ: [-84, -733] },
    old_hostels: { count: 8, approxCenterXZ: [274, -574] },
    old_girls_hostels: { count: 2, approxCenterXZ: [217, -413] },
    additional_hostels: { count: 2, approxCenterXZ: [262, -800] },
    hostel_circle: hostelCirclePos,
    mess_a: { x: 206.01, z: -668.02 },
    mess_b: { x: -104.25, z: -619.27 },
  },
  inventoryDiscrepancies: inventoryReport.discrepancyNote,
  osmDataQuirks: inventoryReport.osmDataQuirks,
});

console.log('Sector 02 GIS export complete:');
console.log('  Buildings:', sectorBuildings.length, buildingsPayload.metadata.verificationCounts);
console.log('  Roads/Paths:', sectorRoads.length, '| Benches:', benches.length);
console.log('  Walk graph:', walkNodes.length, 'nodes,', walkEdges.length, 'edges');
console.log('  Bounds:', bounds);
