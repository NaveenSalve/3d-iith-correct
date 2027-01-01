import * as THREE from 'three';
import { tagSelectable } from './geometryUtils';
import { SECTOR_02_HCU } from './sector02Data';
import type { Sector02MaterialSet } from './sector02Materials';

export function buildHCUPavilion(mats: Sector02MaterialSet): THREE.Group {
  const g = new THREE.Group();
  g.name = `${SECTOR_02_HCU.id}_HCU_Pavilion`;
  g.position.set(SECTOR_02_HCU.position.x, 0, SECTOR_02_HCU.position.z);

  // Raised courtyard podium
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(15, 0.45, 11),
    mats.courtyardStone
  );
  plinth.position.y = 0.225;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  // Pavilion Block office shell
  const body = new THREE.Mesh(new THREE.BoxGeometry(11.6, 3.8, 7.6), mats.hcuFacade);
  body.position.y = 2.35;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Full-height front reception glazing
  const glass = new THREE.Mesh(new THREE.BoxGeometry(9.8, 2.8, 7.82), mats.glassWindow);
  glass.position.y = 1.95;
  g.add(glass);

  // Cantilevered steel entrance canopy + columns
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(14.2, 0.38, 10.6), mats.hcuCanopy);
  canopy.position.y = 4.45;
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  g.add(canopy);

  for (const sx of [-5.8, 0, 5.8]) {
    for (const sz of [-4.4, 4.4]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 4.0, 8),
        mats.darkMetal
      );
      col.position.set(sx, 2.45, sz);
      col.castShadow = true;
      g.add(col);
    }
  }

  // Rooftop fascia signage band
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(14.4, 0.28, 10.8),
    mats.kioskAccentAmber
  );
  fascia.position.y = 4.72;
  g.add(fascia);

  tagSelectable(g, SECTOR_02_HCU.id, 'hcu');
  return g;
}

export function HCUPavilion() {
  return null;
}
