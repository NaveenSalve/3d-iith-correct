import * as THREE from 'three';
import { SECTOR_03_TIHAN_WAYS } from './sector03Data';
import type { Sector03Materials } from './sector03Materials';

/**
 * Renders ALL 30 real surveyed OpenStreetMap TiHAN test-track road segments
 * plus the overhead Rainfall Simulator gantry and roadside C-V2X smart poles.
 */
export function buildTiHANTestTrack(mats: Sector03Materials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'TiHAN_Autonomous_Vehicle_Test_Track';
  g.userData = { entityId: 'IITH-S03-TIHAN-TRACK', selectable: true };

  // Build every surveyed OSM TiHAN road polyline as raised asphalt ribbon
  for (const way of SECTOR_03_TIHAN_WAYS) {
    const w = way.lanes >= 3 ? 10.8 : 7.2;
    const pts = way.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.2) continue;
      const angle = Math.atan2(dx, dz);

      const seg = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, len + 0.8), mats.tihanTrack);
      seg.position.set((a.x + b.x) / 2, 0.08, (a.z + b.z) / 2);
      seg.rotation.y = angle;
      seg.receiveShadow = true;
      seg.userData = { entityId: 'IITH-S03-TIHAN-TRACK', selectable: true };
      g.add(seg);

      // Dashed amber/white centerline markings
      const mark = new THREE.Mesh(new THREE.PlaneGeometry(0.18, len * 0.72), mats.tihanHazard);
      mark.rotation.x = -Math.PI / 2;
      mark.rotation.z = -angle;
      mark.position.set((a.x + b.x) / 2, 0.17, (a.z + b.z) / 2);
      g.add(mark);
    }
  }

  // Roundabout inner island at exact OSM loop way/1468710423 (345.1, -1329.53)
  const island = new THREE.Mesh(
    new THREE.CylinderGeometry(11.5, 12.0, 0.32, 24),
    mats.turfNatural
  );
  island.position.set(345.1, 0.16, -1329.53);
  island.receiveShadow = true;
  g.add(island);

  // Overhead Rainfall Simulator Gantry straddling the 3-lane straightaway (304, -1195)
  const rainGrp = new THREE.Group();
  rainGrp.name = 'TiHAN_Rainfall_Simulator_Gantry';
  rainGrp.userData = { entityId: 'IITH-S03-TIHAN-RAIN', selectable: true };
  rainGrp.position.set(304, 0, -1195);
  for (const lz of [-18, -6, 6, 18]) {
    for (const lx of [-7.8, 7.8]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 7.2, 8), mats.brushedSteel);
      col.position.set(lx, 3.6, lz);
      col.castShadow = true;
      rainGrp.add(col);
    }
    const truss = new THREE.Mesh(new THREE.BoxGeometry(16.4, 0.55, 0.65), mats.tihanCyan);
    truss.position.set(0, 7.2, lz);
    truss.castShadow = true;
    rainGrp.add(truss);
  }
  const spineL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 37.5), mats.brushedSteel);
  spineL.position.set(-7.2, 7.2, 0);
  const spineR = spineL.clone();
  spineR.position.x = 7.2;
  rainGrp.add(spineL, spineR);
  g.add(rainGrp);

  // Roadside C-V2X Smart Poles & Traffic Signals (InstancedMesh)
  const poleCoords: Array<[number, number]> = [
    [296, -1020], [312, -1020],
    [296, -1085], [312, -1140],
    [296, -1245], [312, -1285],
    [340, -1065], [362, -1120],
    [362, -1220], [332, -1312],
  ];
  const poleGeo = new THREE.CylinderGeometry(0.12, 0.16, 6.2, 8);
  const poles = new THREE.InstancedMesh(poleGeo, mats.darkSteel, poleCoords.length);
  const sensorGeo = new THREE.BoxGeometry(0.55, 0.4, 0.35);
  const sensors = new THREE.InstancedMesh(sensorGeo, mats.tihanCyan, poleCoords.length);
  const dummy = new THREE.Object3D();
  poleCoords.forEach(([px, pz], i) => {
    dummy.position.set(px, 3.1, pz);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);
    dummy.position.set(px, 6.1, pz);
    dummy.updateMatrix();
    sensors.setMatrixAt(i, dummy.matrix);
  });
  poles.instanceMatrix.needsUpdate = true;
  poles.computeBoundingSphere();
  sensors.instanceMatrix.needsUpdate = true;
  sensors.computeBoundingSphere();
  g.add(poles, sensors);

  // Signalized intersection heads at south & mid junction
  for (const [sx, sz] of [[304, -1012], [334, -1096]]) {
    const sigPost = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 5.4, 8), mats.darkSteel);
    sigPost.position.set(sx - 6.5, 2.7, sz);
    g.add(sigPost);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.22, 0.22), mats.darkSteel);
    arm.position.set(sx - 3.0, 5.2, sz);
    g.add(arm);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.35, 0.45), mats.darkSteel);
    box.position.set(sx - 0.5, 4.9, sz);
    g.add(box);
    const red = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mats.signalRed);
    red.position.set(sx - 0.5, 5.25, sz + 0.24);
    const grn = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), mats.signalGreen);
    grn.position.set(sx - 0.5, 4.55, sz + 0.24);
    g.add(red, grn);
  }

  return g;
}
