import * as THREE from 'three';
import {
  distanceToSegmentXZ,
  pointInPolygonXZ,
  seededRand,
} from './geometryUtils';
import {
  SECTOR_02_BOUNDS,
  SECTOR_02_BUILDINGS,
  SECTOR_02_CIRCLE,
  SECTOR_02_ROADS,
} from './sector02Data';
import type { Sector02MaterialSet } from './sector02Materials';

export function buildHostelLandscaping(mats: Sector02MaterialSet): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'Environment_Landscaping';

  // Wide Deccan plateau ground plane covering Sector 02 + horizon apron
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1600, 1600),
    mats.groundDeccan
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(SECTOR_02_BOUNDS.centerX, 0, SECTOR_02_BOUNDS.centerZ);
  ground.receiveShadow = true;
  grp.add(ground);

  // Curated shaded courtyard lawns anchored inside each real cluster (never clipping buildings)
  const lawnSpecs: { x: number; z: number; w: number; d: number; r?: number }[] = [
    // New Hostels central leaf courtyard
    { x: -82, z: -738, w: 120, d: 105, r: 0.25 },
    // Old Hostels central quad lawn
    { x: 274, z: -572, w: 145, d: 28 },
    // Old Girls Hostels shaded garden
    { x: 217, z: -414, w: 58, d: 18 },
    // Mess A green forecourt
    { x: 206, z: -632, w: 60, d: 20 },
    // Mess B green forecourt
    { x: -104, z: -650, w: 58, d: 20 },
  ];
  for (const l of lawnSpecs) {
    const pad = new THREE.Mesh(new THREE.BoxGeometry(l.w, 0.04, l.d), mats.lawn);
    pad.position.set(l.x, 0.02, l.z);
    if (l.r) pad.rotation.y = l.r;
    pad.receiveShadow = true;
    grp.add(pad);
  }

  // Deterministic canopy tree scatter cleared strictly from buildings, roads, and Hostel Circle
  const rand = seededRand(202702);
  const treeCoords: { x: number; z: number; scale: number; variant: number }[] = [];
  const maxAttempts = 680;
  const minX = SECTOR_02_BOUNDS.minX + 8;
  const maxX = SECTOR_02_BOUNDS.maxX - 8;
  const minZ = SECTOR_02_BOUNDS.minZ + 8;
  const maxZ = SECTOR_02_BOUNDS.maxZ - 8;

  for (let i = 0; i < maxAttempts && treeCoords.length < 185; i++) {
    const x = minX + rand() * (maxX - minX);
    const z = minZ + rand() * (maxZ - minZ);

    // Keep clear of Hostel Circle
    if (Math.hypot(x - SECTOR_02_CIRCLE.position.x, z - SECTOR_02_CIRCLE.position.z) < 25) {
      continue;
    }

    // Keep clear of every building polygon + bbox buffer
    let blocked = false;
    for (const b of SECTOR_02_BUILDINGS) {
      if (
        x >= b.bbox.minX - 6 &&
        x <= b.bbox.maxX + 6 &&
        z >= b.bbox.minZ - 6 &&
        z <= b.bbox.maxZ + 6
      ) {
        if (pointInPolygonXZ(x, z, b.polygon)) {
          blocked = true;
          break;
        }
        // Extra clearance from perimeter walls
        const distCenter = Math.hypot(x - b.position.x, z - b.position.z);
        if (distCenter < Math.max(b.bbox.widthM, b.bbox.depthM) * 0.48) {
          blocked = true;
          break;
        }
      }
    }
    if (blocked) continue;

    // Keep clear of roads and pathways
    for (const r of SECTOR_02_ROADS) {
      const clearDist = r.highway === 'footway' || r.highway === 'path' ? 3.2 : 6.0;
      for (let k = 0; k < r.points.length - 1; k++) {
        if (
          distanceToSegmentXZ(
            x,
            z,
            r.points[k].x,
            r.points[k].z,
            r.points[k + 1].x,
            r.points[k + 1].z
          ) < clearDist
        ) {
          blocked = true;
          break;
        }
      }
      if (blocked) break;
    }
    if (blocked) continue;

    // Keep spacing between trees
    for (const t of treeCoords) {
      if (Math.hypot(x - t.x, z - t.z) < 11) {
        blocked = true;
        break;
      }
    }
    if (blocked) continue;

    treeCoords.push({
      x,
      z,
      scale: 0.78 + rand() * 0.62,
      variant: i % 3,
    });
  }

  if (treeCoords.length > 0) {
    const trunkGeom = new THREE.CylinderGeometry(0.2, 0.34, 3.8, 7);
    const trunkInst = new THREE.InstancedMesh(trunkGeom, mats.trunk, treeCoords.length);
    trunkInst.castShadow = true;

    const dummy = new THREE.Object3D();
    treeCoords.forEach((t, i) => {
      dummy.position.set(t.x, 1.9 * t.scale, t.z);
      dummy.scale.set(t.scale, t.scale, t.scale);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.updateMatrix();
      trunkInst.setMatrixAt(i, dummy.matrix);
    });
    trunkInst.instanceMatrix.needsUpdate = true;
    grp.add(trunkInst);

    const canopyMats = [mats.foliageA, mats.foliageB, mats.foliageC];
    for (let v = 0; v < 3; v++) {
      const subset = treeCoords.filter((t) => t.variant === v);
      if (subset.length === 0) continue;
      const cGeom = new THREE.IcosahedronGeometry(2.85, 1);
      const cInst = new THREE.InstancedMesh(cGeom, canopyMats[v], subset.length);
      cInst.castShadow = true;
      cInst.receiveShadow = true;
      subset.forEach((t, idx) => {
        dummy.position.set(t.x, 4.9 * t.scale, t.z);
        dummy.scale.set(t.scale * 1.15, t.scale * 0.78, t.scale * 1.08);
        dummy.rotation.set(0, (idx * 1.7) % (Math.PI * 2), 0);
        dummy.updateMatrix();
        cInst.setMatrixAt(idx, dummy.matrix);
      });
      cInst.instanceMatrix.needsUpdate = true;
      grp.add(cInst);
    }
  }

  return grp;
}

export function HostelLandscaping() {
  return null;
}
