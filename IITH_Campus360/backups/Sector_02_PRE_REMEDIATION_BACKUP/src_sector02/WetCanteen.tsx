import * as THREE from 'three';
import { tagSelectable } from './geometryUtils';
import { SECTOR_02_POIS } from './sector02Data';
import type { Sector02MaterialSet } from './sector02Materials';

export function buildWetCanteen(mats: Sector02MaterialSet): THREE.Group {
  const rec = SECTOR_02_POIS.find((p) => p.id === 'IITH-POI-WET-CANTEEN');
  const g = new THREE.Group();
  g.name = 'IITH_POI_Wet_Canteen_Schematic';
  const x = rec?.position.x ?? 205;
  const z = rec?.position.z ?? -462;
  g.position.set(x, 0, z);

  const pad = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.3, 8.2), mats.courtyardStone);
  pad.position.y = 0.15;
  pad.receiveShadow = true;
  g.add(pad);

  const body = new THREE.Mesh(new THREE.BoxGeometry(8.4, 3.2, 5.8), mats.kioskBody);
  body.position.y = 1.9;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.35, 7.6), mats.kioskAccentAmber);
  roof.position.y = 3.7;
  roof.castShadow = true;
  g.add(roof);

  // Subtle amber dashed outline indicating PENDING_VERIFICATION footprint
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(10.5, 4.0, 8.2)),
    mats.pendingWire
  );
  edges.position.y = 2.0;
  g.add(edges);

  tagSelectable(g, 'IITH-POI-WET-CANTEEN', 'poi');
  return g;
}

export function WetCanteen() {
  return null;
}
