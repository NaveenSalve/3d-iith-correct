import * as THREE from 'three';
import { buildRibbonGeometry } from './geometryUtils';
import { SECTOR_02_ROADS } from './sector02Data';
import type { Sector02MaterialSet } from './sector02Materials';

const PATH_TYPES = new Set([
  'footway',
  'path',
  'cycleway',
  'pedestrian',
  'steps',
  'track',
]);

export function buildHostelPathways(mats: Sector02MaterialSet): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'Environment_Pathways';

  for (const seg of SECTOR_02_ROADS) {
    if (!PATH_TYPES.has(seg.highway) || seg.points.length < 2) continue;
    const isBridge =
      seg.bridge === true ||
      seg.name.toLowerCase().includes('bridge');
    const isCycle = seg.highway === 'cycleway';
    const width = isCycle ? 3.2 : isBridge ? 3.8 : 2.3;
    const y = isBridge ? 0.55 : 0.11;

    const geom = buildRibbonGeometry(seg.points, width, y, 4.5);
    if (!geom) continue;
    const mat = isBridge ? mats.bridgeDeck : mats.footpath;
    const mesh = new THREE.Mesh(geom, mat);
    mesh.receiveShadow = true;
    grp.add(mesh);

    // Subtle steel railing along pedestrian bridges (e.g. New Mess - Acads Pedestrian Bridge)
    if (isBridge) {
      const dummy = new THREE.Object3D();
      const postGeom = new THREE.BoxGeometry(0.12, 1.05, 0.12);
      const matrices: THREE.Matrix4[] = [];
      for (let i = 0; i < seg.points.length - 1; i++) {
        const a = seg.points[i];
        const b = seg.points[i + 1];
        const dx = b.x - a.x;
        const dz = b.z - a.z;
        const len = Math.hypot(dx, dz);
        if (len < 1) continue;
        const nx = -dz / len;
        const nz = dx / len;
        const n = Math.max(2, Math.floor(len / 3.2));
        for (let k = 0; k <= n; k++) {
          const t = k / n;
          for (const side of [-1, 1]) {
            dummy.position.set(
              a.x + dx * t + nx * side * (width / 2 - 0.15),
              y + 0.52,
              a.z + dz * t + nz * side * (width / 2 - 0.15)
            );
            dummy.updateMatrix();
            matrices.push(dummy.matrix.clone());
          }
        }
      }
      if (matrices.length > 0) {
        const posts = new THREE.InstancedMesh(postGeom, mats.brushedSteel, matrices.length);
        matrices.forEach((m, i) => posts.setMatrixAt(i, m));
        posts.instanceMatrix.needsUpdate = true;
        grp.add(posts);
      }
    }
  }

  return grp;
}

export function HostelPathways() {
  return null;
}
