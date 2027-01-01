import * as THREE from 'three';
import type { Sector03Materials } from './sector03Materials';

export function buildTiHANHangar(mats: Sector03Materials): THREE.Group {
  const id = 'IITH-S03-TIHAN-HANGAR';
  const g = new THREE.Group();
  g.name = 'TiHAN_UAV_Hangar';
  g.userData = { entityId: id, selectable: true };
  g.position.set(412, 0, -1042);

  // Industrial concrete floor apron extending north toward drone pads
  const apron = new THREE.Mesh(new THREE.BoxGeometry(50, 0.35, 42), mats.tihanPad);
  apron.position.set(0, 0.175, -3);
  apron.receiveShadow = true;
  apron.userData = { entityId: id, selectable: true };
  g.add(apron);

  // Clear-span main hangar bay walls (42 × 30 × 9.6 m)
  const bay = new THREE.Mesh(new THREE.BoxGeometry(42, 9.2, 30), mats.tihanBody);
  bay.position.y = 0.35 + 4.6;
  bay.castShadow = true;
  bay.receiveShadow = true;
  bay.userData = { entityId: id, selectable: true };
  g.add(bay);

  // Sliding industrial hangar blast doors (north & west faces)
  const doorN = new THREE.Mesh(new THREE.BoxGeometry(28, 7.6, 0.5), mats.tihanRoof);
  doorN.position.set(0, 4.15, -15.1);
  doorN.userData = { entityId: id, selectable: true };
  g.add(doorN);

  const doorW = new THREE.Mesh(new THREE.BoxGeometry(0.5, 7.6, 20), mats.tihanRoof);
  doorW.position.set(-21.1, 4.15, 0);
  g.add(doorW);

  // Arched portal roof shell (inspired by clear-span industrial steel hangar typology Hanger1.jpg)
  const archShape = new THREE.Shape();
  archShape.moveTo(-21.8, 0);
  archShape.quadraticCurveTo(0, 4.4, 21.8, 0);
  archShape.lineTo(21.8, 0.85);
  archShape.quadraticCurveTo(0, 5.25, -21.8, 0.85);
  archShape.closePath();
  const roofGeo = new THREE.ExtrudeGeometry(archShape, { depth: 31.8, bevelEnabled: false, curveSegments: 20 });
  roofGeo.translate(0, 0, -15.9);
  const roof = new THREE.Mesh(roofGeo, mats.tihanRoof);
  roof.position.y = 9.45;
  roof.castShadow = true;
  roof.receiveShadow = true;
  roof.userData = { entityId: id, selectable: true };
  g.add(roof);

  // Exposed exterior steel portal ribs along sides
  for (let i = -3; i <= 3; i++) {
    const rz = i * 4.6;
    for (const sx of [-21.25, 21.25]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.55, 9.6, 0.6), mats.darkSteel);
      rib.position.set(sx, 5.0, rz);
      g.add(rib);
    }
  }

  // Cyan identification stripe & amber safety bollards beside main hangar door
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(42.4, 0.45, 30.4), mats.tihanCyan);
  stripe.position.y = 8.4;
  g.add(stripe);

  for (const bx of [-15.2, 15.2]) {
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 1.1, 8), mats.tihanHazard);
    bol.position.set(bx, 0.9, -16.5);
    g.add(bol);
  }

  return g;
}
