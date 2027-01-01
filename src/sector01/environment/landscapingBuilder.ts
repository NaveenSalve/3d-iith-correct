import * as THREE from 'three';
import { SECTOR_01_BUILDINGS, SECTOR_01_CONTEXT } from '../sector01Data';
import { Sector01MaterialSet } from '../sector01Materials';
import { pointInPolygonXZ } from '../geometryUtils';

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function distSqToSeg(px: number, pz: number, ax: number, az: number, bx: number, bz: number): number {
  const dx = bx - ax;
  const dz = bz - az;
  const l2 = dx * dx + dz * dz;
  if (l2 < 1e-6) return (px - ax) ** 2 + (pz - az) ** 2;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / l2));
  return (px - (ax + t * dx)) ** 2 + (pz - (az + t * dz)) ** 2;
}

function isClear(x: number, z: number, minPad = 8.5): boolean {
  for (const b of SECTOR_01_BUILDINGS) {
    if (
      x >= b.bbox.minX - minPad &&
      x <= b.bbox.maxX + minPad &&
      z >= b.bbox.minZ - minPad &&
      z <= b.bbox.maxZ + minPad
    ) {
      return false;
    }
    if (pointInPolygonXZ(x, z, b.polygon)) return false;
  }
  for (const cb of SECTOR_01_CONTEXT.contextBuildings) {
    if (pointInPolygonXZ(x, z, cb.polygon)) return false;
  }
  for (const r of SECTOR_01_CONTEXT.roads) {
    const pad2 = (r.highway === 'footway' || r.highway === 'pedestrian' ? 3.5 : 6.0) ** 2;
    for (let i = 0; i < r.points.length - 1; i++) {
      if (distSqToSeg(x, z, r.points[i].x, r.points[i].z, r.points[i + 1].x, r.points[i + 1].z) < pad2) {
        return false;
      }
    }
  }
  return true;
}

export function buildEnvironmentLandscaping(mats: Sector01MaterialSet): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Sector01_Environment_Landscaping';

  const b = SECTOR_01_CONTEXT.bounds;

  // Vast Deccan plateau ground sheet
  const groundGeom = new THREE.PlaneGeometry(1400, 1400);
  groundGeom.rotateX(-Math.PI / 2);
  const ground = new THREE.Mesh(groundGeom, mats.groundDeccan);
  ground.position.set(b.centerX, -0.02, b.centerZ);
  ground.receiveShadow = true;
  ground.name = 'Ground_DeccanPlane';
  group.add(ground);

  // Manicured courtyard lawn pockets with stone border curbs & low shrub beds
  const lawns: Array<{ x: number; z: number; w: number; d: number; hedge?: boolean }> = [
    { x: 32, z: 22, w: 26, d: 34, hedge: true },
    { x: 34, z: 86, w: 24, d: 28, hedge: true },
    { x: -135, z: 42, w: 58, d: 44, hedge: false },
    { x: -18, z: -102, w: 50, d: 32, hedge: true },
    { x: 10, z: -245, w: 34, d: 52, hedge: false },
    { x: 126, z: 2, w: 14, d: 44, hedge: true },
  ];
  lawns.forEach((lw, idx) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(lw.w + 0.7, 0.16, lw.d + 0.7), mats.curb);
    curb.position.set(lw.x, 0.05, lw.z);
    curb.receiveShadow = true;
    group.add(curb);

    const grass = new THREE.Mesh(new THREE.BoxGeometry(lw.w, 0.12, lw.d), mats.lawn);
    grass.name = `LawnBed_${idx + 1}`;
    grass.position.set(lw.x, 0.08, lw.z);
    grass.receiveShadow = true;
    group.add(grass);

    if (lw.hedge) {
      const hedge = new THREE.Mesh(new THREE.BoxGeometry(lw.w * 0.85, 0.72, 1.3), mats.foliageA);
      hedge.position.set(lw.x, 0.48, lw.z - lw.d / 2 + 1.4);
      hedge.castShadow = true;
      group.add(hedge);
    }
  });

  // Instanced canopy trees (multi-layer natural silhouette) strictly cleared of buildings/roads
  const rand = seeded(8841);
  const coords: Array<{ x: number; z: number; s: number; variant: number }> = [];
  for (let i = 0; i < 420; i++) {
    const x = b.minX - 65 + rand() * (b.widthM + 130);
    const z = b.minZ - 65 + rand() * (b.depthM + 130);
    if (!isClear(x, z, 9.0)) continue;
    // Keep KRC-Admin reflecting pool vista clear
    if (x > 64 && x < 108 && z > 32 && z < 48) continue;
    coords.push({ x, z, s: 0.74 + rand() * 0.65, variant: rand() > 0.44 ? 0 : 1 });
    if (coords.length >= 175) break;
  }

  const trunkGeom = new THREE.CylinderGeometry(0.18, 0.34, 3.8, 7);
  const canopyGeom = new THREE.IcosahedronGeometry(2.55, 1);

  const trunks = new THREE.InstancedMesh(trunkGeom, mats.trunk, coords.length);
  const countA = coords.filter((c) => c.variant === 0).length;
  const countB = coords.length - countA;
  const crownsA = new THREE.InstancedMesh(canopyGeom, mats.foliageA, Math.max(1, countA));
  const crownsB = new THREE.InstancedMesh(canopyGeom, mats.foliageB, Math.max(1, countB));
  trunks.castShadow = true;
  crownsA.castShadow = true;
  crownsB.castShadow = true;
  crownsA.receiveShadow = true;
  crownsB.receiveShadow = true;

  const dummy = new THREE.Object3D();
  let ia = 0;
  let ib = 0;
  coords.forEach((tc) => {
    dummy.position.set(tc.x, 1.9 * tc.s, tc.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(tc.s, tc.s, tc.s);
    dummy.updateMatrix();
    trunks.setMatrixAt(ia + ib, dummy.matrix);

    dummy.position.set(tc.x, 4.45 * tc.s, tc.z);
    dummy.scale.set(tc.s * (0.95 + rand() * 0.3), tc.s * (0.72 + rand() * 0.25), tc.s * (0.95 + rand() * 0.3));
    dummy.updateMatrix();
    if (tc.variant === 0) crownsA.setMatrixAt(ia++, dummy.matrix);
    else crownsB.setMatrixAt(ib++, dummy.matrix);
  });
  trunks.instanceMatrix.needsUpdate = true;
  crownsA.instanceMatrix.needsUpdate = true;
  crownsB.instanceMatrix.needsUpdate = true;
  group.add(trunks, crownsA, crownsB);

  // Real OSM #NoStoneUnturned Deccan granite boulders
  for (const poi of SECTOR_01_CONTEXT.pois) {
    if (poi.kind === 'stone') {
      const rock = new THREE.Mesh(
        new THREE.DodecahedronGeometry(1.15 + rand() * 0.65, 1),
        mats.graniteRock
      );
      rock.name = `OSM_GraniteRock_${poi.osmId}`;
      rock.position.set(poi.x, 0.52, poi.z);
      rock.scale.set(1.25, 0.68, 1.0);
      rock.castShadow = true;
      rock.receiveShadow = true;
      group.add(rock);
    }
  }

  return group;
}
