import * as THREE from 'three';
import { buildRibbonGeometry } from './geometryUtils';
import { SECTOR_02_ROADS } from './sector02Data';
import type { Sector02MaterialSet } from './sector02Materials';

const VEHICLE_TYPES = new Set([
  'primary',
  'secondary',
  'tertiary',
  'unclassified',
  'residential',
  'service',
  'living_street',
]);

export function buildHostelRoadNetwork(mats: Sector02MaterialSet): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'Environment_Roads';

  for (const seg of SECTOR_02_ROADS) {
    if (!VEHICLE_TYPES.has(seg.highway) || seg.points.length < 2) continue;
    const width =
      seg.highway === 'primary' || seg.highway === 'secondary'
        ? 9.5
        : seg.highway === 'tertiary'
        ? 7.8
        : seg.highway === 'residential' || seg.highway === 'unclassified'
        ? 6.4
        : 5.0;
    const geom = buildRibbonGeometry(seg.points, width, 0.06, 7);
    if (!geom) continue;
    const mesh = new THREE.Mesh(geom, mats.asphalt);
    mesh.receiveShadow = true;
    grp.add(mesh);

    // Subtle curb shoulder
    const curbGeom = buildRibbonGeometry(seg.points, width + 0.9, 0.03, 7);
    if (curbGeom) {
      const curbMesh = new THREE.Mesh(curbGeom, mats.curb);
      curbMesh.receiveShadow = true;
      grp.add(curbMesh);
    }

    // Center dashed lane markings on main collector roads
    if (width >= 6.4) {
      const dashGeom = new THREE.BoxGeometry(0.18, 0.025, 2.2);
      const pts = seg.points;
      const dashMatrices: THREE.Matrix4[] = [];
      const dummy = new THREE.Object3D();
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = pts[i].x;
        const az = pts[i].z;
        const bx = pts[i + 1].x;
        const bz = pts[i + 1].z;
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 6) continue;
        const steps = Math.floor(len / 5.6);
        const angle = Math.atan2(bx - ax, bz - az);
        for (let s = 0; s < steps; s++) {
          const t = (s + 0.5) / steps;
          dummy.position.set(ax + (bx - ax) * t, 0.085, az + (bz - az) * t);
          dummy.rotation.set(0, angle, 0);
          dummy.updateMatrix();
          dashMatrices.push(dummy.matrix.clone());
        }
      }
      if (dashMatrices.length > 0) {
        const inst = new THREE.InstancedMesh(dashGeom, mats.roadStripe, dashMatrices.length);
        dashMatrices.forEach((m, idx) => inst.setMatrixAt(idx, m));
        inst.instanceMatrix.needsUpdate = true;
        grp.add(inst);
      }
    }
  }

  return grp;
}

export function HostelRoadNetwork() {
  return null;
}
