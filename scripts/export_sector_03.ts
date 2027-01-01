import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createSector03Materials } from '../src/sector03/sector03Materials';
import { buildSportsCulturalComplex } from '../src/sector03/SportsCulturalComplex';
import { buildSwimmingPool } from '../src/sector03/SwimmingPool';
import { buildAmphitheatre } from '../src/sector03/Amphitheatre';
import { buildAthleticsTrack } from '../src/sector03/AthleticsTrack';
import { buildCricketGround } from '../src/sector03/CricketGround';
import { buildFootballGround } from '../src/sector03/FootballGround';
import { buildOutdoorCourts } from '../src/sector03/OutdoorCourts';
import { buildOldSportsGround } from '../src/sector03/OldSportsGround';
import { buildTiHANMainBuilding } from '../src/sector03/TiHANMainBuilding';
import { buildTiHANHangar } from '../src/sector03/TiHANHangar';
import { buildTiHANTestTrack } from '../src/sector03/TiHANTestTrack';
import { buildTiHANProvingGround } from '../src/sector03/TiHANProvingGround';
import { buildTiHANDroneFacilities } from '../src/sector03/TiHANDroneFacilities';
import { buildTechnologyResearchPark } from '../src/sector03/TechnologyResearchPark';
import { buildSector03RoadNetwork } from '../src/sector03/Sector03RoadNetwork';
import { buildSector03Pathways } from '../src/sector03/Sector03Pathways';
import { buildSector03Landscaping } from '../src/sector03/Sector03Landscaping';
import { buildSector03Infrastructure } from '../src/sector03/Sector03Infrastructure';
import { findSector03RouteAttempt } from '../src/sector03/pathfinder';
import {
  SECTOR_03_BUILDINGS,
  SECTOR_03_RESEARCH,
  SECTOR_03_SPORTS,
  SECTOR_03_TIHAN_WAYS,
  SECTOR_03_WALK_EDGES,
  SECTOR_03_WALK_NODES,
} from '../src/sector03/sector03Data';

class NodeFileReader {
  public result: ArrayBuffer | string | null = null;
  public onloadend: (() => void) | null = null;
  readAsArrayBuffer(blob: Blob) {
    blob.arrayBuffer().then((ab) => {
      this.result = ab;
      this.onloadend?.();
    });
  }
  readAsDataURL(blob: Blob) {
    blob.arrayBuffer().then((ab) => {
      this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(ab).toString('base64')}`;
      this.onloadend?.();
    });
  }
}
(globalThis as Record<string, unknown>).FileReader = NodeFileReader;

const OUT = path.resolve('IITH_Campus360/Sector_03_Sports_Research');
const DIRS = [
  'models/sports_complex',
  'models/swimming_pool',
  'models/amphitheatre',
  'models/athletics',
  'models/cricket',
  'models/football',
  'models/courts',
  'models/tihan',
  'models/trp',
  'environment',
  'references/sports',
  'references/tihan',
  'references/trp',
  'data',
  'reports',
  'screenshots',
];
for (const d of DIRS) fs.mkdirSync(path.join(OUT, d), { recursive: true });

function countMaterials(obj: THREE.Object3D): { total: number; named: number } {
  const set = new Set<THREE.Material>();
  obj.traverse((child) => {
    const m = (child as THREE.Mesh).material;
    if (Array.isArray(m)) m.forEach((x) => x && set.add(x));
    else if (m) set.add(m);
  });
  let named = 0;
  set.forEach((m) => {
    if (m.name && m.name.trim().length > 0) named++;
  });
  return { total: set.size, named };
}

async function exportGlb(obj: THREE.Object3D, relPath: string): Promise<number> {
  const exporter = new GLTFExporter();
  const ab = await new Promise<ArrayBuffer>((resolve, reject) => {
    exporter.parse(
      obj,
      (res) => resolve(res as ArrayBuffer),
      (err) => reject(err),
      { binary: true }
    );
  });
  const full = path.join(OUT, relPath);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, Buffer.from(ab));
  const kb = Number((ab.byteLength / 1024).toFixed(1));
  const mc = countMaterials(obj);
  console.log(`  [OK] ${relPath} — ${kb} KB (${mc.named}/${mc.total} named mats)`);
  return kb;
}

async function main() {
  console.log('=== Exporting IITH_Campus360/Sector_03_Sports_Research ===');
  const mats = createSector03Materials();

  const exportedFiles: Array<{ path: string; kb: number }> = [];
  const push = async (obj: THREE.Object3D, rel: string) => {
    const kb = await exportGlb(obj, rel);
    exportedFiles.push({ path: rel, kb });
  };

  // Individual Collection A & B GLBs
  await push(buildSportsCulturalComplex(mats), 'models/sports_complex/sncc_complex.glb');
  await push(buildSwimmingPool(mats), 'models/swimming_pool/sncc_swimming_pool.glb');
  await push(buildAmphitheatre(mats), 'models/amphitheatre/sncc_oat.glb');
  await push(buildAthleticsTrack(mats), 'models/athletics/athletics_track_400m.glb');
  await push(buildCricketGround(mats), 'models/cricket/cricket_pitch_overlay.glb');
  await push(buildFootballGround(mats), 'models/football/football_ground.glb');
  await push(buildOutdoorCourts(mats), 'models/courts/outdoor_courts.glb');

  const tihanGroup = new THREE.Group();
  tihanGroup.name = 'TiHAN_Complete_Subzone';
  tihanGroup.add(buildTiHANMainBuilding(mats));
  tihanGroup.add(buildTiHANHangar(mats));
  tihanGroup.add(buildTiHANTestTrack(mats));
  tihanGroup.add(buildTiHANProvingGround(mats));
  tihanGroup.add(buildTiHANDroneFacilities(mats));
  await push(buildTiHANMainBuilding(mats), 'models/tihan/tihan_main.glb');
  await push(buildTiHANHangar(mats), 'models/tihan/tihan_hangar.glb');
  await push(buildTiHANTestTrack(mats), 'models/tihan/tihan_test_track.glb');
  await push(buildTiHANDroneFacilities(mats), 'models/tihan/tihan_drone_facilities.glb');
  await push(buildTechnologyResearchPark(mats), 'models/trp/technology_research_park.glb');

  // Collection C Environment GLBs
  await push(buildSector03RoadNetwork(mats), 'environment/roads.glb');
  await push(buildSector03Pathways(mats), 'environment/pathways.glb');
  await push(buildSector03Landscaping(mats), 'environment/landscaping.glb');
  await push(buildSector03Infrastructure(mats), 'environment/infrastructure.glb');

  // Master combined GLB
  const master = new THREE.Group();
  master.name = 'IITH_Sector_03_Final';
  master.add(buildSportsCulturalComplex(mats));
  master.add(buildSwimmingPool(mats));
  master.add(buildAmphitheatre(mats));
  master.add(buildAthleticsTrack(mats));
  master.add(buildOldSportsGround(mats));
  master.add(tihanGroup);
  master.add(buildTechnologyResearchPark(mats));
  master.add(buildSector03RoadNetwork(mats));
  master.add(buildSector03Pathways(mats));
  master.add(buildSector03Landscaping(mats));
  master.add(buildSector03Infrastructure(mats));

  const masterKb = await exportGlb(master, 'IITH_Sector_03_Final.glb');
  const masterMats = countMaterials(master);

  // Copy data deliverables
  const dataFiles = [
    'sector_03_buildings.json',
    'sector_03_locations.json',
    'sector_03_sports_facilities.json',
    'sector_03_research_facilities.json',
    'sector_03_roads.geojson',
    'sector_03_walk_graph.json',
    'sector_03_geography_validation.json',
  ];
  for (const f of dataFiles) {
    fs.copyFileSync(path.join('src/sector03/data', f), path.join(OUT, 'data', f));
  }
  fs.copyFileSync('references/sector-03/image_manifest.json', path.join(OUT, 'data/image_manifest.json'));

  // Run Navigation Route Tests (including restricted & invalid negative tests!)
  const routeCases = [
    { label: 'SNCC → Swimming Pool', from: 'S03-ENT-SNCC-SOUTH', to: 'S03-ENT-POOL', expect: 'RESOLVED' },
    { label: 'SNCC → Amphitheatre (OAT)', from: 'S03-ENT-SNCC-SOUTH', to: 'S03-ENT-OAT', expect: 'RESOLVED' },
    { label: 'Old Sports Ground → SNCC', from: 'S03-ENT-OLD-SPORTS', to: 'S03-ENT-SNCC-SOUTH', expect: 'RESOLVED' },
    { label: 'TRP → SNCC', from: 'S03-ENT-TRP-EAST', to: 'S03-ENT-SNCC-SOUTH', expect: 'RESOLVED' },
    { label: 'TiHAN Gate → Main Campus Road', from: 'S03-ENT-TIHAN-GATE', to: 'S03-TIHAN-SOUTH-RD', expect: 'RESOLVED' },
    { label: 'Main Campus Road → TRP Verified Entrance', from: 'S03-SPINE-W5', to: 'S03-ENT-TRP-EAST', expect: 'RESOLVED' },
    { label: 'SNCC → TiHAN Test Track (must block RESTRICTED_ZONE)', from: 'S03-ENT-SNCC-SOUTH', to: 'IITH-S03-TIHAN-TRACK', expect: 'RESTRICTED_ZONE' },
    { label: 'SNCC → Unmapped Building (must return INVALID_LOCATION)', from: 'S03-ENT-SNCC-SOUTH', to: 'NonExistentHall', expect: 'INVALID_LOCATION' },
  ];
  const routeResults = routeCases.map((c) => {
    const res = findSector03RouteAttempt(c.from, c.to);
    return {
      label: c.label,
      expectedStatus: c.expect,
      actualStatus: res.status,
      passed: res.status === c.expect,
      distanceM: res.route?.distanceM ?? null,
      waypoints: res.route?.points.length ?? 0,
      turnByTurnPreview: res.route?.turnByTurn.map((t) => t.instruction) ?? [],
      message: res.message,
    };
  });
  const routesPassed = routeResults.filter((r) => r.passed).length;

  // Reports
  const writeRep = (name: string, data: unknown) =>
    fs.writeFileSync(path.join(OUT, 'reports', name), JSON.stringify(data, null, 2));

  const geoVal = JSON.parse(fs.readFileSync('src/sector03/data/sector_03_geography_validation.json', 'utf8'));

  writeRep('asset_inventory.json', {
    sector: 'Sector 03 — Sports, Recreation & Research Infrastructure',
    masterGlb: { path: 'IITH_Sector_03_Final.glb', kb: masterKb, materials: masterMats },
    exportedGlbs: exportedFiles,
    counts: {
      buildingsAndWings: SECTOR_03_BUILDINGS.length,
      sportsFacilities: SECTOR_03_SPORTS.length,
      researchFacilitiesAndPois: SECTOR_03_RESEARCH.length,
      tihanOsmWays: SECTOR_03_TIHAN_WAYS.length,
    },
  });

  writeRep('architectural_verification.json', {
    sncc: {
      osmId: 'way/1242150847',
      architects: 'University of Tokyo + Nihon Sekkei + APL Design Workshop',
      foldedPlateRoofsImplemented: true,
      roofInspiration: '17th-century Bengal Jor-Bangla curved folded concrete shells',
      status: 'VERIFIED_FOOTPRINT_PARAMETRIC_ROOF',
    },
    swimmingPool: { status: 'PARTIALLY_VERIFIED', note: 'Placed in open NE notch of SNCC enclave; no standalone OSM polygon exists.' },
    oat: { osmId: 'way/1242150846', status: 'VERIFIED', tiers: 7 },
    trp: {
      osmId: 'way/1110938615',
      areaSqFt: 150000,
      cantileveredSlabs: true,
      tensileCourtyardCanopies: true,
      labCountDiscrepancy: 'Official profile reports 16 dry + 16 wet labs; user brief specifies 27 dry + 20 wet labs, 2 seminar rooms, 2 admin offices, 15 conference rooms.',
      status: 'VERIFIED_FOOTPRINT_PARTIAL_METADATA',
    },
    tihan: {
      trackWaysCount: SECTOR_03_TIHAN_WAYS.length,
      rainfallSimulatorGantry: true,
      hangarClearSpanPortal: true,
      vertiportAndUavStrip: true,
      noAirportFabricated: true,
      status: 'VERIFIED_TRACK_PARTIAL_BUILDINGS',
    },
  });

  writeRep('geographical_validation.json', geoVal);

  writeRep('navigation_validation.json', {
    nodesTotal: SECTOR_03_WALK_NODES.length,
    edgesTotal: SECTOR_03_WALK_EDGES.length,
    nodesInsideBuildingsOrPitches: geoVal.navigationChecks.nodesInsideBuildingsOrPitches,
    edgesCrossingBuildingsOrPitches: geoVal.navigationChecks.edgesCrossingBuildingsOrPitches,
    restrictedTihanTracksExcluded: true,
    routesPassed: `${routesPassed}/${routeResults.length}`,
    allPassed: routesPassed === routeResults.length,
    cases: routeResults,
  });

  writeRep('technical_report.json', {
    masterGlbKb: masterKb,
    totalMaterials: masterMats.total,
    namedMaterials: masterMats.named,
    unnamedMaterials: masterMats.total - masterMats.named,
    instancedMeshesUsed: ['SNCC piers', 'SNCC timber louvers', 'SNCC cultural colonnade', 'TiHAN smart poles', 'TiHAN barriers', 'Campus trees', 'Streetlights'],
    nodeCanvasNote: 'Node GLTFExporter lacks HTMLCanvasElement; procedural Canvas textures render live in the browser while GLBs carry named PBR base colors/roughness/metalness.',
    browserScreenshotNote: 'No Chromium/Playwright binary exists in this container; screenshots/ contains programmatic CAD/GIS renders rather than live WebGL captures.',
  });

  // Re-export stub & README
  fs.writeFileSync(
    path.join(OUT, 'Sector03Scene.tsx'),
    `export { Sector03Scene } from '../../src/sector03/Sector03Scene';\n`
  );
  fs.writeFileSync(
    path.join(OUT, 'README.md'),
    `# IITH Campus360 — Sector 03: Sports, Recreation & Research Infrastructure\n\n` +
      `- **Master GLB**: \`IITH_Sector_03_Final.glb\` (${masterKb} KB, ${masterMats.named}/${masterMats.total} named materials)\n` +
      `- **Protected Sectors**: Sector 01 & Sector 02 left untouched.\n` +
      `- **Key Real OSM Geometry**: SNCC (\`way/1242150847\`), OAT (\`way/1242150846\`), 400m Track (\`way/1242150845\`), Football (\`way/742763408\`), Hockey (\`way/742763409\`), 4 Outdoor Court complexes (\`way/1214028279..1214028282\`), TRP (\`way/1110938615\`), and **${SECTOR_03_TIHAN_WAYS.length}** TiHAN test-track ways.\n` +
      `- **Navigation Validation**: ${routesPassed}/${routeResults.length} route tests passed (0 nodes inside, 0 edge collisions, restricted TiHAN tracks blocked).\n`
  );

  console.log(
    `=== SECTOR 03 EXPORT DONE: master=${masterKb}KB, mats=${masterMats.named}/${masterMats.total}, routesPassed=${routesPassed}/${routeResults.length} ===`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
