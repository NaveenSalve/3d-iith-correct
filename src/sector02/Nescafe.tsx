import * as THREE from 'three';
import { extrudeWorldPolygon, getPolygonEdges, tagSelectable } from './geometryUtils';
import { NESCAFE_BUILDING } from './sector02Data';
import type { Sector02MaterialSet } from './sector02Materials';

/**
 * Reconstructed from exact surveyed OSM building way/743234721 (amenity=cafe, 24 hours, 16.4×19.6 m).
 * Replaces prior schematic kiosk that sat 179.1 m west near Hostel Circle.
 */
export function buildNescafe(mats: Sector02MaterialSet): THREE.Group {
  const g = new THREE.Group();
  g.name = `${NESCAFE_BUILDING.id}_Nescafe_Coffee_Shop`;
  const ox = NESCAFE_BUILDING.position.x;
  const oz = NESCAFE_BUILDING.position.z;
  g.position.set(ox, 0, oz);

  // Exterior dining plinth pad
  const pad = new THREE.Mesh(
    extrudeWorldPolygon(NESCAFE_BUILDING.polygon, 0.3, 0, ox, oz, -0.75, 6),
    mats.courtyardStone
  );
  pad.receiveShadow = true;
  pad.castShadow = true;
  g.add(pad);

  // Main café structure body matching exact OSM footprint
  const body = new THREE.Mesh(
    extrudeWorldPolygon(NESCAFE_BUILDING.polygon, NESCAFE_BUILDING.heightM - 0.3, 0.3, ox, oz, 0, 8),
    mats.kioskBody
  );
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Full-height café storefront glazing ribbon
  const glazing = new THREE.Mesh(
    extrudeWorldPolygon(NESCAFE_BUILDING.polygon, 2.5, 0.8, ox, oz, -0.06, 6),
    mats.windowInteriorGlow
  );
  g.add(glazing);

  // Overhanging red café fascia canopy
  const canopy = new THREE.Mesh(
    extrudeWorldPolygon(NESCAFE_BUILDING.polygon, 0.55, NESCAFE_BUILDING.heightM, ox, oz, -1.1, 8),
    mats.kioskAccentRed
  );
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  g.add(canopy);

  // Storefront mullions along perimeter
  const edges = getPolygonEdges(NESCAFE_BUILDING.polygon, ox, oz);
  const mullions: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  for (const e of edges) {
    const count = Math.max(2, Math.floor(e.len / 3.8));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      dummy.position.set(
        e.ax + (e.bx - e.ax) * t + e.nx * 0.14,
        2.05,
        e.az + (e.bz - e.az) * t + e.nz * 0.14
      );
      dummy.rotation.set(0, e.angleY, 0);
      dummy.updateMatrix();
      mullions.push(dummy.matrix.clone());
    }
  }
  if (mullions.length > 0) {
    const mGeom = new THREE.BoxGeometry(0.16, 2.6, 0.18);
    const mInst = new THREE.InstancedMesh(mGeom, mats.darkMetal, mullions.length);
    mullions.forEach((m, i) => mInst.setMatrixAt(i, m));
    mInst.instanceMatrix.needsUpdate = true;
    g.add(mInst);
  }

  tagSelectable(g, NESCAFE_BUILDING.id, 'building');
  return g;
}

export function Nescafe() {
  return null;
}
