import * as THREE from 'three';
import type { Sector03Materials } from './sector03Materials';

/**
 * Builds a genuine parametric folded-plate concrete roof inspired by
 * 17th-century Bengal Jor-Bangla temple ridges (University of Tokyo /
 * Nihon Sekkei / APL Design Workshop design for IITH SNCC).
 */
export function buildFoldedPlateRoofGeometry(
  width: number,
  depth: number,
  eaveHeight: number,
  ridgeRise: number,
  foldCount: number,
  foldDepth: number
): THREE.BufferGeometry {
  const segX = foldCount * 2; // alternating ridge/valley folds along span
  const segZ = 8; // curved Jor-Bangla double-bow profile
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let iz = 0; iz <= segZ; iz++) {
    const vz = iz / segZ; // 0..1 front-to-back
    const zCentered = (vz - 0.5) * depth;
    // Arch curve across depth (low at eaves, peaked at center ridge)
    const archFactor = 1 - Math.pow((vz - 0.5) * 2, 2);
    for (let ix = 0; ix <= segX; ix++) {
      const vx = ix / segX;
      const xCentered = (vx - 0.5) * width;
      // Subtle Jor-Bangla longitudinal bow (dips slightly at gable ends)
      const bow = 0.86 + 0.14 * Math.sin(vx * Math.PI);
      // Accordion fold wave along X
      const foldWave = ix % 2 === 0 ? foldDepth : -foldDepth;
      const y = eaveHeight + archFactor * ridgeRise * bow + foldWave * (0.35 + 0.65 * archFactor);
      positions.push(xCentered, y, zCentered);
      uvs.push(vx * 4, vz * 2);
    }
  }

  const row = segX + 1;
  for (let iz = 0; iz < segZ; iz++) {
    for (let ix = 0; ix < segX; ix++) {
      const a = iz * row + ix;
      const b = a + 1;
      const c = (iz + 1) * row + ix;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildIndoorGymnasium(
  opts: {
    id: string;
    name: string;
    x: number;
    z: number;
    width: number;
    depth: number;
    wallHeight: number;
    ridgeRise: number;
    foldCount?: number;
    rotationY?: number;
  },
  mats: Sector03Materials
): THREE.Group {
  const { id, name, x, z, width, depth, wallHeight, ridgeRise, foldCount = 7, rotationY = 0 } = opts;
  const g = new THREE.Group();
  g.name = name;
  g.userData = { entityId: id, selectable: true };
  g.position.set(x, 0, z);
  g.rotation.y = rotationY;

  // Raised concrete plinth
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 3.6, 0.9, depth + 3.6),
    mats.plazaStone
  );
  plinth.position.y = 0.45;
  plinth.receiveShadow = true;
  plinth.userData = { entityId: id, selectable: true };
  g.add(plinth);

  // Lower solid concrete base band
  const baseWall = new THREE.Mesh(
    new THREE.BoxGeometry(width, 4.2, depth),
    mats.snccConcrete
  );
  baseWall.position.y = 0.9 + 2.1;
  baseWall.castShadow = true;
  baseWall.receiveShadow = true;
  baseWall.userData = { entityId: id, selectable: true };
  g.add(baseWall);

  // Recessed clerestory glazing ribbon around hall perimeter
  const glassBand = new THREE.Mesh(
    new THREE.BoxGeometry(width - 0.8, Math.max(2.6, wallHeight - 5.1), depth - 0.8),
    mats.snccGlass
  );
  glassBand.position.y = 5.1 + Math.max(2.6, wallHeight - 5.1) / 2;
  glassBand.userData = { entityId: id, selectable: true };
  g.add(glassBand);

  // Structural perimeter raked concrete piers (InstancedMesh for efficiency)
  const pierCountSide = foldCount + 1;
  const pierGeo = new THREE.BoxGeometry(0.95, wallHeight + 0.5, 1.45);
  const piers = new THREE.InstancedMesh(pierGeo, mats.snccConcrete, pierCountSide * 2);
  piers.castShadow = true;
  piers.receiveShadow = true;
  const dummy = new THREE.Object3D();
  let idx = 0;
  for (let side of [-1, 1]) {
    for (let i = 0; i < pierCountSide; i++) {
      const px = -width / 2 + (i / foldCount) * width;
      dummy.position.set(px, 0.9 + wallHeight / 2, side * (depth / 2 + 0.55));
      dummy.rotation.set(side * -0.06, 0, 0);
      dummy.updateMatrix();
      piers.setMatrixAt(idx++, dummy.matrix);
    }
  }
  piers.instanceMatrix.needsUpdate = true;
  piers.computeBoundingSphere();
  piers.userData = { entityId: id, selectable: true };
  g.add(piers);

  // Timber acoustic louver fins along both long facades
  const finGeo = new THREE.BoxGeometry(0.22, wallHeight - 4.4, 0.8);
  const finCount = 18;
  const fins = new THREE.InstancedMesh(finGeo, mats.snccTimber, finCount * 2);
  let fi = 0;
  for (const side of [-1, 1]) {
    for (let i = 0; i < finCount; i++) {
      const fx = -width * 0.45 + (i / (finCount - 1)) * width * 0.9;
      dummy.position.set(fx, 4.9 + (wallHeight - 4.4) / 2, side * (depth / 2 + 0.12));
      dummy.rotation.set(0, 0, 0);
      dummy.updateMatrix();
      fins.setMatrixAt(fi++, dummy.matrix);
    }
  }
  fins.instanceMatrix.needsUpdate = true;
  fins.computeBoundingSphere();
  g.add(fins);

  // Signature parametric folded-plate Jor-Bangla concrete roof shell (double-sided solid shell feel)
  const overhangX = width + 5.2;
  const overhangZ = depth + 6.4;
  const roofGeo = buildFoldedPlateRoofGeometry(
    overhangX,
    overhangZ,
    wallHeight + 0.2,
    ridgeRise,
    foldCount,
    0.92
  );
  const roofMat = mats.snccRoofFold.clone();
  roofMat.name = 'Concrete_Roof_JorBangla_Shell';
  roofMat.side = THREE.DoubleSide;
  const roofMesh = new THREE.Mesh(roofGeo, roofMat);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  roofMesh.userData = { entityId: id, selectable: true };
  g.add(roofMesh);

  // Edge eave fascia beams anchoring the folded shell
  for (const side of [-1, 1]) {
    const beam = new THREE.Mesh(
      new THREE.BoxGeometry(overhangX, 0.65, 0.9),
      mats.snccRoofShadow
    );
    beam.position.set(0, wallHeight + 0.35, side * (overhangZ / 2 - 0.35));
    beam.castShadow = true;
    g.add(beam);
  }

  return g;
}
