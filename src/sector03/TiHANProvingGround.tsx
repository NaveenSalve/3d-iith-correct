import * as THREE from 'three';
import type { Sector03Materials } from './sector03Materials';

export function buildTiHANProvingGround(mats: Sector03Materials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'TiHAN_Proving_Ground_Perimeter';

  // Concrete dynamic-maneuver apron east of test track
  const apron = new THREE.Mesh(new THREE.BoxGeometry(62, 0.14, 150), mats.tihanPad);
  apron.position.set(342, 0.04, -1185);
  apron.receiveShadow = true;
  g.add(apron);

  // Jersey safety barriers demarcating restricted test zone boundary
  const barrierLen = 3.2;
  const barrierGeo = new THREE.BoxGeometry(barrierLen, 0.85, 0.6);
  const coords: Array<[number, number, number]> = [];
  for (let z = -1330; z <= -990; z += 10) {
    coords.push([291, z, Math.PI / 2]);
  }
  for (let x = 220; x <= 264; x += 6) {
    coords.push([x, -951, 0]);
  }
  const barriers = new THREE.InstancedMesh(barrierGeo, mats.tihanHazard, coords.length);
  const dummy = new THREE.Object3D();
  coords.forEach(([bx, bz, rot], i) => {
    dummy.position.set(bx, 0.45, bz);
    dummy.rotation.set(0, rot, 0);
    dummy.updateMatrix();
    barriers.setMatrixAt(i, dummy.matrix);
  });
  barriers.instanceMatrix.needsUpdate = true;
  barriers.computeBoundingSphere();
  g.add(barriers);

  // Public Entry Gate security portal (236, -956)
  const gate = new THREE.Group();
  gate.name = 'TiHAN_Public_Entry_Gate';
  gate.position.set(236, 0, -956);
  for (const sx of [-4.6, 4.6]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.8, 0.9), mats.darkSteel);
    pillar.position.set(sx, 1.9, 0);
    pillar.castShadow = true;
    gate.add(pillar);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.7, 1.1), mats.tihanCyan);
  beam.position.set(0, 3.85, 0);
  gate.add(beam);
  g.add(gate);

  return g;
}
