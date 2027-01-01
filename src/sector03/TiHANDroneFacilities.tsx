import * as THREE from 'three';
import type { Sector03Materials } from './sector03Materials';

export function buildTiHANDroneFacilities(mats: Sector03Materials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'TiHAN_Drone_And_Vertiport_Facilities';

  // 1. Reinforced Heavy-Payload Vertiport / H-Pad (420, -1148)
  const padGrp = new THREE.Group();
  padGrp.name = 'TiHAN_Vertiport_H_Pad';
  padGrp.userData = { entityId: 'IITH-S03-TIHAN-DRONE-PAD', selectable: true };
  padGrp.position.set(420, 0, -1148);

  const slab = new THREE.Mesh(new THREE.BoxGeometry(38, 0.24, 38), mats.tihanPad);
  slab.position.y = 0.12;
  slab.receiveShadow = true;
  slab.userData = { entityId: 'IITH-S03-TIHAN-DRONE-PAD', selectable: true };
  padGrp.add(slab);

  // Amber landing circle ring
  const ring = new THREE.Mesh(new THREE.RingGeometry(11.5, 13.0, 32), mats.tihanHazard);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.26;
  padGrp.add(ring);

  // Crisp 'H' helipad/vertiport bars
  const hLeft = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 11), mats.courtLine);
  hLeft.rotation.x = -Math.PI / 2;
  hLeft.position.set(-4.2, 0.27, 0);
  const hRight = hLeft.clone();
  hRight.position.x = 4.2;
  const hMid = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 1.4), mats.courtLine);
  hMid.rotation.x = -Math.PI / 2;
  hMid.position.set(0, 0.27, 0);
  padGrp.add(hLeft, hRight, hMid);

  // Perimeter perimeter safety LEDs
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const light = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.35, 8), mats.tihanCyan);
    light.position.set(Math.cos(a) * 14.5, 0.36, Math.sin(a) * 14.5);
    padGrp.add(light);
  }
  g.add(padGrp);

  // 2. Small-scale UAV Takeoff & Landing Strip (NOT an airport runway) (424, -1248)
  const rwyGrp = new THREE.Group();
  rwyGrp.name = 'TiHAN_UAV_Runway_Strip';
  rwyGrp.userData = { entityId: 'IITH-S03-TIHAN-RUNWAY', selectable: true };
  rwyGrp.position.set(424, 0, -1248);

  const strip = new THREE.Mesh(new THREE.BoxGeometry(18, 0.2, 118), mats.tihanTrack);
  strip.position.y = 0.1;
  strip.receiveShadow = true;
  strip.userData = { entityId: 'IITH-S03-TIHAN-RUNWAY', selectable: true };
  rwyGrp.add(strip);

  for (let z = -48; z <= 48; z += 12) {
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 5.5), mats.courtLine);
    dash.rotation.x = -Math.PI / 2;
    dash.position.set(0, 0.22, z);
    rwyGrp.add(dash);
  }
  for (const s of [-1, 1]) {
    const thresh = new THREE.Mesh(new THREE.PlaneGeometry(14, 1.2), mats.tihanHazard);
    thresh.rotation.x = -Math.PI / 2;
    thresh.position.set(0, 0.22, s * 55);
    rwyGrp.add(thresh);
  }
  g.add(rwyGrp);

  // 3. Ground Control Station (GCS) Tower (408, -1084)
  const gcs = new THREE.Group();
  gcs.name = 'TiHAN_Ground_Control_Station';
  gcs.userData = { entityId: 'IITH-S03-TIHAN-GCS', selectable: true };
  gcs.position.set(408, 0, -1084);

  const base = new THREE.Mesh(new THREE.BoxGeometry(14, 4.0, 10), mats.tihanBody);
  base.position.y = 2.0;
  base.castShadow = true;
  base.receiveShadow = true;
  base.userData = { entityId: 'IITH-S03-TIHAN-GCS', selectable: true };
  gcs.add(base);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(12.2, 3.0, 8.6), mats.trpGlass);
  cab.position.y = 5.5;
  cab.userData = { entityId: 'IITH-S03-TIHAN-GCS', selectable: true };
  gcs.add(cab);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(13.6, 0.55, 9.8), mats.darkSteel);
  cap.position.y = 7.2;
  cap.castShadow = true;
  gcs.add(cap);

  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.2, 6), mats.brushedSteel);
  ant.position.set(4.5, 9.8, -2.5);
  gcs.add(ant);
  g.add(gcs);

  return g;
}
