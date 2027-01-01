import * as THREE from 'three';
import { tagSelectable } from './geometryUtils';
import {
  SECTOR_02_BENCHES,
  SECTOR_02_POIS,
  SECTOR_02_ROADS,
} from './sector02Data';
import type { Sector02MaterialSet } from './sector02Materials';

export function buildHostelInfrastructure(mats: Sector02MaterialSet): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'Environment_Infrastructure';

  const dummy = new THREE.Object3D();

  // Exact OSM Benches & Seating (14 surveyed nodes)
  if (SECTOR_02_BENCHES.length > 0) {
    const seatGeom = new THREE.BoxGeometry(1.9, 0.14, 0.58);
    const legGeom = new THREE.BoxGeometry(0.14, 0.45, 0.5);
    const seats = new THREE.InstancedMesh(seatGeom, mats.woodBench, SECTOR_02_BENCHES.length);
    const legs = new THREE.InstancedMesh(legGeom, mats.darkMetal, SECTOR_02_BENCHES.length * 2);
    seats.castShadow = true;

    SECTOR_02_BENCHES.forEach((b, i) => {
      dummy.position.set(b.x, 0.52, b.z);
      dummy.rotation.set(0, (i % 4) * (Math.PI / 4), 0);
      dummy.updateMatrix();
      seats.setMatrixAt(i, dummy.matrix);

      for (let s = 0; s < 2; s++) {
        const off = s === 0 ? -0.72 : 0.72;
        dummy.position.set(b.x + off * 0.85, 0.23, b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.updateMatrix();
        legs.setMatrixAt(i * 2 + s, dummy.matrix);
      }
    });
    seats.instanceMatrix.needsUpdate = true;
    legs.instanceMatrix.needsUpdate = true;
    grp.add(seats, legs);
  }

  // Streetlights along lit OSM roads and cycleways
  const lampPts: { x: number; z: number }[] = [];
  for (const r of SECTOR_02_ROADS) {
    if (r.highway !== 'service' && r.highway !== 'residential' && r.highway !== 'cycleway') continue;
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = r.points[i];
      const b = r.points[i + 1];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      if (len < 16) continue;
      const nx = -(b.z - a.z) / len;
      const nz = (b.x - a.x) / len;
      const count = Math.max(1, Math.floor(len / 34));
      for (let k = 0; k < count; k++) {
        if (lampPts.length >= 96) break;
        const t = (k + 0.5) / count;
        lampPts.push({
          x: a.x + (b.x - a.x) * t + nx * 4.2,
          z: a.z + (b.z - a.z) * t + nz * 4.2,
        });
      }
    }
  }
  if (lampPts.length > 0) {
    const poleGeom = new THREE.CylinderGeometry(0.08, 0.13, 6.2, 6);
    const bulbGeom = new THREE.SphereGeometry(0.24, 8, 8);
    const poles = new THREE.InstancedMesh(poleGeom, mats.lampPole, lampPts.length);
    const bulbs = new THREE.InstancedMesh(bulbGeom, mats.lampBulb, lampPts.length);
    lampPts.forEach((p, i) => {
      dummy.position.set(p.x, 3.1, p.z);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      poles.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, 6.25, p.z);
      dummy.updateMatrix();
      bulbs.setMatrixAt(i, dummy.matrix);
    });
    poles.instanceMatrix.needsUpdate = true;
    bulbs.instanceMatrix.needsUpdate = true;
    grp.add(poles, bulbs);
  }

  // Cycle parking racks near Mess A, Mess B, and Old Hostels courtyard
  const rackSpots: [number, number, number][] = [
    [186, -650, 0],
    [-82, -636, 0.2],
    [262, -572, Math.PI / 2],
    [192, -512, 0.4],
  ];
  for (const [rx, rz, rot] of rackSpots) {
    const rack = new THREE.Group();
    rack.position.set(rx, 0, rz);
    rack.rotation.y = rot;
    for (let i = -3; i <= 3; i++) {
      const hoop = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.045, 6, 12, Math.PI),
        mats.brushedSteel
      );
      hoop.position.set(i * 0.72, 0.05, 0);
      rack.add(hoop);
    }
    grp.add(rack);
  }

  // Exact OSM Service/Food/Clinic POI Markers (excluding schematic Wet Canteen & Nescafe which have 3D kiosks)
  for (const poi of SECTOR_02_POIS) {
    if (poi.id === 'IITH-POI-WET-CANTEEN' || poi.id === 'IITH-POI-NESCAFE') continue;
    const pinGrp = new THREE.Group();
    pinGrp.name = `POI_${poi.id}`;
    pinGrp.position.set(poi.position.x, 0, poi.position.z);

    const mat =
      poi.kind === 'clinic' || poi.kind === 'pharmacy'
        ? mats.poiClinic
        : poi.kind === 'shop'
        ? mats.poiShop
        : mats.poiFood;

    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.6, 8), mats.darkMetal);
    stem.position.y = 1.8;
    pinGrp.add(stem);

    const beacon = new THREE.Mesh(new THREE.OctahedronGeometry(1.05, 0), mat);
    beacon.position.y = 4.3;
    beacon.castShadow = true;
    pinGrp.add(beacon);

    const baseRing = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.5, 20),
      mat
    );
    baseRing.rotation.x = -Math.PI / 2;
    baseRing.position.y = 0.16;
    pinGrp.add(baseRing);

    tagSelectable(pinGrp, poi.id, 'poi');
    grp.add(pinGrp);
  }

  return grp;
}

export function HostelInfrastructure() {
  return null;
}
