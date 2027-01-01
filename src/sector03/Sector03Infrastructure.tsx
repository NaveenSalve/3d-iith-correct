import * as THREE from 'three';
import type { Sector03Materials } from './sector03Materials';

export function buildSector03Infrastructure(mats: Sector03Materials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Sector03_Infrastructure_And_Furniture';

  // Visitor parking aprons at SNCC south & TRP east
  const parkLots: Array<[number, number, number, number]> = [
    [-68, -942, 46, 22],
    [-334, 434, 34, 18],
    [206, -935, 18, 22],
  ];
  for (const [px, pz, pw, pd] of parkLots) {
    const lot = new THREE.Mesh(new THREE.BoxGeometry(pw, 0.1, pd), mats.roadAsphalt);
    lot.position.set(px, 0.05, pz);
    lot.receiveShadow = true;
    g.add(lot);
    for (let x = -pw / 2 + 4; x < pw / 2 - 2; x += 3.2) {
      const bay = new THREE.Mesh(new THREE.PlaneGeometry(0.14, pd * 0.6), mats.courtLine);
      bay.rotation.x = -Math.PI / 2;
      bay.position.set(px + x, 0.12, pz);
      g.add(bay);
    }
  }

  // Instanced pedestrian streetlights along SNCC, OAT, Old Sports & TRP promenades
  const lampCoords: Array<[number, number]> = [
    [-95, -978], [-45, -978], [15, -978], [75, -978], [125, -978], [175, -978], [224, -978],
    [75, -1040], [75, -1108], [75, -1165],
    [392, -625], [392, -560], [392, -490], [392, -420], [450, -420], [510, -420],
    [-320, 325], [-320, 370], [-320, 424], [-370, 424], [-420, 424],
  ];
  const poleGeo = new THREE.CylinderGeometry(0.08, 0.12, 5.4, 6);
  const bulbGeo = new THREE.SphereGeometry(0.24, 8, 8);
  const poles = new THREE.InstancedMesh(poleGeo, mats.darkSteel, lampCoords.length);
  const bulbs = new THREE.InstancedMesh(bulbGeo, mats.lampGlow, lampCoords.length);
  const dummy = new THREE.Object3D();
  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 2.7, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    dummy.position.set(lx, 5.5, lz);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  });
  poles.instanceMatrix.needsUpdate = true;
  poles.computeBoundingSphere();
  bulbs.instanceMatrix.needsUpdate = true;
  bulbs.computeBoundingSphere();
  g.add(poles, bulbs);

  // Outdoor seating benches along SNCC plaza & OAT approach
  const benches: Array<[number, number, number]> = [
    [-25, -984, 0], [10, -984, 0], [82, -1085, Math.PI / 2],
    [82, -1050, Math.PI / 2], [440, -426, 0], [-355, 420, 0],
  ];
  for (const [bx, bz, rot] of benches) {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = rot;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.12, 0.55), mats.benchWood);
    seat.position.y = 0.48;
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.48), mats.darkSteel);
    legL.position.set(-0.85, 0.23, 0);
    const legR = legL.clone();
    legR.position.x = 0.85;
    bg.add(seat, legL, legR);
    g.add(bg);
  }

  return g;
}
