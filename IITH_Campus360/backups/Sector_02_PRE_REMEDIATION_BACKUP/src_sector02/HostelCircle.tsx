import * as THREE from 'three';
import { tagSelectable } from './geometryUtils';
import { SECTOR_02_CIRCLE } from './sector02Data';
import type { Sector02MaterialSet } from './sector02Materials';

export function buildHostelCircle(mats: Sector02MaterialSet): THREE.Group {
  const g = new THREE.Group();
  g.name = `${SECTOR_02_CIRCLE.id}_Hostel_Circle`;
  g.position.set(SECTOR_02_CIRCLE.position.x, 0, SECTOR_02_CIRCLE.position.z);

  const outerR = SECTOR_02_CIRCLE.radiusM;
  const innerR = outerR - 7.5;

  // Circular asphalt carriageway ring
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(innerR, outerR, 48),
    mats.asphalt
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.08;
  ring.receiveShadow = true;
  g.add(ring);

  // Outer paved pedestrian apron & curb
  const curbOuter = new THREE.Mesh(
    new THREE.TorusGeometry(outerR, 0.25, 8, 48),
    mats.curb
  );
  curbOuter.rotation.x = Math.PI / 2;
  curbOuter.position.y = 0.14;
  g.add(curbOuter);

  // Dashed lane ring stripe
  const midR = (innerR + outerR) / 2;
  const dashCount = 24;
  const dashGeom = new THREE.BoxGeometry(0.22, 0.03, 2.2);
  const dashes = new THREE.InstancedMesh(dashGeom, mats.roadStripe, dashCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < dashCount; i++) {
    const a = (i / dashCount) * Math.PI * 2;
    dummy.position.set(Math.cos(a) * midR, 0.095, Math.sin(a) * midR);
    dummy.rotation.set(0, -a, 0);
    dummy.updateMatrix();
    dashes.setMatrixAt(i, dummy.matrix);
  }
  dashes.instanceMatrix.needsUpdate = true;
  g.add(dashes);

  // Raised planted central island
  const islandCurb = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR + 0.15, innerR + 0.35, 0.38, 40),
    mats.curb
  );
  islandCurb.position.y = 0.19;
  islandCurb.receiveShadow = true;
  islandCurb.castShadow = true;
  g.add(islandCurb);

  const islandGrass = new THREE.Mesh(
    new THREE.CylinderGeometry(innerR - 0.35, innerR - 0.35, 0.44, 40),
    mats.lawn
  );
  islandGrass.position.y = 0.22;
  islandGrass.receiveShadow = true;
  g.add(islandGrass);

  // Low circular stone planter sculpture & specimen tree in center
  const planter = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6, 2.9, 0.65, 20),
    mats.courtyardStone
  );
  planter.position.y = 0.62;
  planter.castShadow = true;
  g.add(planter);

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 4.6, 8), mats.trunk);
  trunk.position.y = 2.9;
  trunk.castShadow = true;
  g.add(trunk);

  const canopy = new THREE.Mesh(new THREE.IcosahedronGeometry(3.8, 1), mats.foliageB);
  canopy.position.y = 6.2;
  canopy.scale.set(1.15, 0.78, 1.15);
  canopy.castShadow = true;
  g.add(canopy);

  // Crosswalk stripes on four cardinal approaches
  for (const ang of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    for (let s = -2; s <= 2; s++) {
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.03, 2.6), mats.roadStripe);
      const r = outerR + 1.8;
      stripe.position.set(
        Math.cos(ang) * r - Math.sin(ang) * s * 1.1,
        0.095,
        Math.sin(ang) * r + Math.cos(ang) * s * 1.1
      );
      stripe.rotation.y = -ang + Math.PI / 2;
      g.add(stripe);
    }
  }

  // Exact OSM Bus Stop Shelter (node/11728400508: shelter=yes, lit=yes, bench=yes, bin=yes)
  const shelter = new THREE.Group();
  shelter.position.set(-outerR - 3.6, 0, -4.5);
  shelter.rotation.y = Math.PI / 2;

  const sPad = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.22, 2.8), mats.courtyardStone);
  sPad.position.y = 0.11;
  sPad.receiveShadow = true;
  shelter.add(sPad);

  const sRoof = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.22, 2.6), mats.shelterRoof);
  sRoof.position.y = 2.9;
  sRoof.rotation.x = 0.08;
  sRoof.castShadow = true;
  shelter.add(sRoof);

  const sBack = new THREE.Mesh(new THREE.BoxGeometry(6.0, 2.2, 0.1), mats.glassBalcony);
  sBack.position.set(0, 1.35, -1.05);
  shelter.add(sBack);

  for (const px of [-2.9, 0, 2.9]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 2.75, 8), mats.darkMetal);
    post.position.set(px, 1.45, -1.0);
    shelter.add(post);
  }
  const sBench = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.14, 0.55), mats.woodBench);
  sBench.position.set(0, 0.62, -0.45);
  shelter.add(sBench);

  const sBin = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.2, 0.72, 10), mats.darkMetal);
  sBin.position.set(3.25, 0.45, -0.2);
  shelter.add(sBin);

  g.add(shelter);

  tagSelectable(g, SECTOR_02_CIRCLE.id, 'circle');
  return g;
}

export function HostelCircle() {
  return null;
}
