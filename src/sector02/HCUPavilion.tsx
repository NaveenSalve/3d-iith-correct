import * as THREE from 'three';
import { tagSelectable } from './geometryUtils';
import { SECTOR_02_HCU } from './sector02Data';
import type { Sector02MaterialSet } from './sector02Materials';

export function buildHCUPavilion(mats: Sector02MaterialSet): THREE.Group {
  const g = new THREE.Group();
  g.name = `${SECTOR_02_HCU.id}_HCU_Pavilion`;
  g.position.set(SECTOR_02_HCU.position.x, 0, SECTOR_02_HCU.position.z);

  // Raised courtyard podium (cleared 12×8 m — zero overlap with OLD GYM way/742764810)
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(12.0, 0.45, 8.0),
    mats.courtyardStone
  );
  plinth.position.y = 0.225;
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  // Pavilion Block office shell
  const body = new THREE.Mesh(new THREE.BoxGeometry(9.6, 3.6, 5.8), mats.hcuFacade);
  body.position.y = 2.25;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Full-height front reception glazing
  const glass = new THREE.Mesh(new THREE.BoxGeometry(8.2, 2.6, 6.0), mats.glassWindow);
  glass.position.y = 1.85;
  g.add(glass);

  // Cantilevered steel entrance canopy + columns
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.36, 7.6), mats.hcuCanopy);
  canopy.position.y = 4.25;
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  g.add(canopy);

  for (const sx of [-4.6, 0, 4.6]) {
    for (const sz of [-3.1, 3.1]) {
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, 3.8, 8),
        mats.darkMetal
      );
      col.position.set(sx, 2.35, sz);
      col.castShadow = true;
      g.add(col);
    }
  }

  // Rooftop fascia signage band
  const fascia = new THREE.Mesh(
    new THREE.BoxGeometry(11.8, 0.26, 7.8),
    mats.kioskAccentAmber
  );
  fascia.position.y = 4.52;
  g.add(fascia);

  tagSelectable(g, SECTOR_02_HCU.id, 'hcu');
  return g;
}

export function HCUPavilion() {
  return null;
}
