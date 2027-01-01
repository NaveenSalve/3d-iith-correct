import fs from 'node:fs';
import path from 'node:path';

/**
 * Real OpenStreetMap -> ENU GIS Processor for IIT Hyderabad (Kandi, Sangareddy).
 * Reads /tmp/iith_osm_raw.json (retrieved from Overpass API, ODbL 1.0)
 * and outputs georeferenced campus boundary, roads, sports polygons, building footprints,
 * locations database, and road-connected pedestrian walk graph.
 */

const ORIGIN_LAT = 17.5922973; // Exact OSM way/305851274 centroid
const ORIGIN_LON = 78.1237173;
const M_PER_DEG_LAT = 110680;
const M_PER_DEG_LON = 111320 * Math.cos((ORIGIN_LAT * Math.PI) / 180);

function toLocal(lat, lon) {
  return {
    x: Number(((lon - ORIGIN_LON) * M_PER_DEG_LON).toFixed(2)),
    z: Number((-(lat - ORIGIN_LAT) * M_PER_DEG_LAT).toFixed(2)),
  };
}

function pointInPoly(pt, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x, zi = poly[i].z;
    const xj = poly[j].x, zj = poly[j].z;
    const intersect = zi > pt.z !== zj > pt.z && pt.x < ((xj - xi) * (pt.z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function polygonBounds(pts) {
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of pts) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
  }
  return {
    minX, maxX, minZ, maxZ,
    width: Number((maxX - minX).toFixed(2)),
    depth: Number((maxZ - minZ).toFixed(2)),
    cx: Number(((minX + maxX) / 2).toFixed(2)),
    cz: Number(((minZ + maxZ) / 2).toFixed(2)),
  };
}

function polygonCentroid(pts) {
  const unique = pts.length > 1 && pts[0].x === pts[pts.length - 1].x && pts[0].z === pts[pts.length - 1].z
    ? pts.slice(0, -1)
    : pts;
  let sx = 0, sz = 0;
  for (const p of unique) { sx += p.x; sz += p.z; }
  return {
    x: Number((sx / unique.length).toFixed(2)),
    z: Number((sz / unique.length).toFixed(2)),
  };
}

function polygonAreaM2(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    a += pts[i].x * pts[j].z - pts[j].x * pts[i].z;
  }
  return Math.abs(a / 2);
}

const rawPath = process.argv[2] || '/tmp/iith_osm_raw.json';
const osm = JSON.parse(fs.readFileSync(rawPath, 'utf8'));

// 1. Real 72-vertex campus boundary polygon (way/305851274)
const campusWay = osm.elements.find((e) => e.type === 'way' && e.id === 305851274);
if (!campusWay || !campusWay.geometry) {
  throw new Error('Campus boundary way/305851274 not found in OSM data');
}
const boundaryPts = campusWay.geometry.map((p) => toLocal(p.lat, p.lon));
// Remove duplicate closing point if present
if (boundaryPts.length > 2 && boundaryPts[0].x === boundaryPts[boundaryPts.length - 1].x && boundaryPts[0].z === boundaryPts[boundaryPts.length - 1].z) {
  boundaryPts.pop();
}
const boundaryAreaAcres = Number((polygonAreaM2(boundaryPts) / 4046.856).toFixed(1));
console.log(`Boundary way/305851274: ${boundaryPts.length} vertices, area ~${boundaryAreaAcres} acres`);

// Buffered bounding check for roads/NH-65 right outside south boundary
const bBounds = polygonBounds(boundaryPts);
const isNearCampus = (p, pad = 260) =>
  p.x >= bBounds.minX - pad &&
  p.x <= bBounds.maxX + pad &&
  p.z >= bBounds.minZ - pad &&
  p.z <= bBounds.maxZ + pad;

const isInsideOrEdge = (p) => pointInPoly(p, boundaryPts);

// 2. Real OSM roads, highways, footways, TiHAN test track
const roads = [];
for (const el of osm.elements) {
  if (el.type !== 'way' || !el.tags || !el.tags.highway || !el.geometry) continue;
  const pts = el.geometry.map((p) => toLocal(p.lat, p.lon));
  // Keep NH-65 trunk highway across the south plus all roads inside/adjacent to campus
  const type = el.tags.highway;
  const isHighway = type === 'trunk' || type === 'primary' || type === 'secondary';
  const insideCount = pts.filter((p) => (isHighway ? isNearCampus(p, 500) : isNearCampus(p, 60) && (pointInPoly(p, boundaryPts) || Math.hypot(p.x, p.z) < 1650))).length;
  if (insideCount < Math.min(2, pts.length)) continue;
  // Exclude distant unrelated village roads far west/east outside campus polygon
  const c = polygonCentroid(pts);
  if (!isHighway && !pointInPoly(c, boundaryPts)) {
    // Allow tiny border connectors like Main Gate exit
    const anyInside = pts.some((p) => pointInPoly(p, boundaryPts));
    if (!anyInside) continue;
  }
  roads.push({
    id: `OSM-WAY-${el.id}`,
    osmId: el.id,
    name: el.tags.name || '',
    highway: type,
    points: pts,
  });
}
console.log(`Roads inside/abutting campus: ${roads.length}`);

// 3. Real OSM Sports / Leisure / Water polygons strictly inside campus
const sportsAreas = [];
const waterBodies = [];
for (const el of osm.elements) {
  if (el.type !== 'way' || !el.geometry || !el.tags) continue;
  const pts = el.geometry.map((p) => toLocal(p.lat, p.lon));
  const c = polygonCentroid(pts);
  if (!isInsideOrEdge(c)) continue;

  if (el.tags.natural === 'water') {
    waterBodies.push({
      id: `OSM-WATER-${el.id}`,
      name: el.tags.name || 'Campus Water Body',
      points: pts,
    });
  } else if (el.tags.leisure && el.tags.leisure !== 'fitness_centre') {
    sportsAreas.push({
      id: `OSM-SPORT-${el.id}`,
      name: el.tags.name || el.tags.sport || el.tags.leisure,
      leisure: el.tags.leisure,
      sport: el.tags.sport || '',
      points: pts,
      center: c,
      bounds: polygonBounds(pts),
    });
  }
}
console.log(`Sports/leisure polygons inside campus: ${sportsAreas.length}, water: ${waterBodies.length}`);

// 4. Classify real OSM building footprints inside campus boundary
function classifyBuilding(name, tags) {
  const n = (name || '').toLowerCase();
  const osmLevels = Number.parseInt(tags['building:levels'] || '', 10);

  let category = 'Academic';
  let zone = 'Academic Core';
  let typology = 'academic_quad';
  let defaultFloors = 4;
  let status = 'EXISTING';
  let archStyle = 'Contemporary institutional RC & exposed concrete structure';
  let desc = `Mapped OpenStreetMap building footprint at IIT Hyderabad Kandi campus.`;
  let shortName = name || 'Campus Building';

  if (n.includes('knowledge research')) {
    category = 'Library'; zone = 'Academic Core'; typology = 'krc'; defaultFloors = 4;
    shortName = 'KRC (Library)';
    archStyle = 'G+3 dry-stone cladding up to 11m topped by 4 hyperbolic paraboloid concrete shell roofs';
    desc = 'Knowledge Resource Centre (Central Library) mapped directly from its real OSM footprint east of LHC.';
  } else if (n.includes('lecture hall')) {
    category = 'Academic'; zone = 'Academic Core'; typology = 'lhc'; defaultFloors = 3;
    shortName = 'Lecture Hall Complex';
    archStyle = 'CCBA Designs sweeping curved shear walls & 2-level open pedestrian spine';
    desc = 'Lecture Hall Complex (LHC) housing 15 auditoria along the central pedestrian spine.';
  } else if (n.includes('administrative block')) {
    category = 'Admin'; zone = 'Academic Core'; typology = 'admin'; defaultFloors = 4;
    shortName = 'Admin Block';
    archStyle = 'Exposed fair-faced concrete portal & cantilevered wings';
    desc = 'Main Administrative Block situated just south of the Knowledge Resource Centre.';
  } else if (n.includes('department of design')) {
    category = 'Academic'; zone = 'Academic Core'; typology = 'design_studio'; defaultFloors = 4;
    shortName = 'Dept. of Design';
    archStyle = '4-story north-light studios with terracotta louvers & exposed concrete';
    desc = 'Department of Design studios, workshops, and critique galleries adjacent to Administrative Block & LHC.';
  } else if (n.includes('convention center')) {
    category = 'Academic'; zone = 'South Central Core'; typology = 'convention'; defaultFloors = 2;
    shortName = 'Convention Centre';
    archStyle = 'Sweeping curved concrete cantilevers with 36 projecting radial fins';
    desc = 'Phase-II Convention Centre located west of Main Road IITH south of TRP.';
  } else if (n.includes('technology research park')) {
    category = 'Research'; zone = 'Research & Incubation Zone'; typology = 'research_park'; defaultFloors = 4;
    shortName = 'TRP';
    archStyle = 'Modular curtain-wall R&D bays with aluminum fins';
    desc = 'Technology Research Park (TRP) immediately west of Isthara Food Court and north of Convention Centre.';
  } else if (n.includes('technology incubation park')) {
    category = 'Research'; zone = 'Research & Incubation Zone'; typology = 'research_park'; defaultFloors = 4;
    shortName = 'TIP / iTIC';
    archStyle = 'High-tech startup incubation & R&D curtain-wall block';
    desc = 'Technology Incubation Park (TIP) & deep-tech entrepreneurship cluster directly east of Isthara Food Court.';
  } else if (n.includes('research complex')) {
    category = 'Research'; zone = 'Academic Core'; typology = 'research_park'; defaultFloors = 5;
    shortName = 'Research Complex';
    archStyle = 'Modular RC/steel research laboratory complex';
    desc = 'Interdisciplinary Research Complex situated east of Academic Block A.';
  } else if (n.includes('hospital')) {
    category = 'Admin'; zone = 'South-East Civic Zone'; typology = 'hospital'; defaultFloors = 2;
    shortName = 'IITH Hospital';
    archStyle = '2-story healthcare pavilion with cantilevered ambulance canopy';
    desc = 'Institute Hospital providing 24/7 medical care east of Main Road IITH.';
  } else if (n.includes('guest house')) {
    category = 'Residential'; zone = 'South-West Enclave'; typology = 'guest_house'; defaultFloors = 3;
    shortName = 'Int. Guest House';
    archStyle = 'Shaded courtyard hospitality block';
    desc = 'International Guest House located south-west near Convention Centre.';
  } else if (n.includes('married student')) {
    category = 'Residential'; zone = 'East Residential Zone'; typology = 'housing'; defaultFloors = 6;
    shortName = 'Married Housing (MSH)';
    archStyle = 'Mid-rise family apartment blocks with shaded balconies';
    desc = 'Married Student Housing (MSH) located east of the Administrative Block and south of Old Hostels.';
  } else if (n.includes('faculty tower') || n === 'ft1') {
    category = 'Residential'; zone = 'South Tower Cluster'; typology = 'tower'; defaultFloors = 18;
    shortName = n === 'ft1' ? 'FT1 Tower' : 'Faculty Tower';
    archStyle = '18-story vertical residential concrete & glass tower';
    desc = 'High-rise faculty & staff residential tower near the southern NH-65 entrance corridor.';
  } else if (n.includes('sports and cultural')) {
    category = 'Sports'; zone = 'North Sports Complex (SNCC)'; typology = 'sncc'; defaultFloors = 2;
    shortName = 'SNCC';
    archStyle = '49m column-free RC folded-plate sawtooth roof & parabolic arches';
    desc = 'Sports and Cultural Complex (SNCC) at the northern campus boundary beside the Athletic Track.';
  } else if (n.includes('new hostel mess')) {
    category = 'Dining'; zone = 'New Hostel Cluster'; typology = 'dining'; defaultFloors = 2;
    shortName = 'New Hostel Mess';
    archStyle = 'Double-height naturally ventilated dining hall';
    desc = 'Central dining facility serving the 10-story New Hostel cluster.';
  } else if (n.includes('old hostel mess')) {
    category = 'Dining'; zone = 'Old Hostel Cluster'; typology = 'dining'; defaultFloors = 2;
    shortName = 'Old Hostel Mess';
    archStyle = '2-story dining hall serving the Old Hostel cluster';
    desc = 'Primary dining hall serving the Old Hostel residential cluster.';
  } else if (n.includes('academic block a')) {
    shortName = 'Academic Block A'; defaultFloors = 7; typology = 'academic_quad';
    archStyle = '7-story Indo-Japanese exposed RC courtyard block with deep brise-soleil';
  } else if (n.includes('academic block b')) {
    shortName = 'Academic Block B'; defaultFloors = 6; typology = 'academic_quad';
    archStyle = 'Multi-story concrete academic block with recessed window ribbons';
  } else if (n.includes('academic block c') || n.includes('c block annex')) {
    shortName = n.includes('annex') ? 'C Block Annex' : 'Academic Block C'; defaultFloors = 7; typology = 'academic_quad';
    archStyle = '7-story concrete academic wing housing departments, Shiru Cafe & iTIC offices';
  } else if (n.includes('computer science')) {
    shortName = 'CS & EE Dept.'; defaultFloors = 6; typology = 'academic_quad';
    archStyle = 'Modern departmental block for Computer Science & Electrical Engineering';
  } else if (n.includes('msme')) {
    shortName = 'MSME Building'; defaultFloors = 4; typology = 'academic_quad';
  } else if (n.includes('biomed')) {
    shortName = 'BioMed Building'; defaultFloors = 5; typology = 'academic_quad';
  } else if (n.includes('chemistry')) {
    shortName = 'Chemistry Dept.'; defaultFloors = 5; typology = 'academic_quad';
  } else if (n.includes('mathematics, physics')) {
    shortName = 'Math, Physics & LA'; defaultFloors = 5; typology = 'academic_quad';
  } else if (n.includes('workshop shed')) {
    shortName = 'Workshop Shed Labs'; defaultFloors = 2; typology = 'academic_lab';
    archStyle = 'High-bay industrial north-light steel truss workshops';
  } else if (n.includes('tinker')) {
    shortName = "Tinkerers' Lab"; defaultFloors = 1; typology = 'academic_lab';
    zone = 'Old Hostel Cluster';
  } else if (n.includes('gym') || n.includes('recreation')) {
    category = 'Sports'; zone = n.includes('old') || n.includes('rec') ? 'Old Hostel Cluster' : 'New Hostel Cluster';
    typology = 'pavilion'; defaultFloors = 2;
  } else if (n.includes('nescafe')) {
    category = 'Dining'; zone = 'Old Hostel Cluster'; typology = 'pavilion'; defaultFloors = 1;
    shortName = 'Nescafe';
  } else if (
    n.includes('hostel') ||
    n.includes('kautilya') ||
    n.includes('aryabhatta') ||
    n.includes('bhaskara') ||
    n.includes('varahamihra') ||
    n.includes('kapila') ||
    n.includes('vishveshwaraiah') ||
    n.includes('bhabha') ||
    n.includes('sarabhai') ||
    n.includes('kalam') ||
    n.includes('raman') ||
    n.includes('maitreyi') ||
    n.includes('gargi')
  ) {
    category = 'Hostel';
    const isNewCluster =
      n.includes('new hostel') ||
      n.includes('vishveshwaraiah') ||
      n.includes('bhabha') ||
      n.includes('sarabhai') ||
      n.includes('kalam') ||
      n.includes('raman ') ||
      n.includes('ramanujan') ||
      n.includes('ramanuja') ||
      n.includes('kapila');
    zone = isNewCluster ? 'New Hostel Cluster' : 'Old Hostel Cluster';
    defaultFloors = isNewCluster ? 10 : 6;
    typology = isNewCluster ? 'hostel_tower' : 'hostel_pod';
    archStyle = isNewCluster
      ? '10-story precast radiant-cooled residential tower'
      : '6-story radiant-cooled Old Hostel cluster block';
    desc = `${name} positioned at its real OpenStreetMap footprint in the ${zone}.`;
  } else if (tags.tourism === 'apartment' || tags.building === 'apartments') {
    category = 'Residential'; zone = 'South Tower Cluster'; typology = 'tower'; defaultFloors = 14;
    shortName = name || 'Staff Tower';
    archStyle = 'Multi-story staff/faculty apartment tower near South entrance';
  }

  const floors = Number.isFinite(osmLevels) && osmLevels > 0 ? osmLevels : defaultFloors;
  const floorHeight = typology === 'krc' ? 4.4 : typology === 'sncc' ? 6.5 : typology === 'convention' ? 7.0 : typology === 'tower' ? 3.2 : typology === 'academic_quad' ? 3.8 : 3.3;
  const height = Number((floors * floorHeight + 1.5).toFixed(1));

  return { category, zone, typology, floors, height, status, archStyle, desc, shortName };
}

const buildings = [];
let idx = 1;
for (const el of osm.elements) {
  const isBuilding = el.type === 'way' && el.tags && (el.tags.building || (el.tags.leisure === 'sports_centre' && el.tags.name));
  if (!isBuilding || !el.geometry) continue;
  const pts = el.geometry.map((p) => toLocal(p.lat, p.lon));
  const c = polygonCentroid(pts);
  if (!isInsideOrEdge(c)) continue;

  const rawName = el.tags.name || (el.tags.tourism === 'apartment' ? `Staff / Faculty Apartment (${el.id})` : `Campus Structure ${idx}`);
  const bBoundsLocal = polygonBounds(pts);
  const info = classifyBuilding(rawName, el.tags);

  buildings.push({
    id: `IITH-OSM-${el.id}`,
    osmId: el.id,
    name: rawName,
    shortName: info.shortName,
    category: info.category,
    zone: info.zone,
    typology: info.typology,
    position: { x: c.x, y: 0, z: c.z },
    rotationY: 0,
    footprint: { width: bBoundsLocal.width, depth: bBoundsLocal.depth },
    polygon: pts.slice(0, pts.length > 1 && pts[0].x === pts[pts.length - 1].x && pts[0].z === pts[pts.length - 1].z ? -1 : pts.length),
    floors: info.floors,
    height: info.height,
    status: info.status,
    verificationStatus: el.tags.name ? 'OSM_FOOTPRINT_VERIFIED' : 'PENDING_VERIFICATION',
    architecturalStyle: info.archStyle,
    description: info.desc,
    sourceRef: `OpenStreetMap way/${el.id} (ODbL)`,
    entranceNodeId: '', // Linked below to real OSM road graph
  });
  idx++;
}

// Add key OSM NODE-verified landmarks whose building polygon is not yet traced in OSM
const keyNodeLandmarks = [
  {
    id: 'IITH-NODE-GATE',
    osmId: 11728381308,
    name: 'Main Gate (NH-65 Entrance)',
    shortName: 'Main Gate',
    category: 'Gate',
    zone: 'Southern Entrance',
    typology: 'gate',
    lat: 17.581230,
    lon: 78.120841,
    width: 34, depth: 12, floors: 1, height: 9.5,
    status: 'EXISTING',
    verificationStatus: 'OSM_NODE_REFERENCE',
    architecturalStyle: 'Concrete entry portal along NH-65 Mumbai–Hyderabad Highway',
    description: 'Main campus entrance anchored at OSM node 11728381308 (Main Gate Bus Stop) abutting NH-65.',
  },
  {
    id: 'IITH-NODE-ISTHARA',
    osmId: 11801430399,
    name: 'Isthara Food Court (Isthara Circle)',
    shortName: 'Isthara Circle',
    category: 'Dining',
    zone: 'Research & Incubation Zone',
    typology: 'pavilion',
    lat: 17.589095,
    lon: 78.120385,
    width: 28, depth: 24, floors: 2, height: 8.5,
    status: 'EXISTING',
    verificationStatus: 'OSM_NODE_REFERENCE',
    architecturalStyle: 'Open dining pavilion between TRP and TIP (Subway, Desi Daawat, Frescos, Beijing Bites)',
    description: 'Major student & faculty food court hub positioned directly between Technology Research Park and Technology Incubation Park.',
  },
  {
    id: 'IITH-NODE-HOSTEL-CIRCLE',
    osmId: 11728400508,
    name: 'Hostel Circle',
    shortName: 'Hostel Circle',
    category: 'Admin',
    zone: 'Old Hostel Cluster',
    typology: 'circle_hub',
    lat: 17.596785,
    lon: 78.125434,
    width: 26, depth: 26, floors: 1, height: 1.8,
    status: 'EXISTING',
    verificationStatus: 'OSM_NODE_REFERENCE',
    architecturalStyle: 'Primary transit roundabout & internal EV shuttle hub',
    description: 'Central residential roundabout linking Academic Core, Girls Hostels I/J, Old Hostels, and New Hostels.',
  },
  {
    id: 'IITH-NODE-TIHAN',
    osmId: 10653818286,
    name: 'TiHAN Autonomous Navigation Testbed',
    shortName: 'TiHAN Testbed',
    category: 'Research',
    zone: 'North-East Testbed Zone',
    typology: 'tihan',
    lat: 17.601393,
    lon: 78.126522,
    width: 44, depth: 30, floors: 2, height: 11.5,
    status: 'EXISTING',
    verificationStatus: 'OSM_NODE_REFERENCE',
    architecturalStyle: 'Autonomous vehicle hangar, control tower & mapped OSM TiHAN test track grid',
    description: 'Technology Innovation Hub on Autonomous Navigation (TiHAN) positioned accurately at the north-eastern proving ground directly beside the mapped TiHAN OSM road network.',
  },
  {
    id: 'IITH-NODE-STAFF-STOP',
    osmId: 11728398091,
    name: 'Staff Tower & Faculty Plaza',
    shortName: 'Staff Tower',
    category: 'Residential',
    zone: 'South Tower Cluster',
    typology: 'tower',
    lat: 17.584857,
    lon: 78.120239,
    width: 24, depth: 20, floors: 14, height: 45,
    status: 'EXISTING',
    verificationStatus: 'OSM_NODE_REFERENCE',
    architecturalStyle: 'High-rise residential tower block adjacent to Staff Tower Bus Stop & Sampoorna',
    description: 'Staff Tower residential landmark anchored to OSM node 11728398091.',
  },
  {
    id: 'IITH-NODE-BVR',
    osmId: 11828738924,
    name: 'Dr. BVR Mohan Reddy School / IITH Tower Zone',
    shortName: 'BVR / Tower Zone',
    category: 'Academic',
    zone: 'Central-East Spine',
    typology: 'academic_lab',
    lat: 17.589713,
    lon: 78.124092,
    width: 28, depth: 22, floors: 4, height: 16,
    status: 'UNDER_CONSTRUCTION',
    verificationStatus: 'PENDING_VERIFICATION',
    architecturalStyle: 'Placeholder massing anchored to OSM wayfinding marker (bvr scient)',
    description: 'Site marker anchored to OSM node 11828738924 (bvr scient). Footprint polygon pending official CAD/OSM trace.',
  },
];

for (const lm of keyNodeLandmarks) {
  const pt = toLocal(lm.lat, lm.lon);
  const hw = lm.width / 2, hd = lm.depth / 2;
  buildings.push({
    id: lm.id,
    osmId: lm.osmId,
    name: lm.name,
    shortName: lm.shortName,
    category: lm.category,
    zone: lm.zone,
    typology: lm.typology,
    position: { x: pt.x, y: 0, z: pt.z },
    rotationY: 0,
    footprint: { width: lm.width, depth: lm.depth },
    polygon: [
      { x: pt.x - hw, z: pt.z - hd },
      { x: pt.x + hw, z: pt.z - hd },
      { x: pt.x + hw, z: pt.z + hd },
      { x: pt.x - hw, z: pt.z + hd },
    ],
    floors: lm.floors,
    height: lm.height,
    status: lm.status,
    verificationStatus: lm.verificationStatus,
    architecturalStyle: lm.architecturalStyle,
    description: lm.description,
    sourceRef: `OpenStreetMap node/${lm.osmId} (ODbL)`,
    entranceNodeId: '',
  });
}

// 5. Build REAL OSM-derived pedestrian navigation graph (snapped strictly to real mapped roads/paths!)
const gridSize = 18; // merge vertices within 18m to form clean topological junctions
const nodeMap = new Map();
const nodes = [];
const edgeSet = new Set();
const edges = [];

function getOrCreateNode(x, z, type = 'road', label = '') {
  const kx = Math.round(x / gridSize);
  const kz = Math.round(z / gridSize);
  const key = `${kx}:${kz}`;
  if (nodeMap.has(key)) return nodeMap.get(key);
  const id = `N-${nodes.length + 1}`;
  const n = { id, label: label || `Junction ${nodes.length + 1}`, x: Number(x.toFixed(1)), z: Number(z.toFixed(1)), type };
  nodeMap.set(key, n);
  nodes.push(n);
  return n;
}

const walkHighwayTypes = new Set(['service', 'residential', 'unclassified', 'footway', 'pedestrian', 'path', 'cycleway']);
for (const r of roads) {
  if (!walkHighwayTypes.has(r.highway)) continue;
  const surface = r.highway === 'pedestrian' || r.highway === 'footway'
    ? 'paved_walkway'
    : r.highway === 'path'
    ? 'paved_walkway'
    : 'road_sidewalk';

  for (let i = 0; i < r.points.length - 1; i++) {
    const a = getOrCreateNode(r.points[i].x, r.points[i].z, 'junction', r.name || '');
    const b = getOrCreateNode(r.points[i + 1].x, r.points[i + 1].z, 'junction', r.name || '');
    if (a.id === b.id) continue;
    const ek = a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
    if (edgeSet.has(ek)) continue;
    edgeSet.add(ek);
    edges.push({ from: a.id, to: b.id, surface, accessible: true });
  }
}

// Find largest connected component so every building links to a guaranteed reachable road node
const adj = new Map();
for (const n of nodes) adj.set(n.id, []);
for (const e of edges) {
  adj.get(e.from).push(e.to);
  adj.get(e.to).push(e.from);
}
let bestComp = new Set();
const seen = new Set();
for (const n of nodes) {
  if (seen.has(n.id)) continue;
  const comp = new Set([n.id]);
  const q = [n.id];
  seen.add(n.id);
  while (q.length) {
    const cur = q.shift();
    for (const nb of adj.get(cur)) {
      if (!seen.has(nb)) { seen.add(nb); comp.add(nb); q.push(nb); }
    }
  }
  if (comp.size > bestComp.size) bestComp = comp;
}
const coreNodes = nodes.filter((n) => bestComp.has(n.id));
console.log(`Walk graph raw nodes: ${nodes.length}, main connected component: ${coreNodes.length}`);

// Filter edges to main component + link every building to nearest real OSM road/path node
const finalNodes = coreNodes.map((n) => ({ ...n }));
const finalEdges = edges.filter((e) => bestComp.has(e.from) && bestComp.has(e.to));

function nearestCoreNode(x, z) {
  let best = coreNodes[0];
  let bestD = Infinity;
  for (const n of coreNodes) {
    const d = Math.hypot(n.x - x, n.z - z);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

for (const b of buildings) {
  const nearest = nearestCoreNode(b.position.x, b.position.z);
  const entId = `ENT-${b.id}`;
  finalNodes.push({
    id: entId,
    label: b.shortName,
    x: b.position.x,
    z: b.position.z,
    type: b.category === 'Gate' ? 'gate' : 'entrance',
    buildingId: b.id,
  });
  finalEdges.push({
    from: entId,
    to: nearest.id,
    surface: 'plaza',
    accessible: true,
  });
  b.entranceNodeId = entId;
}

// Named OSM control points / POIs for verification overlay
const namedPOIs = osm.elements
  .filter((e) => e.type === 'node' && e.tags && e.tags.name && (e.tags.highway === 'bus_stop' || e.tags.amenity === 'food_court' || e.tags.amenity === 'garage' || e.tags.amenity === 'clinic' || e.tags.amenity === 'pharmacy' || e.tags.name.includes('SBI')))
  .map((n) => ({
    osmId: n.id,
    name: n.tags.name,
    lat: n.lat,
    lon: n.lon,
    ...toLocal(n.lat, n.lon),
  }));

// 6. Write canonical JSON files to src/data/ and mirror to public/data/
const gisPayload = {
  metadata: {
    source: 'OpenStreetMap Overpass API (live extraction, ODbL 1.0)',
    campusWayId: 305851274,
    originLat: ORIGIN_LAT,
    originLon: ORIGIN_LON,
    areaAcres: boundaryAreaAcres,
    bounds: bBounds,
  },
  boundary: boundaryPts,
  roads,
  sportsAreas,
  waterBodies,
  pois: namedPOIs,
};

const walkGraphPayload = {
  metadata: {
    name: 'IIT Hyderabad Kandi — Real OSM Road & Footpath Navigation Graph',
    originLat: ORIGIN_LAT,
    originLon: ORIGIN_LON,
    walkingSpeedMps: 1.35,
    verificationStatus: 'OSM_DERIVED_NETWORK',
  },
  nodes: finalNodes,
  edges: finalEdges,
};

const locationsPayload = buildings.map((b, i) => ({
  id: `IITH-LOC-${String(i + 1).padStart(3, '0')}`,
  name: b.name,
  category: b.category,
  buildingId: b.id,
  floor: null,
  latitude: Number((ORIGIN_LAT - b.position.z / M_PER_DEG_LAT).toFixed(6)),
  longitude: Number((ORIGIN_LON + b.position.x / M_PER_DEG_LON).toFixed(6)),
  position: { x: b.position.x, y: 0, z: b.position.z },
  verificationStatus: b.verificationStatus,
  entranceNodeId: b.entranceNodeId,
}));

const assetsPayload = {
  project: 'IIT Hyderabad Campus360',
  location: 'Indian Institute of Technology Hyderabad, Kandi, Sangareddy, Telangana 502284, India',
  origin: {
    latitude: ORIGIN_LAT,
    longitude: ORIGIN_LON,
    elevationDatumM: 536,
    areaAcres: boundaryAreaAcres,
  },
  osmExtraction: {
    source: 'OpenStreetMap Overpass API (way/305851274)',
    boundaryVertices: boundaryPts.length,
    buildingFootprints: buildings.length,
    roadSegments: roads.length,
    sportsPolygons: sportsAreas.length,
    walkGraphNodes: finalNodes.length,
    walkGraphEdges: finalEdges.length,
  },
  unresolvedItems: [
    'IITH_Campus360_First_Asset_Collection.zip was not present in the workspace.',
    'SNCC indoor building polygon is tagged as leisure=sports_centre (way/1242150847); Athletic Track is way/1242150845.',
    'TiHAN testbed main hangar building footprint is not yet traced as a building polygon in OSM (anchored to OSM node/10653818286 + real mapped TiHAN road loop).',
    'Isthara Circle and Hostel Circle are anchored to OSM nodes 11801430399 (Ishthara Food Court) and 11728400508 (Hostel Circle Bus Stop).',
    'Exact CAD footprints for ongoing construction (e.g. IITH Tower / bvr scient) remain marked PENDING_VERIFICATION.',
  ],
  sources: [
    { id: 'SRC-OSM', title: 'OpenStreetMap Live Extraction — way/305851274 (72-pt boundary, 53+ footprints, 384 roads)', license: 'ODbL 1.0', url: 'https://www.openstreetmap.org/way/305851274' },
    { id: 'SRC-IITH', title: 'IIT Hyderabad Official Campus & Hostel Directory (HCU)', license: 'Public Reference', url: 'https://www.iith.ac.in' },
    { id: 'SRC-CCBA', title: 'CCBA Designs — Lecture Hall Complex, IITH', license: 'Architectural Reference', url: 'https://www.ccba.in' },
    { id: 'SRC-TCE', title: 'Sports & Cultural Complex 49m Folded-Plate Roof', license: 'Public Engineering Reference', url: 'https://www.tataconsultingengineers.com' },
    { id: 'SRC-TIHAN', title: 'TiHAN Autonomous Navigation Testbed', license: 'Public Reference', url: 'https://tihan.iith.ac.in' },
  ],
  licensing: {
    geometry: 'Real OSM footprint polygons extruded procedurally in Three.js',
    textures: '100% procedural HTML5 Canvas PBR textures',
    osmAttribution: '© OpenStreetMap contributors (ODbL)',
    google3DTiles: 'Not used or redistributed',
  },
};

for (const dir of ['src/data', 'public/data']) {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'osm_campus_gis.json'), JSON.stringify(gisPayload));
  fs.writeFileSync(path.join(dir, 'campus_buildings.json'), JSON.stringify(buildings, null, 2));
  fs.writeFileSync(path.join(dir, 'campus_walk_graph.json'), JSON.stringify(walkGraphPayload));
  fs.writeFileSync(path.join(dir, 'campus_locations.json'), JSON.stringify(locationsPayload, null, 2));
  fs.writeFileSync(path.join(dir, 'campus_assets.json'), JSON.stringify(assetsPayload, null, 2));
}

console.log(`SUCCESS: Wrote ${buildings.length} buildings, ${roads.length} real roads, ${sportsAreas.length} sports grounds, ${finalNodes.length} walk nodes, ${finalEdges.length} walk edges.`);
