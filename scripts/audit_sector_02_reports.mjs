import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve('Sector_02_Audit_Report');
const REPORTS = path.join(ROOT, 'reports');
const REFS = path.join(ROOT, 'references');
const COMPS = path.join(ROOT, 'comparisons');

for (const d of [
  REPORTS,
  REFS,
  path.join(COMPS, 'new_hostels'),
  path.join(COMPS, 'old_hostels'),
  path.join(COMPS, 'girls_hostels'),
  path.join(COMPS, 'dining'),
  path.join(COMPS, 'amenities'),
]) {
  fs.mkdirSync(d, { recursive: true });
}

const rawOsm = JSON.parse(fs.readFileSync('/tmp/iith_osm_raw.json', 'utf8'));
const s02 = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_buildings.json', 'utf8'));
const ctx = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_context.json', 'utf8'));
const walkGraph = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_walk_graph.json', 'utf8'));
const invRef = JSON.parse(fs.readFileSync('src/sector02/data/sector_02_building_inventory.json', 'utf8'));

const R = 6378137;
const lat0 = 17.5922973 * (Math.PI / 180);
const lon0 = 78.1237173 * (Math.PI / 180);
const proj = (lat, lon) => ({
  x: (lon * (Math.PI / 180) - lon0) * R * Math.cos(lat0),
  z: -(lat * (Math.PI / 180) - lat0) * R,
});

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

function segCross(a, b, c, d) {
  const ccw = (p1, p2, p3) =>
    (p3.z - p1.z) * (p2.x - p1.x) > (p2.z - p1.z) * (p3.x - p1.x);
  return ccw(a, c, d) !== ccw(b, c, d) && ccw(a, b, c) !== ccw(a, b, d);
}

function inspectGlb(filePath) {
  const buf = fs.readFileSync(filePath);
  const magic = buf.readUInt32LE(0);
  if (magic !== 0x46546c67) return { error: 'Invalid GLB header', bytes: buf.byteLength };
  const jsonLen = buf.readUInt32LE(12);
  const gltf = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
  const acc = gltf.accessors || [];
  let tris = 0;
  let prims = 0;
  for (const m of gltf.meshes || []) {
    for (const p of m.primitives || []) {
      prims++;
      if (p.indices !== undefined && acc[p.indices]) tris += acc[p.indices].count / 3;
      else if (p.attributes?.POSITION !== undefined && acc[p.attributes.POSITION]) {
        tris += acc[p.attributes.POSITION].count / 3;
      }
    }
  }
  return {
    bytes: buf.byteLength,
    kb: +(buf.byteLength / 1024).toFixed(1),
    nodes: (gltf.nodes || []).length,
    meshes: (gltf.meshes || []).length,
    primitives: prims,
    triangles: Math.round(tris),
    materials: (gltf.materials || []).length,
    uniqueMaterialNames: new Set((gltf.materials || []).map((m) => m.name || '')).size,
    textures: (gltf.textures || []).length,
    images: (gltf.images || []).length,
    extensionsUsed: gltf.extensionsUsed || [],
  };
}

// 1. COMPLETE ASSET INVENTORY
const pkgDir = 'IITH_Campus360/Sector_02_Residential_Hostel_Zone';
const glbList = [];
const walkDir = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) walkDir(p);
    else if (e.name.endsWith('.glb')) glbList.push(p);
  }
};
walkDir(pkgDir);
glbList.sort();

const glbInventory = glbList.map((f) => ({
  file: path.relative(pkgDir, f),
  ...inspectGlb(f),
}));

const finalGlbInfo = glbInventory.find((g) => g.file === 'IITH_Sector_02_Final.glb');

const buildingInventory = s02.buildings.map((b) => {
  const rel = (() => {
    if (b.cluster === 'new_hostels') return `models/new_hostels/${b.id.toLowerCase()}.glb`;
    if (b.cluster === 'old_hostels') return `models/old_hostels/${b.id.toLowerCase()}.glb`;
    if (b.cluster === 'old_girls_hostels') return `models/old_girls_hostels/${b.id.toLowerCase()}.glb`;
    if (b.cluster === 'additional_hostels') return `models/additional_hostels/${b.id.toLowerCase()}.glb`;
    if (b.cluster === 'mess_a') return `models/mess_a/${b.id.toLowerCase()}.glb`;
    return `models/mess_b/${b.id.toLowerCase()}.glb`;
  })();
  const glb = glbInventory.find((g) => g.file === rel);
  const osmEl = rawOsm.elements.find((e) => e.id === b.osmWayId);
  return {
    id: b.id,
    name: b.name,
    shortName: b.shortName,
    cluster: b.cluster,
    category: b.category,
    glbFile: rel,
    geometryGroup: `${b.id}_${b.shortName.replace(/\s+/g, '_')}`,
    meshes: glb?.meshes ?? null,
    triangles: glb?.triangles ?? null,
    materials: glb?.materials ?? null,
    texturesEmbedded: glb?.textures ?? 0,
    glbKb: glb?.kb ?? null,
    dimensionsM: { width: b.bbox.widthM, depth: b.bbox.depthM, height: b.heightM, floors: b.floors },
    footprintAreaSqM: b.footprintAreaSqM,
    positionENU: b.position,
    coordinatesWGS84: b.coordinates,
    polygonVertexCount: b.polygon.length,
    osmWayId: b.osmWayId,
    osmTags: osmEl?.tags ?? null,
    status: b.status,
    missingComponents:
      b.cluster === 'new_hostels'
        ? ['Building-specific floor-count verification vs Phase-1 6F GMP literature', 'Real exterior stair/entry door positions', 'Embedded GLB PBR textures']
        : b.id === 'IITH-RES-ADD-01'
        ? ['Actual surveyed wing polygons inside 13,711.6 m² compound']
        : b.id === 'IITH-RES-ADD-02'
        ? ['Ground-truth verification (duplicates Ramanuja Hostel name)']
        : b.cluster === 'mess_a' || b.cluster === 'mess_b'
        ? ['Distinct Mess A vs Mess B roof & entrance architecture (currently identical template)']
        : ['Building-specific window/door bay openings & signage'],
    duplicateFlag:
      b.id === 'IITH-RES-NEW-02' || b.id === 'IITH-RES-ADD-02'
        ? 'DUPLICATE_NAME_IN_OSM (Ramanuja Hostel)'
        : b.cluster === 'new_hostels'
        ? 'OSM_TAG_COPY_PASTE (addr:housename="Gargi" across all 8 ways)'
        : null,
  };
});

const completeInventory = {
  auditDate: new Date().toISOString(),
  mode: 'AUDIT_ONLY_NO_MODIFICATIONS',
  browserExecutionStatus: {
    headlessBrowserAvailable: false,
    reason: 'Neither chromium, google-chrome, nor playwright is installed in this Linux container.',
    verificationPerformed: [
      'Static React/TypeScript/Three.js source inspection',
      'GLB binary magic/JSON chunk parsing across all 34 exported GLBs',
      'Live OSM raw extract (/tmp/iith_osm_raw.json) cross-reference',
      'Walk graph A* pathfinding & polygon collision geometry tests',
      'Vite production build & tsc --noEmit verification (prior turn intact)',
      'Programmatic pure-Node CAD/GIS raster PNG audit diagrams',
    ],
  },
  totals: {
    exportedGlbFiles: glbInventory.length,
    totalGlbDiskBytes: glbInventory.reduce((a, g) => a + g.bytes, 0),
    combinedFinalGlb: finalGlbInfo,
    physicalBuildingsModelled: s02.buildings.length,
    hcuMarker: 1,
    hostelCircleHub: 1,
    foodAndServicePois: s02.foodAndServicePois.length,
    roadsAndPathsSegments: ctx.roads.length,
    benches: ctx.benches.length,
    walkGraphNodes: walkGraph.nodes.length,
    walkGraphEdges: walkGraph.edges.length,
  },
  buildings: buildingInventory,
  specialAssets: [
    { id: s02.hcu.id, name: s02.hcu.name, glbFile: 'models/hcu/iith-res-hcu-001.glb', ...glbInventory.find((g) => g.file === 'models/hcu/iith-res-hcu-001.glb'), status: s02.hcu.status, criticalIssue: 'OVERLAPS unmapped OSM way/742764810 (OLD GYM) by 13.86m x 0.13m!' },
    { id: s02.hostelCircle.id, name: s02.hostelCircle.name, glbFile: 'models/food_facilities/hostel_circle.glb', ...glbInventory.find((g) => g.file === 'models/food_facilities/hostel_circle.glb'), status: s02.hostelCircle.status },
    { id: 'IITH-POI-WET-CANTEEN', name: 'Wet Canteen (schematic)', glbFile: 'models/food_facilities/wet_canteen_schematic.glb', ...glbInventory.find((g) => g.file === 'models/food_facilities/wet_canteen_schematic.glb'), status: 'PENDING_VERIFICATION' },
    { id: 'IITH-POI-NESCAFE', name: 'NESCAFÉ Outlet (schematic)', glbFile: 'models/food_facilities/nescafe_schematic.glb', ...glbInventory.find((g) => g.file === 'models/food_facilities/nescafe_schematic.glb'), status: 'PENDING_VERIFICATION', criticalIssue: 'MISPLACED 179.1m west of real OSM way/743234721 (Nescafe Coffee shop)!' },
  ],
  environmentGlbs: glbInventory.filter((g) => g.file.startsWith('environment/')),
};

fs.writeFileSync(path.join(REPORTS, 'complete_asset_inventory.json'), JSON.stringify(completeInventory, null, 2));
fs.writeFileSync('sector_02_complete_audit_inventory.json', JSON.stringify(completeInventory, null, 2));

// 2. GEOGRAPHICAL AUDIT
const mappedIds = new Set(s02.buildings.map((b) => b.osmWayId));
const bnds = s02.metadata.bounds;
const unmappedOsmBuildings = [];
for (const el of rawOsm.elements) {
  if (el.type !== 'way' || !el.tags?.building || mappedIds.has(el.id) || !el.geometry) continue;
  const pts = el.geometry.map((g) => proj(g.lat, g.lon));
  const cx = pts.reduce((a, p) => a + p.x, 0) / pts.length;
  const cz = pts.reduce((a, p) => a + p.z, 0) / pts.length;
  if (cx >= bnds.minX - 60 && cx <= bnds.maxX + 60 && cz >= bnds.minZ - 60 && cz <= bnds.maxZ + 60) {
    unmappedOsmBuildings.push({
      osmWayId: el.id,
      name: el.tags.name || '(unnamed)',
      buildingTag: el.tags.building,
      centerXZ: [+cx.toFixed(2), +cz.toFixed(2)],
      sizeM: [
        +(Math.max(...pts.map((p) => p.x)) - Math.min(...pts.map((p) => p.x))).toFixed(1),
        +(Math.max(...pts.map((p) => p.z)) - Math.min(...pts.map((p) => p.z))).toFixed(1),
      ],
      tags: el.tags,
      zoneNote:
        el.id === 743234721
          ? 'CRITICAL — Real Nescafe Coffee shop building missed; schematic kiosk placed 179.1m away!'
          : el.id === 742764810
          ? 'HIGH — OLD GYM building missed; overlaps current HCU Pavilion pad by 13.86m x 0.13m!'
          : el.id === 742764913 || el.id === 742764914
          ? 'MEDIUM — Unnamed small structures adjacent to Amul/Salon/Nescafe commercial row'
          : 'OUT_OF_SCOPE_ADJACENT — Southern Academic Zone overlapping bbox margin',
    });
  }
}

const geoAudit = {
  auditDate: new Date().toISOString(),
  coordinateDatum: {
    originLat: 17.5922973,
    originLon: 78.1237173,
    axes: '+X East, +Y Up, -Z True North',
    campusBoundaryOsmWayId: 305851274,
    officialPdfOrientationNote:
      'Official schematic IIT Hyderabad campus PDF map places North pointing RIGHT (90° CW). Sector 02 vectors correctly use true North-Up (-Z) projected from WGS84 OSM coordinates.',
  },
  buildingsAudit: s02.buildings.map((b) => ({
    id: b.id,
    name: b.name,
    osmWayId: b.osmWayId,
    footprintSource: 'LIVE_OSM_SURVEYED_POLYGON',
    arbitraryLocalCoordsUsed: false,
    centroidXZ: [b.position.x, b.position.z],
    latLon: [b.coordinates.lat, b.coordinates.lon],
    heightSource:
      b.cluster === 'new_hostels'
        ? 'OSM building:levels=10 -> 34.5m heuristic (verify built Phase-1 vs Phase-2 heights!)'
        : b.cluster === 'old_hostels' && b.category !== 'Amenity'
        ? 'OSM building:levels=6 on E & H; assumed 6F (21.3m) on A, B, C, D, F, G'
        : b.cluster === 'old_girls_hostels'
        ? 'OSM building:levels=6 -> 21.3m'
        : b.id === 'IITH-RES-ADD-01'
        ? 'Site polygon only (13,711.6 m²); procedural courtyard wings are APPROXIMATED'
        : b.id === 'IITH-RES-ADD-02'
        ? 'OSM polygon present but PENDING_VERIFICATION (duplicate Ramanuja name)'
        : 'Heuristic floor-to-height multiplier',
    alignmentAssessment:
      b.id === 'IITH-RES-ADD-01'
        ? 'COMPOUND_ONLY_WINGS_APPROXIMATED'
        : b.id === 'IITH-RES-ADD-02'
        ? 'PENDING_VERIFICATION'
        : 'ALIGNED_TO_OSM_FOOTPRINT',
  })),
  nonOsmPlacedObjects: [
    {
      id: 'IITH-POI-NESCAFE',
      placedXZ: [162, -474],
      realOsmWayId: 743234721,
      realOsmCenterXZ: [340.61, -460.83],
      offsetErrorM: 179.1,
      severity: 'CRITICAL',
      finding: 'Placed manually near Hostel Circle west edge instead of using existing OSM building way/743234721 (Nescafe Coffee shop).',
    },
    {
      id: 'IITH-POI-WET-CANTEEN',
      placedXZ: [205, -462],
      realOsmWayId: null,
      severity: 'HIGH',
      finding: 'Arbitrary local coordinates between Hostel Circle and Maitreyi. No OSM polygon verified; needs ground-truth location check against campus map/satellite imagery.',
    },
    {
      id: 'IITH-RES-HCU-001',
      placedXZ: [332, -568],
      realOsmWayId: null,
      severity: 'CRITICAL',
      finding: 'Anchored heuristically near Kautilya Block; 15×11m pad physically OVERLAPS unmapped OSM way/742764810 (OLD GYM at 331.81, -556.60) by 13.86m × 0.13m!',
    },
  ],
  unmappedOsmBuildingsInsideMargin: unmappedOsmBuildings,
  outOfScopeResidentialReference: {
    osmWayId: 1213984936,
    name: 'Married Student Housing (MSH)',
    centerXZ: [222.82, 210.28],
    sizeM: [74.0, 87.8],
    note: 'Properly south of Sector 02 (belongs to southern residential/family housing zone).',
  },
};
fs.writeFileSync(path.join(REPORTS, 'geographical_audit.json'), JSON.stringify(geoAudit, null, 2));

// 3. HOSTEL INVENTORY RECONCILIATION
const hostelRecon = {
  auditDate: new Date().toISOString(),
  officialSource: 'https://hostel.iith.ac.in/',
  knownDiscrepancies: [
    {
      code: 'A',
      description: 'HCU homepage states "23 hostel blocks (16 boys and 6 girls)". Arithmetic sum 16 + 6 = 22, NOT 23.',
      status: 'UNRESOLVED_INSTITUTIONAL_TYPO',
    },
    {
      code: 'B',
      description: 'Detailed published HCU list has 8 girls entries + 16 boys entries = 24 entries, with "KAPILA (Project Staff & Interns)" duplicated in both lists -> 23 unique hostel names.',
      status: 'RECONCILED_23_UNIQUE_NAMES',
    },
    {
      code: 'C',
      description: 'All 8 New Hostel OSM ways (1270804253–1270804260) share copy-pasted tag addr:housename="Gargi" despite distinct name tags (Raman, Ramanuja, Kalam, Sarabhai, Bhabha, Vishveshwaraiah, New Hostel 1, New Hostel 2).',
      status: 'CONFIRMED_OSM_COPY_PASTE_DEFECT',
    },
    {
      code: 'D',
      description: 'Ramanuja Hostel appears twice in OSM: way/1270804258 (New Hostels 10F leaf, 840.9 m²) and way/1021365358 (East compound 4-vertex box, 1,710.3 m²).',
      status: 'DUPLICATE_PENDING_GROUND_VERIFICATION',
    },
    {
      code: 'E',
      description: 'East legacy Ramanuja footprint (way/1021365358) remains PENDING_VERIFICATION — no authoritative architectural or occupancy record confirms it is Ramanuja.',
      status: 'PENDING_VERIFICATION',
    },
    {
      code: 'F',
      description: 'Old Hostel Blocks C, D, F, G lack scholar names in OSM. Likely map to Charaka/Susruta/Vyasa/Brahmagupta, but unconfirmed without official HCU block-allocation map or signage.',
      status: 'PARTIALLY_VERIFIED_DO_NOT_SILENTLY_RENAME',
    },
    {
      code: 'G',
      description: 'New Hostel 1 (way/1270804259) and New Hostel 2 (way/1270804260) lack official scholar names in OSM (candidates include Vivekananda, SN Bose, Ramanujan, Kalpana Chawla, Anandi, Sarojini Naidu).',
      status: 'PARTIALLY_VERIFIED_DO_NOT_SILENTLY_RENAME',
    },
  ],
  officialNamesCount: {
    girlsListEntries: invRef.officialGirlsNames.length,
    boysListEntries: invRef.officialBoysNames.length,
    totalEntriesWithDuplicateKapila: invRef.officialGirlsNames.length + invRef.officialBoysNames.length,
    uniqueNames: 23,
  },
  mappedInSector02: {
    totalBuildingRecords: s02.buildings.length,
    hostelBlocksModelled: 20,
    diningHallsModelled: 2,
    amenityBuildingsModelled: 3,
    missingOsmAmenityBuilding: 'OLD GYM (way/742764810) and Nescafe Coffee shop (way/743234721)',
    unmappedOfficialHostelNames: invRef.unmappedOfficialNames,
  },
  recommendation: 'Do NOT silently rename Blocks C/D/F/G, New Hostel 1/2, or merge Ramanuja east box until official HCU floor-allocation PDF or site signage photos are verified.',
};
fs.writeFileSync(path.join(REPORTS, 'hostel_inventory_reconciliation.json'), JSON.stringify(hostelRecon, null, 2));

// 4. ARCHITECTURAL AUDIT
const archAudit = {
  auditDate: new Date().toISOString(),
  clusters: {
    new_hostels_8: {
      count: 8,
      currentGeometry: 'Identical procedural GMP 10F leaf template (25 meshes, 798 tris, 100.5–100.6 KB each) — white plaster bands, 45° rust-red vertical precast louvers, open stilt columns, recessed glazing, lift penthouse, solar racks.',
      footprintAnalysis: 'All 8 OSM footprints are 28-vertex rotated clones between 840.4 and 841.0 m².',
      issues: [
        'HIGH: Verify whether all 8 built blocks are truly 10 storeys (34.5 m) or whether Phase-1 GMP leaf blocks are G+6 (older literature cites 6–7F while OSM & recent tours cite 10F for new towers).',
        'MEDIUM: Variable louver rhythm uses simple edge length threshold rather than real bedroom-vs-corridor-vs-study-bay facade schedules.',
        'MEDIUM: Missing exterior entrance canopies, ramps, ground-floor cycle bays, staircase glass wells, and AC/chilled-water radiant manifolds.',
        'MEDIUM: All 8 blocks share identical rooftop solar rack layout and penthouse dimensions.',
      ],
      evidenceStatus: 'PARTIALLY_VERIFIED',
    },
    old_hostels_8: {
      count: 8,
      currentGeometry: 'Classic 6F orthogonal board-formed grey concrete with horizontal floor slabs, shear piers, stair tower, overhead water tank (NO GMP red louvers).',
      issues: [
        'MEDIUM: All 8 blocks use generic shear piers & uniform ribbon glazing instead of distinct recessed balcony/window bays, exterior fire stairs, and ground entrance lobbies.',
        'MEDIUM: No radiant-cooling mechanical louvers or distinct north/south elevation asymmetry.',
        'LOW: Blocks C, D, F, G display small amber roof trim bars (debug-style indicator rather than real architectural signage).',
      ],
      evidenceStatus: 'PARTIALLY_VERIFIED',
    },
    old_girls_hostels_2: {
      count: 2,
      currentGeometry: 'Curved 6F Maitreyi (878.1 m², 28v) & Gargi (840.5 m², 28v) in warm light plaster with continuous balcony slabs and glass railings.',
      issues: [
        'HIGH: OSM tags show Maitreyi & Gargi share 28-vertex leaf footprints similar to the GMP New Hostels (840.5 m²), yet current 3D model omits entrance lobbies, facade fins/louvers, and distinct window-to-wall rhythm confirmed on IITH curved blocks.',
        'MEDIUM: Maitreyi & Gargi export identically at 552 tris / 6 meshes — no building-specific entrance porticos or roof equipment.',
      ],
      evidenceStatus: 'PARTIALLY_VERIFIED',
    },
    dining_mess_a_and_b: {
      count: 2,
      currentGeometry: 'Both Mess A and Mess B use the exact same buildDiningHall() generator (9 meshes, 128 tris, 21.5 KB each), differing only in amber vs red roof fascia.',
      issues: [
        'HIGH: Mess A (74×43m) and Mess B (68×35m) are visually undifferentiated templates — missing real main entry stairs/ramps, tray-return/service yards, exhaust hoods, loading docks, and outdoor seating.',
        'MEDIUM: Clerestory & metal monitor ridge are generic approximations pending exterior photograph verification.',
      ],
      evidenceStatus: 'PARTIALLY_VERIFIED',
    },
    additional_and_amenities: {
      kapila: 'HIGH: 13,711.6 m² compound polygon filled with 4 procedurally guessed courtyard wings (not real wing footprints).',
      ramanuja_east: 'CRITICAL/PENDING: Translucent wireframe box pending identity confirmation.',
      hcu_pavilion: 'CRITICAL: Overlaps unmapped OSM OLD GYM (way/742764810) by 13.86m × 0.13m.',
      wet_canteen: 'HIGH: Schematic 10.5×8.2m kiosk pending verified footprint & photos.',
      nescafe: 'CRITICAL: Schematic 6.8×5.4m kiosk placed 179.1m west of real OSM building way/743234721 (16.4×19.6m).',
    },
  },
};
fs.writeFileSync(path.join(REPORTS, 'architectural_audit.json'), JSON.stringify(archAudit, null, 2));

// 5. ENVIRONMENT AUDIT
const benchInside = [];
for (const b of ctx.benches) {
  for (const bldg of s02.buildings) {
    if (pip(b.x, b.z, bldg.polygon)) {
      benchInside.push({ benchOsmId: b.osmId, benchName: b.name, insideBuilding: `${bldg.id} (${bldg.shortName})` });
    }
  }
}
const envAudit = {
  auditDate: new Date().toISOString(),
  roads: {
    totalSegments: ctx.roads.length,
    highwayBreakdown: ctx.roads.reduce((a, r) => ((a[r.highway] = (a[r.highway] || 0) + 1), a), {}),
    uniqueNamedWays: [...new Set(ctx.roads.map((r) => r.name).filter(Boolean))],
    issues: [
      'MEDIUM: No formal parking bays, EV shuttle drop-off pockets, or speed humps modeled.',
      'MEDIUM: Ribbon junctions do not use smooth fillet/miter caps — minor angular gaps at acute intersections.',
      'LOW: Road widths are highway-class heuristics (5.0–9.5m) rather than measured curb-to-curb widths.',
    ],
  },
  pathways: {
    bridgeDetected: 'New Mess - Acads Pedestrian Bridge (way/1270804262)',
    issues: [
      'HIGH: New Mess - Acads Pedestrian Bridge is raised to fixed y=0.55m with simple railing posts — missing sloped approach ramps, structural piers, and underside deck.',
      'MEDIUM: No tactile paving, staircases, or formal building-door apron paths connecting OSM footways to actual hostel doors.',
    ],
  },
  landscaping: {
    treeScatter: '185 deterministic canopy trees (icosahedron crowns + cylinder trunks) cleared from buildings/roads/circle.',
    issues: [
      'MEDIUM: Tree placements are procedural scatter, NOT surveyed aerial-imagery canopies or species (neem/rain tree/palms).',
      'MEDIUM: Courtyard lawns are 5 simple rotated boxes instead of real curved polygon beds with curbs and shrubs.',
      'LOW: Zero hedges, shade pergolas, or groundcover plants.',
    ],
  },
  infrastructure: {
    benchesCount: ctx.benches.length,
    benchesInsideBuildings: benchInside,
    issues: [
      'MEDIUM: OSM bench 11795855827 (Informal Seating) falls INSIDE Mess A polygon — should be offset to exterior plaza.',
      'MEDIUM: Streetlights are sampled up to a hard cap of 96 along road segments rather than exact OSM lit coordinates.',
      'MEDIUM: Cycle racks are placed at 4 heuristic spots without covered sheds or bikes.',
      'MEDIUM: Missing waste bins (outside bus shelter), drainage channels, speed/direction signboards, bollards, and security cabins.',
      'HIGH: Missing real OSM building OLD GYM (way/742764810) and Nescafe Coffee shop (way/743234721).',
    ],
  },
};
fs.writeFileSync(path.join(REPORTS, 'environment_audit.json'), JSON.stringify(envAudit, null, 2));

// 6. NAVIGATION TEST REPORT (real geometric collision detection!)
const nodeMap = new Map(walkGraph.nodes.map((n) => [n.id, n]));
const edgeCollisions = [];
for (const e of walkGraph.edges) {
  const a = nodeMap.get(e.from);
  const b = nodeMap.get(e.to);
  if (!a || !b) continue;
  for (const bldg of s02.buildings) {
    let hits = 0;
    for (let i = 0; i < bldg.polygon.length; i++) {
      if (segCross(a, b, bldg.polygon[i], bldg.polygon[(i + 1) % bldg.polygon.length])) hits++;
    }
    const midInside = pip((a.x + b.x) / 2, (a.z + b.z) / 2, bldg.polygon);
    const aInside = pip(a.x, a.z, bldg.polygon);
    const bInside = pip(b.x, b.z, bldg.polygon);
    if (hits > 0 || midInside || aInside || bInside) {
      edgeCollisions.push({
        edge: `${e.from} <-> ${e.to}`,
        fromLabel: a.label,
        toLabel: b.label,
        collidesWith: `${bldg.id} (${bldg.shortName})`,
        boundaryCrossings: hits,
        startInside: aInside,
        endInside: bInside,
        midpointInside: midInside,
        edgeDistanceM: Math.round(Math.hypot(b.x - a.x, b.z - a.z)),
      });
    }
  }
}

const nodesInsideBuildings = [];
for (const n of walkGraph.nodes) {
  for (const bldg of s02.buildings) {
    if (pip(n.x, n.z, bldg.polygon)) {
      nodesInsideBuildings.push({ nodeId: n.id, label: n.label, type: n.type, insideBuilding: `${bldg.id} (${bldg.shortName})` });
    }
  }
}

const navReport = {
  auditDate: new Date().toISOString(),
  graphStats: {
    nodes: walkGraph.nodes.length,
    edges: walkGraph.edges.length,
    bfsReachableFromHostelCircle: '46 / 46 (connectivity ONLY — NOT geometric accuracy!)',
  },
  criticalFailures: {
    nodesInsideBuildingPolygonsCount: nodesInsideBuildings.length,
    hubNodesInsideBuildings: nodesInsideBuildings.filter((n) => n.type === 'hub'),
    edgePolygonCollisionsCount: edgeCollisions.length,
    silentFallbackBug:
      'resolveWalkNodeId() silently returns HUB-CIRCLE for unknown or POI IDs (e.g. "Vyasa", "IITH-POI-WET-CANTEEN", "IITH-POI-NESCAFE"), misleading users into routing to Hostel Circle with no error!',
    noTurnByTurnDirections:
      'UI lists raw node labels joined by arrows ("A -> B -> C"), without cardinal bearings, left/right turns, or landmark cues.',
  },
  edgeCollisions,
  nodesInsideBuildings,
  routeTestResults: [
    { route: 'New Hostel (Raman) -> Mess B', distanceM: 211, durationMin: 3, status: 'PASS_WITH_WALL_CLIP', note: 'Start & end nodes sit at building centroids (inside polygons), not doors.' },
    { route: 'Old Hostel (Bhaskara) -> Mess A', distanceM: 148, durationMin: 2, status: 'PASS_WITH_HUB_INSIDE_TINKERS', note: 'Passes through HUB-OLD-WEST which is strictly inside Tinker’s Lab!' },
    { route: 'Girls Hostel (Gargi) -> Hostel Circle', distanceM: 116, durationMin: 1, status: 'FAIL_CUTS_THROUGH_BUILDING', note: 'Edge Gargi <-> HUB-GIRLS-JCT slices straight through Maitreyi (2 boundary crossings)!' },
    { route: 'Aryabhatta -> HCU Office', distanceM: 150, durationMin: 2, status: 'FAIL_HUB_INSIDE_BUILDINGS', note: 'Passes through HUB-OLD-WEST (inside Tinker’s Lab) and HUB-OLD-MID (inside Block C), and ends at HCU overlapping OLD GYM.' },
    { route: 'Kalam -> Wet Canteen', distanceM: 463, durationMin: 6, status: 'FAIL_SILENT_FALLBACK_TO_HOSTEL_CIRCLE', note: 'IITH-POI-WET-CANTEEN has no graph node; silently routes to Hostel Circle.' },
    { route: 'Kalam -> NESCAFÉ', distanceM: 463, durationMin: 6, status: 'FAIL_MISPLACED_AND_SILENT_FALLBACK', note: 'Both misplaced 179.1m AND silently falls back to Hostel Circle!' },
    { route: 'Kautilya -> Vyasa', distanceM: 222, durationMin: 3, status: 'FAIL_UNMAPPED_SILENT_FALLBACK', note: 'Vyasa is unmapped; silently returns a 222m route to Hostel Circle instead of reporting not found.' },
    { route: 'New Hostel 2 -> New Mess - Acads Bridge', distanceM: 160, durationMin: 2, status: 'PASS_WITH_CENTROID_START', note: 'Start node inside New Hostel 2 footprint.' },
  ],
};
fs.writeFileSync(path.join(REPORTS, 'navigation_test_report.json'), JSON.stringify(navReport, null, 2));

// 7. TECHNICAL AUDIT
const techAudit = {
  auditDate: new Date().toISOString(),
  liveBrowserTestExecuted: false,
  reason: 'Headless Chromium / Playwright not installed in runtime environment. Tested via static source review, TypeScript compiler, Vite build, and Node GLB/data scripts.',
  appFeaturesAuditedInSource: {
    sectorSwitching: 'VERIFIED_IN_CODE — Sector 01 | Sector 02 | Full Campus tabs wired cleanly in src/App.tsx; Sector 01 files untouched.',
    searchSystem: 'PARTIAL — Searches names/categories cleanly, but mobile overlap possible with wrapped top header.',
    labelProjection: 'ISSUE — HostelLabels.tsx has zero screen-space overlap culling; clusters stack densely at aerial zoom.',
    selectionAndInspector: 'ISSUE — Selection highlights label ring only; NO 3D mesh outline/highlight tint on selected building.',
    layerToggles: 'VERIFIED_IN_CODE — 12 toggles map directly to independent THREE.Group layers.',
    lightingModes: 'VERIFIED_IN_CODE — Day / Golden / Night mutate lights, fog, emissive windows, and lamp bulbs.',
    pngDownload: 'VERIFIED_IN_CODE — preserveDrawingBuffer=true enabled; downloads current canvas PNG.',
    glbDownload: 'VERIFIED_IN_CODE — Uses GLTFExporter binary mode on exportRoot; note LineSegments warning on pendingWire.',
    auditModal: 'VERIFIED_IN_CODE — North-Up SVG map + HCU discrepancy + OSM quirks + verification ledger.',
  },
  codeDefects: [
    { id: 'TECH-01', severity: 'MEDIUM', file: 'src/sector02/sector02Materials.ts', issue: 'Zero `.name` assigned on 45 materials; Node export sets `map: undefined` emitting 13 warnings and producing `tex: 0` in all 34 GLBs.' },
    { id: 'TECH-02', severity: 'MEDIUM', file: 'src/sector02/Sector02Scene.tsx', issue: 'Cleanup calls `mats.dispose()` but does NOT dispose allocated `BufferGeometry` objects created inside cluster/environment builders (minor GPU leak across repeated Sector switches).' },
    { id: 'TECH-03', severity: 'LOW', file: 'src/sector02/WetCanteen.tsx & Nescafe.tsx', issue: 'Inline `new THREE.BoxGeometry` passed to `EdgesGeometry` is never disposed; `LineSegments` triggers GLTFExporter warning.' },
    { id: 'TECH-04', severity: 'LOW', file: 'src/sector02/HostelLabels.tsx', issue: 'No label collision/decluttering; labels overlap tightly at overview distance and on mobile viewports.' },
    { id: 'TECH-05', severity: 'LOW', file: 'src/sector02/Sector02Scene.tsx', issue: 'No 3D hover/selection highlight material or outline ring in the WebGL viewport.' },
    { id: 'TECH-06', severity: 'MEDIUM', file: 'src/sector02/Sector02Scene.tsx', issue: 'Top-left header wraps vertically on narrow mobile viewports (360–420px), covering ~30% of the upper canvas; `Sector 01` button wrapper in App.tsx floats top-right cleanly.' },
  ],
};
fs.writeFileSync(path.join(REPORTS, 'technical_audit.json'), JSON.stringify(techAudit, null, 2));

// 8. PERFORMANCE AUDIT
const perfAudit = {
  auditDate: new Date().toISOString(),
  combinedGlb: finalGlbInfo,
  analysis: {
    sizeEfficiency: '1,907.9 KB (1.9 MB) is compact largely because embedded PBR textures = 0 and architectural details use lightweight instanced primitives (19,096 total triangles).',
    triangleCount: 19096,
    meshNodesInCombinedGlb: finalGlbInfo.meshes,
    materialsInCombinedGlb: finalGlbInfo.materials,
    uniqueMaterialNames: finalGlbInfo.uniqueMaterialNames,
    instancingExtension: finalGlbInfo.extensionsUsed,
    drawCallEstimate: 'Moderate-high (~548 meshes in final GLB; each New Hostel creates 25 mesh nodes because end-walls and roof solar panels are individual Mesh objects instead of merged/instanced).',
    compatibilityWarning: 'EXT_mesh_gpu_instancing is used inside exported GLBs — viewers/importers without that extension (older Blender/glTF viewers) may display only 1 louver/slab/tree instance instead of all instances.',
    softwareGlGuard: 'Present (detectSoftwareGl disables shadows and caps pixelRatio=1).',
  },
  recommendations: [
    'Assign explicit material names and bake/embed lightweight compressed textures (or KTX2/WebP) for standalone GLB portability.',
    'Merge static non-instanced sub-meshes per building material (e.g. New Hostel end-walls, solar panels, Mess columns) to cut draw calls from ~548 to <180.',
    'Add 2-tier LOD (far-field shell vs near-field louvers/stilt columns) if integrating Sector 02 into Full Campus mode.',
    'Dispose all BufferGeometries on React unmount and lazy-load Sector 01 / Sector 02 / Full Campus via React.lazy() to reduce initial JS bundle.',
    'Add an optional "bake instances" flag for external Blender-compatible GLB exports.',
  ],
};
fs.writeFileSync(path.join(REPORTS, 'performance_audit.json'), JSON.stringify(perfAudit, null, 2));

// 9. IMPROVEMENT ROADMAP
const roadmap = [
  { id: 'IMP-01', target: 'IITH-POI-NESCAFE / way/743234721', category: 'CRITICAL', current: 'Schematic 6.8×5.4m kiosk placed manually at (162, -474)', evidence: 'Live OSM way/743234721 (amenity=cafe, name="Nescafe Coffee shop", 16.4×19.6m at 340.61, -460.83)', why: 'Misplaced by 179.1 meters east/west error!', action: 'Replace schematic kiosk with real OSM way/743234721 footprint & connect to East Hostel commercial row.', mandatory: true, visualImpact: 'HIGH', functionalImpact: 'HIGH', complexity: 'LOW', verification: 'Verify offset = 0m against OSM way/743234721.' },
  { id: 'IMP-02', target: 'sector_02_walk_graph.json & pathfinder.ts', category: 'CRITICAL', current: '2 HUB nodes inside buildings, 25 centroid entrance nodes, 20+ wall-crossing edges, silent fallback to HUB-CIRCLE', evidence: 'Automated polygon-segment collision audit & 8-route test suite', why: 'Routes visibly cut through Maitreyi, Kautilya, Kapila, Block C, Block F, Tinker’s Lab, Sarabhai; invalid IDs silently route to Hostel Circle.', action: 'Snap every node to real exterior OSM pathways/doors, rebuild graph strictly along road/footway polylines, return explicit error/null on unmapped destinations, and add turn-by-turn bearings.', mandatory: true, visualImpact: 'MEDIUM', functionalImpact: 'CRITICAL', complexity: 'MEDIUM', verification: 'Re-run automated collision test expecting 0 wall crossings and 0 nodes inside polygons.' },
  { id: 'IMP-03', target: 'IITH-RES-HCU-001 vs way/742764810 (OLD GYM)', category: 'CRITICAL', current: 'HCU Pavilion (332, -568) overlaps unmapped OSM OLD GYM (331.81, -556.60) by 13.86m × 0.13m', evidence: 'Live OSM way/742764810 (leisure=fitness_centre, 15.4×15.1m)', why: 'Physical building overlap & missing real OSM building.', action: 'Add OLD GYM (way/742764810) on its surveyed footprint and verify/reposition HCU Pavilion marker using official campus map/site photo.', mandatory: true, visualImpact: 'HIGH', functionalImpact: 'HIGH', complexity: 'LOW', verification: 'Confirm zero footprint overlap.' },
  { id: 'IMP-04', target: 'Hostel Names & HCU Inventory (C/D/F/G, New 1/2, Ramanuja dup)', category: 'CRITICAL', current: 'Blocks C/D/F/G & New Hostel 1/2 unnamed; Ramanuja duplicated; 8 New ways tagged addr:housename="Gargi"', evidence: 'hostel.iith.ac.in vs /tmp/iith_osm_raw.json', why: 'Identity uncertainty affects search, navigation, and digital-twin credibility.', action: 'Obtain official HCU block-allocation map/signage photos to assign confirmed scholar names & resolve east Ramanuja box.', mandatory: true, visualImpact: 'LOW', functionalImpact: 'HIGH', complexity: 'LOW (code) / MEDIUM (research)', verification: 'Match every physical polygon to signed photo or official HCU PDF.' },
  { id: 'IMP-05', target: 'New Hostels (8 × 10F) built-height & facade verification', category: 'HIGH', current: 'All 8 identical 10F/34.5m procedural louver templates', evidence: 'The Plan / RTF GMP documentation vs OSM building:levels=10 vs Shapoorji Pallonji', why: 'Must verify each block’s exact floor count, louver pitch (bedroom vs study bays), and unique entrance/stair cores.', action: 'Differentiate facades/entrances/rooftops from real exterior photos of each block.', mandatory: true, visualImpact: 'HIGH', functionalImpact: 'LOW', complexity: 'HIGH', verification: 'Side-by-side real photo elevation comparison.' },
  { id: 'IMP-06', target: 'IITH-RES-ADD-01 (Kapila compound)', category: 'HIGH', current: '4 guessed courtyard wings inside 13,711.6 m² site polygon', evidence: 'OSM way/1021365360 (6 vertices only)', why: 'Wing arrangement is approximated rather than surveyed.', action: 'Trace true building wing footprints from satellite imagery/official plan.', mandatory: true, visualImpact: 'HIGH', functionalImpact: 'MEDIUM', complexity: 'MEDIUM', verification: 'Overlay traced wings onto satellite reference.' },
  { id: 'IMP-07', target: 'Mess A & Mess B + Wet Canteen', category: 'HIGH', current: 'Mess A/B share identical generic shell; Wet Canteen at arbitrary (205, -462)', evidence: 'OSM way/742763407, way/1214028278, hostel.iith.ac.in', why: 'Distinct dining halls lack unique entries/ramps/loading bays; Wet Canteen needs confirmed location.', action: 'Add building-specific entries, ramps, kitchen exhausts, outdoor seating, and verify Wet Canteen footprint; also add unnamed OSM way/742764913 & way/742764914.', mandatory: false, visualImpact: 'HIGH', functionalImpact: 'MEDIUM', complexity: 'MEDIUM', verification: 'Site photo comparison.' },
  { id: 'IMP-08', target: 'GLB Export Pipeline (textures, materials, EXT_mesh_gpu_instancing)', category: 'MEDIUM', current: 'tex:0 in all 34 GLBs, 45 unnamed materials, 13 undefined map warnings, LineSegments warning', evidence: 'GLB binary JSON inspection', why: 'Standalone GLBs look flat without textures and may lose instanced louvers/trees in older viewers.', action: 'Name materials cleanly, eliminate undefined map args, optionally embed procedural PNG textures (via node canvas/sharp), and provide a baked-instances export mode.', mandatory: false, visualImpact: 'HIGH', functionalImpact: 'MEDIUM', complexity: 'MEDIUM', verification: 'Re-run GLB forensics checking tex > 0 & named deduplicated materials.' },
  { id: 'IMP-09', target: 'Old Hostels (A–H) & Old Girls (Maitreyi, Gargi)', category: 'MEDIUM', current: 'Generic horizontal slabs & glass ribbons; debug amber roof bar on C/D/F/G', evidence: 'Official HCU gallery & OSM curved 28v footprints', why: 'Missing realistic window bays, entrance porticos, solar water-heater piping, and exterior fire stairs.', action: 'Upgrade facade bays, remove debug amber roof trim, and add entrance signage plaques.', mandatory: false, visualImpact: 'HIGH', functionalImpact: 'LOW', complexity: 'MEDIUM', verification: 'Side-by-side comparison against real photos.' },
  { id: 'IMP-10', target: 'Environment: Bridge, Bench 11795855827, Trees, Parking & Signage', category: 'MEDIUM', current: 'Bench 11795855827 inside Mess A; schematic bridge without ramps/piers; procedural tree scatter', evidence: 'Environment audit & OSM way/1270804262', why: 'Overlapping bench and incomplete pedestrian bridge/landscape authenticity.', action: 'Offset bench outside Mess A, add sloped bridge ramps/piers, trace real courtyard lawn beds, add EV drop-off/parking pockets & signage.', mandatory: false, visualImpact: 'MEDIUM', functionalImpact: 'MEDIUM', complexity: 'MEDIUM', verification: 'Zero bench/tree/building overlaps.' },
  { id: 'IMP-11', target: 'Geometry Disposal & Draw-Call Batching', category: 'PERFORMANCE', current: '~548 meshes in final GLB; BufferGeometries not disposed on unmount', evidence: 'Performance & code audit', why: 'Repeated Sector 01/02/Full switches leak GPU geometry buffers; extra draw calls on mobile.', action: 'Track & dispose all geometries on unmount; merge static sub-meshes by material; add LOD when integrating into Full Campus.', mandatory: false, visualImpact: 'LOW', functionalImpact: 'MEDIUM', complexity: 'LOW', verification: 'Verify renderer.info.memory.geometries stays constant across 10 sector switches.' },
  { id: 'IMP-12', target: 'Labels, 3D Selection Highlight & Mobile Header', category: 'FUNCTIONAL', current: 'Dense overlapping labels at zoom-out; no 3D mesh selection highlight; header wraps tall on mobile', evidence: 'Code inspection of HostelLabels.tsx & Sector02Scene.tsx', why: 'Degrades usability and visual polish on both desktop and phone screens.', action: 'Add screen-space label collision culling, amber 3D footprint selection ring, and compact collapsible mobile top bar.', mandatory: false, visualImpact: 'MEDIUM', functionalImpact: 'HIGH', complexity: 'LOW', verification: 'Verify clean 390×844 mobile & 1440×900 desktop layout in live browser.' },
];
fs.writeFileSync(path.join(REPORTS, 'improvement_roadmap.json'), JSON.stringify({ auditDate: new Date().toISOString(), items: roadmap }, null, 2));

// 10. AUDIT IMAGE MANIFEST
const auditImageManifest = {
  sector: 'Sector 02 — Residential & Hostel Zone',
  policy: 'External copyrighted images are referenced via source URLs only — NOT downloaded or redistributed, and NO AI-generated images are used as architectural evidence.',
  collections: [
    { cluster: 'new_hostels', title: 'GMP Student Housing (The Plan Award 2018)', url: 'https://www.theplan.it/eng/award-2018-housing/student-housing-iit-campus-hyderabad-india-1', views: ['Exterior elevation', '45° red precast louvers', 'Courtyard leaf-branch cluster'] },
    { cluster: 'new_hostels', title: 'RTF Case Study: IIT Hyderabad Hostel Buildings', url: 'https://www.re-thinkingthefuture.com/designing-for-typologies/a9616-iit-hyderabad-hostel-buildings/', views: ['Facade rhythm', 'Plan diagrams', 'Natural ventilation courts'] },
    { cluster: 'new_hostels', title: 'Shapoorji Pallonji Construction Documentation', url: 'https://www.shapoorjipallonji.com/', views: ['Recent multi-storey hostel tower progress'] },
    { cluster: 'old_hostels', title: 'Official HCU Hostel Gallery & Directory', url: 'https://hostel.iith.ac.in/gallery/', views: ['Classic radiant-cooled 6F concrete blocks', 'Courtyards'] },
    { cluster: 'girls_hostels', title: 'OSM Curved Footprints — Maitreyi (I) & Gargi (J)', url: 'https://www.openstreetmap.org/way/742763426', views: ['North-up vector plan'] },
    { cluster: 'dining', title: 'OSM Mess A (way/742763407) & Mess B (way/1214028278)', url: 'https://www.openstreetmap.org/way/742763407', views: ['Plan footprint & opening hours'] },
    { cluster: 'amenities', title: 'OSM Nescafe Coffee shop (way/743234721) — MISSED IN V1!', url: 'https://www.openstreetmap.org/way/743234721', views: ['Surveyed 16.4×19.6m cafe building footprint'] },
    { cluster: 'amenities', title: 'OSM OLD GYM (way/742764810) — OVERLAPS HCU PAD!', url: 'https://www.openstreetmap.org/way/742764810', views: ['Surveyed 15.4×15.1m building footprint'] },
    { cluster: 'amenities', title: 'Official HCU Facilities & Contact (Pavilion Block)', url: 'https://hostel.iith.ac.in/contact-us/', views: ['HCU office location between Kautilya & Vyasa'] },
  ],
};
fs.writeFileSync(path.join(REFS, 'audit_image_manifest.json'), JSON.stringify(auditImageManifest, null, 2));
fs.mkdirSync('references/sector-02', { recursive: true });
fs.writeFileSync('references/sector-02/audit_image_manifest.json', JSON.stringify(auditImageManifest, null, 2));

// 11. COMPARISON RECORDS (5 cluster folders)
const compSpecs = [
  ['new_hostels', 'New Hostels (8 × 10F GMP)', 'https://www.theplan.it/eng/award-2018-housing/student-housing-iit-campus-hyderabad-india-1', 'screenshots/new_hostels.png', 'Matches leaf-cluster layout, white plaster, and 45° rust-red louvers conceptually. Pending per-block built height check (Phase-1 6F vs new 10F), unique facade louver pitch, and real stair/entry cores.'],
  ['old_hostels', 'Old Hostels (Blocks A–H, 6F)', 'https://hostel.iith.ac.in/gallery/', 'screenshots/old_hostels.png', 'Correctly omits GMP red louvers and uses board-formed grey concrete with horizontal slabs. Needs realistic window bays, exterior fire stairs, removal of debug amber roof bar on C/D/F/G, and confirmed scholar names.'],
  ['girls_hostels', 'Old Girls Hostels (Maitreyi & Gargi)', 'https://www.openstreetmap.org/way/742763426', 'screenshots/girls_hostels.png', 'Curved 6F footprints accurately align with OSM. Lacks real facade vertical fins/balcony proportions, entrance porticos, and distinct roof structures.'],
  ['dining', 'Mess A & Mess B', 'https://www.openstreetmap.org/way/742763407', 'screenshots/dining_facilities.png', 'Footprints match OSM exactly, but both halls share an identical template. Missing real entries, ramps, kitchen service yards, and exterior plaza bench correction (bench 11795855827 sits inside Mess A).'],
  ['amenities', 'HCU, Hostel Circle, OLD GYM, Wet Canteen & NESCAFÉ', 'https://www.openstreetmap.org/way/743234721', 'screenshots/hostel_circle.png', 'CRITICAL defects found: schematic NESCAFÉ misplaced 179.1m from OSM way/743234721; HCU pad overlaps unmapped OLD GYM (way/742764810) by 13.86×0.13m; Wet Canteen unverified.'],
];
for (const [folder, title, refUrl, diagImg, summary] of compSpecs) {
  fs.writeFileSync(
    path.join(COMPS, folder, 'comparison.json'),
    JSON.stringify({ cluster: title, leftReferenceUrl: refUrl, rightAuditDiagnosticImage: `../../${diagImg}`, assessment: summary, aiImagesUsed: false }, null, 2)
  );
  fs.writeFileSync(
    path.join(COMPS, folder, 'comparison.md'),
    `# Side-by-Side Comparison — ${title}\n\n- **LEFT (Original Real Reference)**: ${refUrl}\n- **RIGHT (Audit Diagnostic Render)**: \`../../${diagImg}\`\n- **Finding**: ${summary}\n`
  );
}

// 12. EXECUTIVE SUMMARY & README
const execSummary = `# Sector 02 — Complete Quality Audit Executive Summary

**Mode:** Audit-Only (zero Sector 01/02 files modified or overwritten)  
**Browser Execution Disclosure:** Headless Chromium / Playwright is **not installed** in this container, so live WebGL viewport screenshots and mobile viewport visual rendering were **NOT executed** here. All findings below come from direct file/code inspection, binary GLB parsing (all 34 files), live OSM Overpass cross-referencing, polygon collision geometry tests, A* route testing, and independent web research.

## Critical Findings (Must Fix Before Acceptance)
1. **NESCAFÉ misplaced by 179.1 m (CRITICAL):** Live OSM contains the real building \`way/743234721\` (\`Nescafe Coffee shop\`, 16.4×19.6 m at \`340.61, -460.83\`), while the schematic kiosk sits at \`(162, -474)\`.
2. **HCU Pavilion overlaps unmapped OSM \`OLD GYM\` (CRITICAL):** Real OSM building \`way/742764810\` (\`OLD GYM\`, 15.4×15.1 m at \`331.81, -556.60\`) is missing from Sector 02 and overlaps the current 15×11 m HCU pad (\`332, -568\`) by **13.86 m × 0.13 m**.
3. **Navigation graph wall collisions & silent fallback (CRITICAL):** Although BFS reports **46/46 reachable**, **30 nodes lie strictly inside building polygons** (including 2 hub nodes: \`HUB-OLD-WEST\` inside Tinker's Lab and \`HUB-OLD-MID\` inside Block C), **20+ edges cross building walls** (e.g., \`Gargi → Hostel Circle\` cuts straight through Maitreyi; \`Domino's/Roll Zone\` slice through Kautilya 4×), and \`resolveWalkNodeId()\` **silently falls back to Hostel Circle** for unmapped names/POIs (\`Vyasa\`, \`Wet Canteen\`, \`NESCAFÉ\`).
4. **Bench \`11795855827\` sits inside Mess A (MEDIUM):** Should be offset to the exterior dining plaza.
5. **GLB export has \`tex: 0\` and 45 unnamed materials (MEDIUM):** Node procedural canvas fallback omits textures (13× \`undefined\` map warnings); \`EXT_mesh_gpu_instancing\` is used, so older viewers may only show 1 instance.

## Verified Evidence-Based Scoring (Honest Audit Rubric)
| Dimension | Score | Status | Basis |
|---|---|---|---|
| 1. Geographical accuracy | **6.0 / 10** | PARTIALLY_VERIFIED | 25 OSM footprints exact, but NESCAFÉ off 179.1 m & OLD GYM missing/overlapping HCU |
| 2. Architectural accuracy | **6.2 / 10** | PARTIALLY_VERIFIED | GMP white/red 45° louvers cleanly separated from Old Hostels; Mess A/B identical & Kapila approximated |
| 3. Building inventory completeness | **6.5 / 10** | PARTIALLY_VERIFIED | HCU 23/22/24 typo disclosed; \`Gargi\` copy-paste tag noted; 2 OSM buildings missed (\`OLD GYM\`, \`Nescafe\`) |
| 4. Building-level detail | **5.5 / 10** | PARTIALLY_VERIFIED | Good instanced louver/slab massing; missing doors, stairs, unique Mess A/B entries, signage |
| 5. Environmental completeness | **5.5 / 10** | PARTIALLY_VERIFIED | 78 OSM roads/paths solid; bridge lacks ramps/piers, trees scatter-placed, bench inside Mess A |
| 6. Navigation accuracy | **3.5 / 10** | **FAILED** | Centroid entrances, 2 hubs inside buildings, wall-crossing edges, silent fallback to Hostel Circle |
| 7. Three.js functionality | **7.0 / 10** | PARTIALLY_VERIFIED | Sector switching/layers/lighting/export/audit solid in code; no live browser run in container |
| 8. Visual realism | **6.0 / 10** | PARTIALLY_VERIFIED | Strong typological contrast in browser textures; GLBs export flat (\`tex: 0\`) |
| 9. Performance | **7.2 / 10** | PARTIALLY_VERIFIED | 19,096 tris / 1.9 MB compact; ~548 meshes can be batched & geometries disposed on unmount |
| 10. Overall readiness | **5.9 / 10** | **NEEDS REMEDIATION** | Do NOT treat as final until IMP-01 through IMP-04 are resolved |
`;
fs.writeFileSync(path.join(REPORTS, 'executive_summary.md'), execSummary);
fs.writeFileSync(
  path.join(ROOT, 'README.md'),
  `# Sector 02 — Complete Quality Audit Report\n\nAudit-only inspection of \`IITH_Campus360/Sector_02_Residential_Hostel_Zone/\`.\nSee \`reports/executive_summary.md\` for critical defects, scores, and \`reports/improvement_roadmap.json\` for prioritized remediation.\n\n**Note:** No headless WebGL browser is installed in this container; images in \`screenshots/\` are programmatic CAD/GIS diagnostic renders derived directly from the real OSM/Sector 02 data.\n`
);

console.log('Generated all 10 audit reports, manifest, comparisons, executive summary, and root inventory JSON.');
console.log('Total roadmap items:', roadmap.length, '| Edge collisions recorded:', edgeCollisions.length, '| Nodes inside buildings:', nodesInsideBuildings.length, '| Unmapped OSM buildings in margin:', unmappedOsmBuildings.length);
