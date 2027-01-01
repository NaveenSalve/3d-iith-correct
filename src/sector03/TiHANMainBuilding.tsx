import * as THREE from 'three';
import type { Sector03Materials } from './sector03Materials';

export function buildTiHANMainBuilding(mats: Sector03Materials): THREE.Group {
  const id = 'IITH-S03-TIHAN-MAIN';
  const g = new THREE.Group();
  g.name = 'TiHAN_Main_Building';
  g.userData = { entityId: id, selectable: true };
  g.position.set(236, 0, -935);

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(39, 0.55, 25), mats.plazaStone);
  plinth.position.y = 0.275;
  plinth.receiveShadow = true;
  plinth.userData = { entityId: id, selectable: true };
  g.add(plinth);

  // Main modern two-level research hub
  const body = new THREE.Mesh(new THREE.BoxGeometry(36, 9.6, 22), mats.tihanBody);
  body.position.y = 0.55 + 4.8;
  body.castShadow = true;
  body.receiveShadow = true;
  body.userData = { entityId: id, selectable: true };
  g.add(body);

  // Dark steel roof fascia + signature TiHAN cyan accent band
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(37.4, 0.9, 23.4), mats.darkSteel);
  fascia.position.y = 10.35;
  fascia.castShadow = true;
  g.add(fascia);

  const cyanBand = new THREE.Mesh(new THREE.BoxGeometry(37.6, 0.36, 23.6), mats.tihanCyan);
  cyanBand.position.y = 5.4;
  g.add(cyanBand);

  // Dual glazing ribbons
  for (const ry of [2.9, 7.6]) {
    const glass = new THREE.Mesh(new THREE.BoxGeometry(36.2, 2.5, 19.6), mats.trpGlass);
    glass.position.y = ry;
    g.add(glass);
    const glassZ = new THREE.Mesh(new THREE.BoxGeometry(33.2, 2.5, 22.2), mats.trpGlass);
    glassZ.position.y = ry;
    g.add(glassZ);
  }

  // Cantilevered south entrance portico
  const portico = new THREE.Mesh(new THREE.BoxGeometry(12, 0.45, 5.2), mats.tihanRoof);
  portico.position.set(0, 4.4, 13.0);
  portico.castShadow = true;
  g.add(portico);
  for (const sx of [-5.2, 5.2]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 4.0, 8), mats.darkSteel);
    col.position.set(sx, 2.35, 15.0);
    g.add(col);
  }

  // Rooftop V2X / GNSS sensor mast
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 4.8, 8), mats.brushedSteel);
  mast.position.set(11, 12.9, -4);
  g.add(mast);
  const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.2, 0.45, 16), mats.tihanBody);
  dish.position.set(11, 15.3, -4);
  dish.rotation.x = 0.4;
  g.add(dish);

  return g;
}
