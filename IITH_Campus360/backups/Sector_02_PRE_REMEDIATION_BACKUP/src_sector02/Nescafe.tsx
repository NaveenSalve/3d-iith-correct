import * as THREE from 'three';
import { tagSelectable } from './geometryUtils';
import { SECTOR_02_POIS } from './sector02Data';
import type { Sector02MaterialSet } from './sector02Materials';

export function buildNescafe(mats: Sector02MaterialSet): THREE.Group {
  const rec = SECTOR_02_POIS.find((p) => p.id === 'IITH-POI-NESCAFE');
  const g = new THREE.Group();
  g.name = 'IITH_POI_Nescafe_Schematic';
  const x = rec?.position.x ?? 162;
  const z = rec?.position.z ?? -474;
  g.position.set(x, 0, z);

  const pad = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.25, 5.4), mats.courtyardStone);
  pad.position.y = 0.125;
  pad.receiveShadow = true;
  g.add(pad);

  const kiosk = new THREE.Mesh(new THREE.BoxGeometry(4.8, 2.8, 3.4), mats.kioskBody);
  kiosk.position.y = 1.65;
  kiosk.castShadow = true;
  kiosk.receiveShadow = true;
  g.add(kiosk);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.36, 4.8), mats.kioskAccentRed);
  canopy.position.y = 3.2;
  canopy.castShadow = true;
  g.add(canopy);

  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(6.8, 3.55, 5.4)),
    mats.pendingWire
  );
  edges.position.y = 1.78;
  g.add(edges);

  tagSelectable(g, 'IITH-POI-NESCAFE', 'poi');
  return g;
}

export function Nescafe() {
  return null;
}
