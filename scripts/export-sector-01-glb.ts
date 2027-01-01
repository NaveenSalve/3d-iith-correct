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

// Minimal FileReader polyfill so Three.js GLTFExporter can emit binary GLB in Node.js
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
        const b64 = Buffer.from(ab).toString('base64');
        this.result = `data:${blob.type || 'application/octet-stream'};base64,${b64}`;
        if (this.onloadend) this.onloadend();
      })
      .catch((err) => {
        if (this.onerror) this.onerror(err);
      });
  }
}

(globalThis as Record<string, unknown>).FileReader = NodeFileReader;

const PKG_MODELS = path.resolve('IITH_Campus360/Sector_01_Academic_Core/models');
fs.mkdirSync(PKG_MODELS, { recursive: true });

function exportGlb(object: THREE.Object3D, outPath: string): Promise<number> {
  return new Promise((resolve, reject) => {
    const exporter = new GLTFExporter();
    exporter.parse(
      object,
      (res) => {
        if (!(res instanceof ArrayBuffer)) {
          reject(new Error(`Expected binary ArrayBuffer for ${outPath}`));
          return;
        }
        const buf = Buffer.from(res);
        // Sanity check GLB magic bytes "glTF" (0x46546C67)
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
  combined.name = 'IITH_Sector_01_Academic_Core';

  console.log('=== Exporting Sector 01 GLB Models ===');
  for (const record of SECTOR_01_BUILDINGS) {
    const fn = builders[record.id];
    const grp = fn(mats, record);
    // Export individual GLB centered at building's own origin (0,0,0) for clean standalone reuse
    const clone = grp.clone(true);
    clone.position.set(0, 0, 0);
    const outFile = path.join(PKG_MODELS, record.glbFile);
    const bytes = await exportGlb(clone, outFile);
    console.log(`  [OK] ${record.glbFile} — ${(bytes / 1024).toFixed(1)} KB (${record.status})`);
    combined.add(grp);
  }

  const combinedPkgPath = path.join(PKG_MODELS, 'IITH_Sector_01_Academic_Core.glb');
  const combinedBytes = await exportGlb(combined, combinedPkgPath);
  // Mirror combined GLB at project root without overwriting any full-campus model
  const rootCombinedPath = path.resolve('IITH_Sector_01_Academic_Core.glb');
  fs.copyFileSync(combinedPkgPath, rootCombinedPath);

  console.log(`  [OK] IITH_Sector_01_Academic_Core.glb — ${(combinedBytes / 1024).toFixed(1)} KB`);
  console.log(`  [OK] Copied to ${rootCombinedPath}`);

  mats.dispose();
}

main().catch((err) => {
  console.error('GLB export failed:', err);
  process.exit(1);
});
