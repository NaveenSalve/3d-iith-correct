import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createSector02Materials } from '../src/sector02/sector02Materials';
import {
  ADDITIONAL_AMENITIES,
  ADDITIONAL_HOSTELS,
  MESS_A,
  MESS_B,
  NEW_HOSTELS,
  OLD_GIRLS_HOSTELS,
  OLD_HOSTEL_AMENITIES,
  OLD_HOSTELS,
} from '../src/sector02/sector02Data';
import { buildHostelBuilding } from '../src/sector02/HostelBuilding';
import { buildMessA } from '../src/sector02/MessA';
import { buildMessB } from '../src/sector02/MessB';
import { buildHCUPavilion } from '../src/sector02/HCUPavilion';
import { buildHostelCircle } from '../src/sector02/HostelCircle';
import { buildWetCanteen } from '../src/sector02/WetCanteen';
import { buildNescafe } from '../src/sector02/Nescafe';
import { buildHostelRoadNetwork } from '../src/sector02/HostelRoadNetwork';
import { buildHostelPathways } from '../src/sector02/HostelPathways';
import { buildHostelLandscaping } from '../src/sector02/HostelLandscaping';
import { buildHostelInfrastructure } from '../src/sector02/HostelInfrastructure';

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

const OUT = path.resolve('IITH_Campus360/Sector_02_Residential_Hostel_Zone');
const MODELS_DIR = path.join(OUT, 'models');
const ENV_DIR = path.join(OUT, 'environment');
const DATA_DIR = path.join(OUT, 'data');
const SHOTS_DIR = path.join(OUT, 'screenshots');

const SUBDIRS = [
  path.join(MODELS_DIR, 'new_hostels'),
  path.join(MODELS_DIR, 'old_hostels'),
  path.join(MODELS_DIR, 'old_girls_hostels'),
  path.join(MODELS_DIR, 'additional_hostels'),
  path.join(MODELS_DIR, 'mess_a'),
  path.join(MODELS_DIR, 'mess_b'),
  path.join(MODELS_DIR, 'hcu'),
  path.join(MODELS_DIR, 'food_facilities'),
  ENV_DIR,
  DATA_DIR,
  SHOTS_DIR,
];
for (const d of SUBDIRS) fs.mkdirSync(d, { recursive: true });

function exportGlb(object: THREE.Object3D, outPath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      object,
      (res) => {
        if (!(res instanceof ArrayBuffer)) {
          reject(new Error(`Expected ArrayBuffer for ${outPath}`));
          return;
        }
        const buf = Buffer.from(res);
        if (buf.readUInt32LE(0) !== 0x46546c67) {
          reject(new Error(`Invalid GLB magic header in ${outPath}`));
          return;
        }
        fs.writeFileSync(outPath, buf);
        resolve(buf.byteLength);
      },
      (err) => reject(err),
      { binary: true }
    );
  });
}

async function main() {
  const mats = createSector02Materials();
  const combined = new THREE.Group();
  combined.name = 'IITH_Sector_02_Final';

  console.log('=== Exporting Sector 02 Residential & Hostel Zone GLBs ===');

  const exportIndiv = async (obj: THREE.Group, relPath: string) => {
    const clone = obj.clone(true);
    clone.position.set(0, 0, 0);
    const bytes = await exportGlb(clone, path.join(MODELS_DIR, relPath));
    console.log(`  [OK] models/${relPath} — ${(bytes / 1024).toFixed(1)} KB`);
    combined.add(obj);
  };

  for (const r of NEW_HOSTELS) {
    await exportIndiv(buildHostelBuilding(mats, r), `new_hostels/${r.id.toLowerCase()}.glb`);
  }
  for (const r of [...OLD_HOSTELS, ...OLD_HOSTEL_AMENITIES]) {
    await exportIndiv(buildHostelBuilding(mats, r), `old_hostels/${r.id.toLowerCase()}.glb`);
  }
  for (const r of OLD_GIRLS_HOSTELS) {
    await exportIndiv(buildHostelBuilding(mats, r), `old_girls_hostels/${r.id.toLowerCase()}.glb`);
  }
  for (const r of [...ADDITIONAL_HOSTELS, ...ADDITIONAL_AMENITIES]) {
    await exportIndiv(buildHostelBuilding(mats, r), `additional_hostels/${r.id.toLowerCase()}.glb`);
  }
  await exportIndiv(buildMessA(mats), `mess_a/${MESS_A.id.toLowerCase()}.glb`);
  await exportIndiv(buildMessB(mats), `mess_b/${MESS_B.id.toLowerCase()}.glb`);
  await exportIndiv(buildHCUPavilion(mats), 'hcu/iith-res-hcu-001.glb');
  await exportIndiv(buildHostelCircle(mats), 'food_facilities/hostel_circle.glb');
  await exportIndiv(buildWetCanteen(mats), 'food_facilities/wet_canteen_schematic.glb');
  await exportIndiv(buildNescafe(mats), 'food_facilities/nescafe_schematic.glb');

  // Independent environment layers
  const envLayers: [string, THREE.Group][] = [
    ['roads.glb', buildHostelRoadNetwork(mats)],
    ['pathways.glb', buildHostelPathways(mats)],
    ['landscaping.glb', buildHostelLandscaping(mats)],
    ['infrastructure.glb', buildHostelInfrastructure(mats)],
  ];
  for (const [name, grp] of envLayers) {
    const bytes = await exportGlb(grp, path.join(ENV_DIR, name));
    console.log(`  [OK] environment/${name} — ${(bytes / 1024).toFixed(1)} KB`);
    combined.add(grp);
  }

  // Combined master Sector 02 GLB
  const finalBytes = await exportGlb(combined, path.join(OUT, 'IITH_Sector_02_Final.glb'));
  console.log(`  [OK] IITH_Sector_02_Final.glb — ${(finalBytes / 1024).toFixed(1)} KB`);

  // Copy verified data JSON & GeoJSON artifacts
  const dataFiles = [
    'sector_02_buildings.json',
    'sector_02_locations.json',
    'sector_02_walk_graph.json',
    'sector_02_geography_validation.json',
    'sector_02_building_inventory.json',
    'sector_02_roads.geojson',
    'sector_02_boundary.geojson',
  ];
  for (const f of dataFiles) {
    fs.copyFileSync(path.join('src/sector02/data', f), path.join(DATA_DIR, f));
  }
  fs.copyFileSync(
    path.join('references/sector-02/image_manifest.json'),
    path.join(DATA_DIR, 'image_manifest.json')
  );

  // Clean re-export stub so tsc --noEmit passes without duplicating component code
  fs.writeFileSync(
    path.join(OUT, 'Sector02Scene.tsx'),
    `export { Sector02Scene } from '../../src/sector02/Sector02Scene';\n`
  );

  // Package README
  fs.writeFileSync(
    path.join(OUT, 'README.md'),
    `# IITH Campus360 — Sector 02: Residential & Hostel Zone\n\n` +
      `Geographically aligned 3D reconstruction of the Indian Institute of Technology Hyderabad (Kandi, Sangareddy) hostel zone.\n\n` +
      `- **Coordinate Datum**: Origin \`17.5922973° N, 78.1237173° E\` (\`+X\` East, \`+Y\` Up, \`-Z\` North).\n` +
      `- **Official PDF Map Note**: Official schematic PDF map has North pointing RIGHT; all vectors here are registered true North-Up (\`-Z\`).\n` +
      `- **Primary Geometry**: Live OpenStreetMap Overpass footprints (25 buildings, 78 roads/paths, 14 benches, 46 walk graph nodes/edges).\n` +
      `- **HCU Inventory Discrepancy**: Official homepage states *"23 hostel blocks (16 boys and 6 girls)"* (sum = 22, not 23). Detailed list contains 8 girls + 16 boys entries with \`KAPILA\` listed in both (23 unique names / 24 list entries).\n` +
      `- **OSM Data Quirks**:\n` +
      `  1. New Hostel ways \`1270804253–1270804260\` share copy-pasted tag \`addr:housename="Gargi"\`.\n` +
      `  2. \`Ramanuja Hostel\` appears twice (\`way/1270804258\` 10F leaf vs \`way/1021365358\` east box, marked \`PENDING_VERIFICATION\`).\n` +
      `  3. Old Hostel Blocks C, D, F, G lack scholar names in OSM (\`PARTIALLY_VERIFIED\`).\n` +
      `- **Architectural Separation**:\n` +
      `  - **New Hostels (8 × 10F GMP)**: White-plastered leaf shells + signature rust-red 45° precast vertical louvers.\n` +
      `  - **Old Hostels (8 × 6F)**: Fair-faced board-formed concrete with continuous horizontal sun-breakers.\n` +
      `  - **Old Girls Hostels (Maitreyi & Gargi, 2 × 6F)**: Curved warm plaster shells.\n` +
      `  - **Wet Canteen & NESCAFÉ**: Schematic kiosks clearly marked \`PENDING_VERIFICATION\`.\n` +
      `- **Missing Input Archives**: \`IITH_Campus360_Buildings.glb\` and \`IITH_Campus360_First_Asset_Collection.zip\` are not present in this workspace.\n` +
      `- **Sector 01 Status**: On hold and untouched.\n`
  );

  mats.dispose();
  console.log('=== Sector 02 export package complete ===');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
