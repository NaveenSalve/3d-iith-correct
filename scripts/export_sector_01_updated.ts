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
  public onerror: ((err: unknown) => void) | null = null;
  readAsArrayBuffer(blob: Blob) {
    blob
      .arrayBuffer()
      .then((ab) => {
        this.result = ab;
        if (this.onloadend) this.onloadend();
      })
      .catch((err) => {
        if (this.onerror) this.onerror(err);
      });
  }
  readAsDataURL(blob: Blob) {
    blob
      .arrayBuffer()
      .then((ab) => {
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(ab).toString('base64')}`;
        if (this.onloadend) this.onloadend();
      })
      .catch((err) => {
        if (this.onerror) this.onerror(err);
      });
  }
}

(globalThis as Record<string, unknown>).FileReader = NodeFileReader;

const PKG = path.resolve('Sector_01_Academic_Core_Updated');
const MODELS_DIR = path.join(PKG, 'models');
const ENV_DIR = path.join(PKG, 'environment');
fs.mkdirSync(MODELS_DIR, { recursive: true });
fs.mkdirSync(ENV_DIR, { recursive: true });

function countObjectStats(obj: THREE.Object3D) {
  let meshes = 0;
  let tris = 0;
  obj.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.isMesh && m.geometry) {
      meshes += 1;
      const g = m.geometry;
      const idx = g.getIndex();
      const pos = g.getAttribute('position');
      if (idx) tris += Math.floor(idx.count / 3);
      else if (pos) tris += Math.floor(pos.count / 3);
    }
  });
  return { meshes, tris };
}

function exportGlb(object: THREE.Object3D, outPath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      object,
      (res) => {
        if (!(res instanceof ArrayBuffer)) {
          reject(new Error(`Expected binary GLB for ${outPath}`));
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
  combined.name = 'IITH_Sector_01_Academic_Core_Updated';

  const summary: { models: Record<string, unknown>; environment: Record<string, unknown> } = {
    models: {},
    environment: {},
  };

  console.log('=== Exporting Updated Sector 01 Building GLBs ===');
  for (const record of SECTOR_01_BUILDINGS) {
    const grp = builders[record.id](mats, record);
    const clone = grp.clone(true);
    clone.position.set(0, 0, 0);
    const outFile = path.join(MODELS_DIR, record.glbFile);
    const bytes = await exportGlb(clone, outFile);
    const st = countObjectStats(clone);
    summary.models[record.id] = { file: record.glbFile, kb: Number((bytes / 1024).toFixed(1)), ...st, status: record.status };
    console.log(`  [OK] models/${record.glbFile} — ${(bytes / 1024).toFixed(1)} KB (${st.meshes} meshes, ${st.tris} tris)`);
    combined.add(grp);
  }

  console.log('=== Exporting Separate Environment GLBs ===');
  const envBuilders: Array<[string, () => THREE.Group]> = [
    ['roads.glb', () => buildEnvironmentRoads(mats)],
    ['pathways.glb', () => buildEnvironmentPathways(mats)],
    ['landscaping.glb', () => buildEnvironmentLandscaping(mats)],
    ['infrastructure.glb', () => buildEnvironmentInfrastructure(mats)],
  ];

  for (const [filename, fn] of envBuilders) {
    const grp = fn();
    const outFile = path.join(ENV_DIR, filename);
    const bytes = await exportGlb(grp, outFile);
    const st = countObjectStats(grp);
    summary.environment[filename] = { kb: Number((bytes / 1024).toFixed(1)), ...st };
    console.log(`  [OK] environment/${filename} — ${(bytes / 1024).toFixed(1)} KB (${st.meshes} meshes, ${st.tris} tris)`);
    combined.add(grp);
  }

  const combinedPath = path.join(PKG, 'IITH_Sector_01_Academic_Core_Updated.glb');
  const combinedBytes = await exportGlb(combined, combinedPath);
  const totalStats = countObjectStats(combined);
  console.log(`  [OK] IITH_Sector_01_Academic_Core_Updated.glb — ${(combinedBytes / 1024).toFixed(1)} KB (${totalStats.meshes} meshes, ${totalStats.tris} tris)`);

  fs.writeFileSync(
    path.join(PKG, 'data/sector_01_after_upgrade_stats.json'),
    JSON.stringify({ ...summary, combinedKB: Number((combinedBytes / 1024).toFixed(1)), combinedStats: totalStats }, null, 2)
  );

  mats.dispose();
}

main().catch((err) => {
  console.error('Updated GLB export failed:', err);
  process.exit(1);
});
