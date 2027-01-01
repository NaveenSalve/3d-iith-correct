import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const RAW_OSM_PATH = '/tmp/iith_osm_raw.json';
const BUILDINGS_PATH = path.join(ROOT, 'src/data/campus_buildings.json');
const GIS_PATH = path.join(ROOT, 'src/data/osm_campus_gis.json');

const OUT_APP_DIR = path.join(ROOT, 'src/sector01/data');
const OUT_PKG_DIR = path.join(ROOT, 'IITH_Campus360/Sector_01_Academic_Core/data');

fs.mkdirSync(OUT_APP_DIR, { recursive: true });
fs.mkdirSync(OUT_PKG_DIR, { recursive: true });

const ORIGIN_LAT = 17.5922973;
const ORIGIN_LON = 78.1237173;
const M_PER_DEG_LAT = 110680;
const M_PER_DEG_LON = 111320 * Math.cos((ORIGIN_LAT * Math.PI) / 180);

function localToLatLon(x, z) {
  return {
    lat: Number((ORIGIN_LAT - z / M_PER_DEG_LAT).toFixed(6)),
    lon: Number((ORIGIN_LON + x / M_PER_DEG_LON).toFixed(6)),
  };
}

function latLonToLocal(lat, lon) {
  return {
    x: Number(((lon - ORIGIN_LON) * M_PER_DEG_LON).toFixed(2)),
    z: Number((-(lat - ORIGIN_LAT) * M_PER_DEG_LAT).toFixed(2)),
  };
}

function polyArea(pts) {
  let a = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    a += pts[i].x * pts[j].z - pts[j].x * pts[i].z;
  }
  return Math.abs(a) / 2;
}

function bearingDeg(dx, dz) {
  return Number((((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360).toFixed(1));
}

function compassDir(deg) {
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(deg / 22.5) % 16];
}

const allBuildings = JSON.parse(fs.readFileSync(BUILDINGS_PATH, 'utf8'));
const gis = JSON.parse(fs.readFileSync(GIS_PATH, 'utf8'));
const rawOsm = fs.existsSync(RAW_OSM_PATH) ? JSON.parse(fs.readFileSync(RAW_OSM_PATH, 'utf8')) : { elements: [] };

const SECTOR_01_SPECS = [
  {
    sectorId: 'IITH-AC-001',
    osmBuildingId: 'IITH-OSM-1249792332',
    slug: 'admin-block',
    glbFile: 'admin_block.glb',
    officialName: 'Admin Block / Hall of Fame',
    shortName: 'Admin Block',
    architecturalStatus: 'PARTIALLY_VERIFIED',
    footprintStatus: 'VERIFIED',
    facadeStatus: 'PARTIALLY_VERIFIED',
    architect: 'Not independently confirmed in accessible public records',
    publishedAreaSqM: null,
    floorsPublished: 'G+3 (estimated from OSM shadow/height; unconfirmed)',
    heightSource: 'Estimated 14.7 m (4 levels) in OSM processing',
    keyFeatures: [
      'Cross-shaped / multi-wing 12-vertex OSM footprint (~58.2 m x 58.7 m, 1,724.2 sq.m ground area)',
      'Fair-faced concrete & light masonry modern wings (stylistic consistency with central academic zone)',
      'Cantilevered main entrance portal and shaded colonnade facing northern KRC plaza',
      'Recessed horizontal ribbon glazing with vertical concrete fins/mullions',
      'Terraced entrance forecourt connecting toward the informal bollard seating node (OSM 11795842629)',
      'Flat roof parapet with solar/HVAC screen enclosures',
    ],
    unresolvedNotes: [
      'Some public photo galleries conflate Hall of Fame views with adjacent LHC/central tour viewpoints.',
      'Exact rear elevation fenestration and interior floor count require on-site or official elevation drawings.',
      'Relative position check: Located ~78 m S of KRC and ~110 m E of DoD (differs from briefing note stating SW of DoD).',
    ],
    officialSources: [
      'https://www.iith.ac.in/visit/',
      'https://design.iith.ac.in/icord25/wp-content/uploads/2025/01/How-to-reach-IIT-Hyderabad.pdf#page=3',
      'https://pr.iith.ac.in/reports/brochure/IITH%20Brochure%202026.pdf',
      'https://www.openstreetmap.org/way/1249792332',
    ],
  },
  {
    sectorId: 'IITH-AC-002',
    osmBuildingId: 'IITH-OSM-1249792333',
    slug: 'krc',
    glbFile: 'krc.glb',
    officialName: 'Knowledge Resource Centre (KRC)',
    shortName: 'KRC',
    architecturalStatus: 'VERIFIED',
    footprintStatus: 'VERIFIED',
    facadeStatus: 'VERIFIED',
    architect: 'Published in IITH Official Brochure 2026 / GRIHA-4 building records',
    publishedAreaSqM: 9325.61,
    floorsPublished: 'G+3 (4 storeys; relocated March 27, 2024)',
    heightSource: '19.1 m scaled to G+3 + hyperbolic paraboloid shell crown (~22 m peak)',
    keyFeatures: [
      'Square ~61.55 m x 61.22 m OSM footprint (3,565.3 sq.m plinth; 9,325.61 sq.m published built-up)',
      'Ground-floor fair-faced exposed concrete structural & parabolic arches of varied widths/heights',
      'Dry-stone masonry cladding wrapping the lower podium up to ~11 m',
      'Recessed double-glazed curtain-wall upper facade with dark anodized aluminum mullions',
      'Central square atrium/skylight framed by 4 hyperbolic paraboloid (hypar) concrete shell roofs',
      'External grand entrance stairways, accessible ramps, and central courtyard landscape',
      'Adjacent KRC Food Court node mapped at OSM 11813562072',
    ],
    unresolvedNotes: [
      'Exact arch span ratios and stone bond coursing are modeled to match documented architectural photos and brochure descriptions rather than CAD drawings.',
      'Relative position check: Located ~78 m N of Admin Block and ~162 m E of LHC (differs from briefing note stating SE of Admin).',
    ],
    officialSources: [
      'https://pr.iith.ac.in/reports/brochure/IITH%20Brochure%202026.pdf',
      'https://library.iith.ac.in/',
      'https://www.iith.ac.in/visit/',
      'https://www.openstreetmap.org/way/1249792333',
    ],
  },
  {
    sectorId: 'IITH-AC-003',
    osmBuildingId: 'IITH-OSM-1249792334',
    slug: 'lecture-hall-complex',
    glbFile: 'lecture_hall_complex.glb',
    officialName: 'Lecture Hall Complex (LHC)',
    shortName: 'LHC',
    architecturalStatus: 'VERIFIED',
    footprintStatus: 'VERIFIED',
    facadeStatus: 'VERIFIED',
    architect: 'CCBA Designs (Prof. Christopher Charles Benninger)',
    publishedAreaSqM: 15763,
    floorsPublished: 'Two-level central spine / 15 auditoria across 12,050 sq.m site',
    heightSource: '11.4 m base auditorium datum with sweeping roof spines up to ~14.5 m',
    keyFeatures: [
      'Exact 37-vertex curved OSM footprint (~191.3 m x 76.3 m, 8,308.6 sq.m footprint)',
      '15 auditorium drum/pod volumes arranged along flanking north & south arcs',
      'Two-level ~29 ft (~8.84 m) open-air central pedestrian street/spine running E-W',
      'Sweeping white fair-faced curved RC shear walls and undulating curved roof spines',
      'Fluid pedestrian ramps and sculptural inter-level staircases crossing the spine',
      'Clerestory skylights integrated along auditorium roof ridges for natural daylight',
      'Shaded ground colonnade piers and open threshold plazas facing DoD and KRC',
    ],
    unresolvedNotes: [
      'OSM polygon envelopes both wings and central spine bridge zones; curved internal canyon carved programmatically to reflect published ArchDaily/CCBA plans.',
      'Relative position check: Located ~112 m NNW of DoD and ~162 m W of KRC (differs from briefing note stating E of DoD).',
    ],
    officialSources: [
      'https://www.ccba.in/project/indian-institute-of-technology-%28iit%29',
      'https://www.archdaily.com/1027596/lecture-hall-complex-iit-hyderabad-ccba-designs',
      'https://pr.iith.ac.in/reports/brochure/IITH%20Brochure%202026.pdf',
      'https://www.openstreetmap.org/way/1249792334',
    ],
  },
  {
    sectorId: 'IITH-AC-004',
    osmBuildingId: 'IITH-OSM-1252801129',
    slug: 'department-of-design',
    glbFile: 'department_of_design.glb',
    officialName: 'Department of Design (DoD)',
    shortName: 'Design Dept.',
    architecturalStatus: 'PARTIALLY_VERIFIED',
    footprintStatus: 'VERIFIED',
    facadeStatus: 'PARTIALLY_VERIFIED',
    architect: 'Indo-Japanese master-plan architectural language',
    publishedAreaSqM: null,
    floorsPublished: '4 storeys (verified via OSM tag building:levels=4)',
    heightSource: '14.7 m (4 levels, OSM building:levels=4)',
    keyFeatures: [
      'Exact 7-vertex stepped L-plan OSM footprint (~95.4 m x 50.8 m, 4,104.5 sq.m ground area)',
      'Clean Indo-Japanese concrete-and-glass tectonic composition with deep horizontal overhangs',
      'Double-height north-light studio glazing bands with rhythmic vertical sunshade fins',
      'Recessed open-air courtyard terrace and stepped outdoor collaboration decks',
      'External sculptural open walkway staircase connecting upper design studios',
      'Roofline north-light sawtooth/clerestory studio monitors & shaded skylight frames',
    ],
    unresolvedNotes: [
      'Specific south and west rear elevations lack complete publicly indexed elevation photographs.',
      'Exact interior studio partitions and roof skylight angles are inferred from exterior architectural cues.',
    ],
    officialSources: [
      'https://design.iith.ac.in/about/facilities/',
      'https://code.design.iith.ac.in/about',
      'https://www.openstreetmap.org/way/1252801129',
    ],
  },
  {
    sectorId: 'IITH-AC-005',
    osmBuildingId: 'IITH-OSM-1110938613',
    slug: 'research-centre',
    glbFile: 'research_centre.glb',
    officialName: 'Research Centre / Research Complex',
    shortName: 'Research Centre',
    architecturalStatus: 'PENDING_VERIFICATION',
    footprintStatus: 'VERIFIED',
    facadeStatus: 'PENDING_VERIFICATION',
    architect: 'Not verified from accessible public elevation sources',
    publishedAreaSqM: null,
    floorsPublished: 'Estimated 5 storeys (unconfirmed)',
    heightSource: '18.0 m estimated blockout height (pending elevation survey)',
    keyFeatures: [
      'Exact 10-vertex faceted/elongated OSM footprint (~54.3 m x 72.0 m, 3,103.6 sq.m ground area)',
      'Restrained neutral institutional architectural blockout preserving exact GIS massing',
      'Schematic curtain-wall/ribbon window bands marked explicitly as PENDING_VERIFICATION',
      'Shaded ground entry apron and schematic rooftop mechanical screen',
    ],
    unresolvedNotes: [
      'Insufficient verified multi-angle exterior photographs indexed for exact Research Complex facade geometry.',
      'No architectural fabrication invented beyond clean neutral massing over the real OSM polygon.',
      'Relative position check: Located ~253 m N of KRC (separated by Dept. of Math/Physics/LA OSM way/1270800308), not immediately east of KRC.',
    ],
    officialSources: [
      'https://www.openstreetmap.org/way/1110938613',
      'https://www.iith.ac.in/visit/',
    ],
  },
];

// Build detailed building records
const sectorBuildings = SECTOR_01_SPECS.map((spec) => {
  const b = allBuildings.find((item) => item.id === spec.osmBuildingId);
  if (!b) {
    throw new Error(`Missing OSM building ${spec.osmBuildingId} in campus_buildings.json`);
  }
  const xs = b.polygon.map((p) => p.x);
  const zs = b.polygon.map((p) => p.z);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  const ll = localToLatLon(b.position.x, b.position.z);
  const areaSqM = Number(polyArea(b.polygon).toFixed(1));

  return {
    id: spec.sectorId,
    osmBuildingId: spec.osmBuildingId,
    osmWayId: b.osmId,
    slug: spec.slug,
    glbFile: spec.glbFile,
    name: spec.officialName,
    osmName: b.name,
    shortName: spec.shortName,
    sector: 'Sector 01 — Central Academic Core',
    status: spec.architecturalStatus,
    footprintStatus: spec.footprintStatus,
    facadeStatus: spec.facadeStatus,
    architect: spec.architect,
    coordinates: {
      lat: ll.lat,
      lon: ll.lon,
      originRef: { lat: ORIGIN_LAT, lon: ORIGIN_LON },
    },
    position: b.position,
    bbox: {
      minX: Number(minX.toFixed(2)),
      maxX: Number(maxX.toFixed(2)),
      minZ: Number(minZ.toFixed(2)),
      maxZ: Number(maxZ.toFixed(2)),
      widthM: Number((maxX - minX).toFixed(2)),
      depthM: Number((maxZ - minZ).toFixed(2)),
    },
    footprintAreaSqM: areaSqM,
    publishedBuiltUpSqM: spec.publishedAreaSqM,
    floors: b.floors,
    floorsPublished: spec.floorsPublished,
    heightM: b.height,
    heightSource: spec.heightSource,
    polygon: b.polygon,
    keyFeatures: spec.keyFeatures,
    unresolvedNotes: spec.unresolvedNotes,
    officialSources: spec.officialSources,
    entranceNodeId: b.entranceNodeId,
  };
});

// Pairwise spatial verification matrix
const pairwiseDistances = [];
for (let i = 0; i < sectorBuildings.length; i++) {
  for (let j = i + 1; j < sectorBuildings.length; j++) {
    const a = sectorBuildings[i];
    const b = sectorBuildings[j];
    const dx = b.position.x - a.position.x;
    const dz = b.position.z - a.position.z;
    const deg = bearingDeg(dx, dz);
    pairwiseDistances.push({
      fromId: a.id,
      fromName: a.shortName,
      toId: b.id,
      toName: b.shortName,
      distanceM: Number(Math.hypot(dx, dz).toFixed(1)),
      bearingDeg: deg,
      compassFromTo: compassDir(deg),
    });
  }
}

// Compute Sector 01 center/bounds
const sXs = sectorBuildings.flatMap((b) => b.polygon.map((p) => p.x));
const sZs = sectorBuildings.flatMap((b) => b.polygon.map((p) => p.z));
const sectorBounds = {
  minX: Number((Math.min(...sXs) - 35).toFixed(1)),
  maxX: Number((Math.max(...sXs) + 35).toFixed(1)),
  minZ: Number((Math.min(...sZs) - 35).toFixed(1)),
  maxZ: Number((Math.max(...sZs) + 35).toFixed(1)),
};
sectorBounds.centerX = Number(((sectorBounds.minX + sectorBounds.maxX) / 2).toFixed(2));
sectorBounds.centerZ = Number(((sectorBounds.minZ + sectorBounds.maxZ) / 2).toFixed(2));
sectorBounds.widthM = Number((sectorBounds.maxX - sectorBounds.minX).toFixed(1));
sectorBounds.depthM = Number((sectorBounds.maxZ - sectorBounds.minZ).toFixed(1));

// Clip road segments roughly to padded Sector 01 envelope
const padMinX = sectorBounds.minX - 25;
const padMaxX = sectorBounds.maxX + 25;
const padMinZ = sectorBounds.minZ - 25;
const padMaxZ = sectorBounds.maxZ + 25;

function inPad(p) {
  return p.x >= padMinX && p.x <= padMaxX && p.z >= padMinZ && p.z <= padMaxZ;
}

const sectorRoads = [];
const geojsonFeatures = [];

for (const r of gis.roads) {
  // Split polyline into contiguous sub-segments inside padded box (keep 1 adjacent vertex for smooth exit)
  let current = [];
  for (let i = 0; i < r.points.length; i++) {
    const p = r.points[i];
    const prevIn = i > 0 && inPad(r.points[i - 1]);
    const nextIn = i < r.points.length - 1 && inPad(r.points[i + 1]);
    if (inPad(p) || prevIn || nextIn) {
      current.push(p);
    } else if (current.length >= 2) {
      sectorRoads.push({
        id: `${r.id}-seg${sectorRoads.length}`,
        osmId: r.osmId,
        name: r.name || 'Campus Pathway',
        highway: r.highway,
        points: current,
      });
      current = [];
    } else {
      current = [];
    }
  }
  if (current.length >= 2) {
    sectorRoads.push({
      id: `${r.id}-seg${sectorRoads.length}`,
      osmId: r.osmId,
      name: r.name || 'Campus Pathway',
      highway: r.highway,
      points: current,
    });
  }
}

for (const r of sectorRoads) {
  geojsonFeatures.push({
    type: 'Feature',
    properties: {
      id: r.id,
      osmId: r.osmId,
      name: r.name,
      highway: r.highway,
      source: 'OpenStreetMap (ODbL)',
    },
    geometry: {
      type: 'LineString',
      coordinates: r.points.map((p) => {
        const ll = localToLatLon(p.x, p.z);
        return [ll.lon, ll.lat];
      }),
    },
  });
}

// Add Sector 01 building footprints to GeoJSON too for GIS verification
for (const b of sectorBuildings) {
  const ring = b.polygon.map((p) => {
    const ll = localToLatLon(p.x, p.z);
    return [ll.lon, ll.lat];
  });
  ring.push(ring[0]);
  geojsonFeatures.push({
    type: 'Feature',
    properties: {
      id: b.id,
      osmWayId: b.osmWayId,
      name: b.name,
      status: b.status,
      footprintAreaSqM: b.footprintAreaSqM,
      featureType: 'building_footprint',
    },
    geometry: {
      type: 'Polygon',
      coordinates: [ring],
    },
  });
}

// Nearby real OSM POIs (benches, food court, rocks, cafes)
const sectorPois = [];
for (const el of rawOsm.elements) {
  if (el.type === 'node' && el.tags) {
    const loc = latLonToLocal(el.lat, el.lon);
    if (loc.x >= sectorBounds.minX && loc.x <= sectorBounds.maxX && loc.z >= sectorBounds.minZ && loc.z <= sectorBounds.maxZ) {
      const interesting =
        el.tags.amenity === 'bench' ||
        el.tags.amenity === 'fast_food' ||
        el.tags.amenity === 'cafe' ||
        el.tags.natural === 'stone' ||
        (el.tags.tourism === 'information' && el.tags.name && el.tags.name !== 'No Parking');
      if (interesting) {
        sectorPois.push({
          osmId: el.id,
          name: el.tags.name || el.tags.amenity || el.tags.natural,
          kind: el.tags.natural === 'stone' ? 'stone' : el.tags.amenity || el.tags.information || 'poi',
          lat: Number(el.lat.toFixed(6)),
          lon: Number(el.lon.toFixed(6)),
          x: loc.x,
          z: loc.z,
          note: el.tags.description || el.tags.backrest || undefined,
        });
      }
    }
  }
}

// Nearby context buildings (shown muted & ghosted in Sector 01 so real urban framing is preserved without pulling focus)
const targetSet = new Set(SECTOR_01_SPECS.map((s) => s.osmBuildingId));
const contextBuildings = allBuildings
  .filter(
    (b) =>
      !targetSet.has(b.id) &&
      b.position.x >= sectorBounds.minX - 50 &&
      b.position.x <= sectorBounds.maxX + 50 &&
      b.position.z >= sectorBounds.minZ - 50 &&
      b.position.z <= sectorBounds.maxZ + 50
  )
  .map((b) => ({
    id: b.id,
    osmId: b.osmId,
    name: b.name,
    shortName: b.shortName,
    position: b.position,
    height: b.height,
    polygon: b.polygon,
  }));

// Build locations list (buildings + verified POIs)
const sectorLocations = [
  ...sectorBuildings.map((b) => ({
    id: b.id,
    name: b.name,
    shortName: b.shortName,
    kind: 'building',
    status: b.status,
    lat: b.coordinates.lat,
    lon: b.coordinates.lon,
    position: b.position,
    osmWayId: b.osmWayId,
    entranceNodeId: b.entranceNodeId,
  })),
  ...sectorPois
    .filter((p) => p.kind === 'fast_food' || p.kind === 'cafe' || p.kind === 'bench')
    .map((p) => ({
      id: `IITH-S01-POI-${p.osmId}`,
      name: p.name,
      shortName: p.name,
      kind: p.kind,
      status: 'VERIFIED',
      lat: p.lat,
      lon: p.lon,
      position: { x: p.x, y: 0, z: p.z },
      osmNodeId: p.osmId,
    })),
];

const spatialMismatchReport = [
  {
    pair: 'Admin Block vs Department of Design',
    briefingStatement: 'Southwest of Department of Design',
    actualOsmRelation: '110.0 m East (bearing 95.6° from DoD to Admin)',
    action: 'Retained surveyed OSM coordinate positions; flagged for official campus map overlay check.',
  },
  {
    pair: 'KRC vs Admin Block',
    briefingStatement: 'Southeast of Admin Block',
    actualOsmRelation: '78.1 m North (bearing 355.0° from Admin to KRC)',
    action: 'Retained surveyed OSM coordinate positions; flagged for official campus map overlay check.',
  },
  {
    pair: 'Lecture Hall Complex vs Department of Design',
    briefingStatement: 'East of Department of Design',
    actualOsmRelation: '111.8 m North-Northwest (bearing 329.8° from DoD to LHC)',
    action: 'Retained surveyed OSM coordinate positions; flagged for official campus map overlay check.',
  },
  {
    pair: 'Research Centre vs KRC',
    briefingStatement: 'East of KRC',
    actualOsmRelation: '253.3 m North (bearing 354.7° from KRC to Research Centre; Dept. of Math/Physics/LA sits between them)',
    action: 'Retained surveyed OSM coordinate positions; flagged for official campus map overlay check.',
  },
];

const buildingsPayload = {
  metadata: {
    sector: 'Sector 01 — Central Academic Core',
    institute: 'Indian Institute of Technology Hyderabad (IITH), Kandi, Sangareddy, Telangana 502284',
    originLat: ORIGIN_LAT,
    originLon: ORIGIN_LON,
    coordinateSystem: 'Local ENU tangent plane (+X East, +Y Up, +Z South / North = -Z)',
    gisSource: 'OpenStreetMap live Overpass API extract (© OpenStreetMap contributors, ODbL 1.0)',
    bounds: sectorBounds,
    generatedAt: new Date().toISOString(),
    missingInputFiles: [
      'IITH_Campus360_Buildings.glb (not present in workspace)',
      'IITH_Campus360_First_Asset_Collection.zip (not present in workspace)',
    ],
    verificationCounts: {
      VERIFIED: sectorBuildings.filter((b) => b.status === 'VERIFIED').length,
      PARTIALLY_VERIFIED: sectorBuildings.filter((b) => b.status === 'PARTIALLY_VERIFIED').length,
      PENDING_VERIFICATION: sectorBuildings.filter((b) => b.status === 'PENDING_VERIFICATION').length,
    },
  },
  buildings: sectorBuildings,
  pairwiseDistances,
  spatialMismatchReport,
};

const roadsGeojson = {
  type: 'FeatureCollection',
  name: 'IITH_Sector_01_Roads_And_Footprints',
  crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' } },
  features: geojsonFeatures,
};

const contextPayload = {
  bounds: sectorBounds,
  roads: sectorRoads,
  pois: sectorPois,
  contextBuildings,
};

function writeBoth(filename, data) {
  const str = JSON.stringify(data, null, 2);
  fs.writeFileSync(path.join(OUT_APP_DIR, filename), str, 'utf8');
  fs.writeFileSync(path.join(OUT_PKG_DIR, filename), str, 'utf8');
}

writeBoth('sector_01_buildings.json', buildingsPayload);
writeBoth('sector_01_locations.json', { metadata: buildingsPayload.metadata, locations: sectorLocations });
writeBoth('sector_01_roads.geojson', roadsGeojson);
writeBoth('sector_01_context.json', contextPayload);

console.log('Sector 01 data exported:');
console.log('  Buildings:', sectorBuildings.length);
console.log('  Roads/paths clipped:', sectorRoads.length);
console.log('  POIs:', sectorPois.length);
console.log('  Context buildings:', contextBuildings.length);
console.log('  Bounds:', sectorBounds);
console.log('  Verification:', buildingsPayload.metadata.verificationCounts);
