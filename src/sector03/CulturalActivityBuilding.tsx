import * as THREE from 'three';
import { buildFoldedPlateRoofGeometry } from './IndoorGymnasium';
import type { Sector03Materials } from './sector03Materials';

export function buildCulturalActivityBuilding(
  mats: Sector03Materials
): THREE.Group {
  const id = 'IITH-S03-SNCC-CULTURAL';
  const g = new THREE.Group();
  g.name = 'SNCC_Cultural_Activity_Building';
  g.userData = { entityId: id, selectable: true };
  g.position.set(-12, 0, -1016);

  const w = 82;
  const d = 28;
  const h = 8.4;

  // Raised arcade plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(w + 4.5, 0.85, d + 6.0),
    mats.plazaStone
  );
  plinth.position.y = 0.425;
  plinth.receiveShadow = true;
  plinth.userData = { entityId: id, selectable: true };
  g.add(plinth);

  // Terracotta & concrete recessed club room volume
  const core = new THREE.Mesh(
    new THREE.BoxGeometry(w - 4, h, d - 6),
    mats.snccTerracotta
  );
  core.position.y = 0.85 + h / 2;
  core.castShadow = true;
  core.receiveShadow = true;
  core.userData = { entityId: id, selectable: true };
  g.add(core);

  // Full-width south curtain wall glazing overlooking arrival plaza
  const frontGlass = new THREE.Mesh(
    new THREE.BoxGeometry(w - 8, h - 1.6, 0.5),
    mats.snccGlass
  );
  frontGlass.position.set(0, 0.85 + (h - 1.6) / 2, d / 2 - 2.8);
  g.add(frontGlass);

  // Covered veranda colonnade columns
  const colCount = 12;
  const colGeo = new THREE.CylinderGeometry(0.32, 0.36, h + 0.4, 10);
  const cols = new THREE.InstancedMesh(colGeo, mats.snccConcrete, colCount * 2);
  const dummy = new THREE.Object3D();
  let ci = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < colCount; i++) {
      dummy.position.set(-w * 0.47 + (i / (colCount - 1)) * w * 0.94, 0.85 + h / 2, side * (d / 2 + 1.4));
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      cols.setMatrixAt(ci++, dummy.matrix);
    }
  }
  cols.instanceMatrix.needsUpdate = true;
  cols.computeBoundingSphere();
  cols.castShadow = true;
  g.add(cols);

  // Dramatic lower folded-plate curved canopy shell unifying cultural wing with gym wings
  const roofGeo = buildFoldedPlateRoofGeometry(w + 6.5, d + 7.5, h + 0.8, 3.0, 9, 0.58);
  const roofMat = mats.snccRoofFold.clone();
  roofMat.name = 'Concrete_Roof_Cultural_Canopy';
  roofMat.side = THREE.DoubleSide;
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.castShadow = true;
  roof.receiveShadow = true;
  roof.userData = { entityId: id, selectable: true };
  g.add(roof);

  return g;
}
