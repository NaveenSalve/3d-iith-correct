import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { createSector01Materials } from '../src/sector01/sector01Materials';
import { SECTOR_01_BUILDINGS } from '../src/sector01/sector01Data';
import { buildAdminBlock } from '../src/sector01/AdminBlock';
import { buildKnowledgeResourceCentre } from '../src/sector01/KnowledgeResourceCentre';
import { buildLectureHallComplex } from '../src/sector01/LectureHallComplex';
import { buildDepartmentOfDesign } from '../src/sector01/DepartmentOfDesign';
import { buildResearchCentre } from '../src/sector01/ResearchCentre';
import { buildEnvironmentRoads } from '../src/sector01/environment/roadsBuilder';
import { buildEnvironmentPathways } from '../src/sector01/environment/pathwaysBuilder';
import { buildEnvironmentLandscaping } from '../src/sector01/environment/landscapingBuilder';
import { buildEnvironmentInfrastructure } from '../src/sector01/environment/infrastructureBuilder';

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

const OUT = path.resolve('Sector_01_Final_Verification/updated_model');
const INDIV = path.join(OUT, 'individual_buildings');
fs.mkdirSync(INDIV, { recursive: true });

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
          reject(new Error(`Invalid GLB header in ${outPath}`));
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
  const mats = createSector01Materials();
  const builders: Record<string, (m: typeof mats, r: (typeof SECTOR_01_BUILDINGS)[0]) => THREE.Group> = {
    'IITH-AC-001': buildAdminBlock,
    'IITH-AC-002': buildKnowledgeResourceCentre,
    'IITH-AC-003': buildLectureHallComplex,
    'IITH-AC-004': buildDepartmentOfDesign,
    'IITH-AC-005': buildResearchCentre,
  };

  const combined = new THREE.Group();
  combined.name = 'IITH_Sector_01_Final';

  console.log('=== Exporting Sector 01 Final Verified GLBs ===');
  for (const record of SECTOR_01_BUILDINGS) {
    const grp = builders[record.id](mats, record);
    const clone = grp.clone(true);
    clone.position.set(0, 0, 0);
    const bytes = await exportGlb(clone, path.join(INDIV, record.glbFile));
    console.log(`  [OK] individual_buildings/${record.glbFile} — ${(bytes / 1024).toFixed(1)} KB`);
    combined.add(grp);
  }

  combined.add(
    buildEnvironmentRoads(mats),
    buildEnvironmentPathways(mats),
    buildEnvironmentLandscaping(mats),
    buildEnvironmentInfrastructure(mats)
  );

  const finalBytes = await exportGlb(combined, path.join(OUT, 'IITH_Sector_01_Final.glb'));
  console.log(`  [OK] IITH_Sector_01_Final.glb — ${(finalBytes / 1024).toFixed(1)} KB`);
  mats.dispose();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
