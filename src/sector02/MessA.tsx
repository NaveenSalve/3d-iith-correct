import * as THREE from 'three';
import { extrudeWorldPolygon, getPolygonEdges, tagSelectable } from './geometryUtils';
import { MESS_A } from './sector02Data';
import type { Sector02MaterialSet } from './sector02Materials';
import type { Sector02BuildingRecord } from './types';

export function buildDiningHall(
  mats: Sector02MaterialSet,
  rec: Sector02BuildingRecord,
  accentMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  g.name = `${rec.id}_${rec.shortName.replace(/\s+/g, '_')}`;
  const ox = rec.position.x;
  const oz = rec.position.z;
  g.position.set(ox, 0, oz);

  const totalH = rec.heightM;

  // Raised dining hall plaza plinth
  const plinth = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 0.55, 0, ox, oz, -1.8, 6),
    mats.courtyardStone
  );
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  // Main double-height dining volume
  const lowerWall = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 3.6, 0.55, ox, oz, 0.4, 8),
    mats.messWall
  );
  lowerWall.castShadow = true;
  lowerWall.receiveShadow = true;
  g.add(lowerWall);

  // Clerestory daylight glazing ribbon
  const clerestory = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 2.3, 4.15, ox, oz, 0.55, 8),
    mats.messClerestory
  );
  g.add(clerestory);

  // Upper spandrel fascia
  const fascia = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, Math.max(1.4, totalH - 6.45), 6.45, ox, oz, -0.45, 8),
    mats.messWall
  );
  fascia.castShadow = true;
  fascia.receiveShadow = true;
  g.add(fascia);

  // Deep overhanging metal canopy roof
  const roof = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 0.55, totalH, ox, oz, -1.9, 10),
    mats.messRoofMetal
  );
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  // Accent parapet band distinguishing Mess A vs Mess B
  const accent = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 0.35, totalH - 0.15, ox, oz, -2.0, 10),
    accentMat
  );
  g.add(accent);

  // Perimeter colonnade columns supporting overhang
  const edges = getPolygonEdges(rec.polygon, ox, oz);
  const colPositions: [number, number][] = [];
  for (const e of edges) {
    const count = Math.max(2, Math.floor(e.len / 7.5));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      colPositions.push([
        e.ax + (e.bx - e.ax) * t + e.nx * 1.15,
        e.az + (e.bz - e.az) * t + e.nz * 1.15,
      ]);
    }
  }
  const colGeom = new THREE.CylinderGeometry(0.28, 0.32, totalH - 0.4, 8);
  const colInst = new THREE.InstancedMesh(colGeom, mats.darkMetal, Math.max(1, colPositions.length));
  colInst.castShadow = true;
  const dummy = new THREE.Object3D();
  colPositions.forEach(([x, z], i) => {
    dummy.position.set(x, 0.55 + (totalH - 0.55) / 2, z);
    dummy.updateMatrix();
    colInst.setMatrixAt(i, dummy.matrix);
  });
  colInst.instanceMatrix.needsUpdate = true;
  g.add(colInst);

  // Central roof ventilation/skylight monitor ridge
  const monW = rec.bbox.widthM * 0.52;
  const monD = Math.min(8, rec.bbox.depthM * 0.25);
  const monitor = new THREE.Mesh(
    new THREE.BoxGeometry(monW, 1.5, monD),
    mats.messClerestory
  );
  monitor.position.set(0, totalH + 1.1, 0);
  g.add(monitor);
  const monitorCap = new THREE.Mesh(
    new THREE.BoxGeometry(monW + 1.2, 0.35, monD + 1.2),
    mats.messRoofMetal
  );
  monitorCap.position.set(0, totalH + 1.95, 0);
  monitorCap.castShadow = true;
  g.add(monitorCap);

  // Footprint-specific entrance porch canopy (Mess A faces south toward Old Hostels; Mess B faces north toward New Hostels)
  const isMessA = rec.id === 'IITH-DIN-MESS-A';
  const porchZ = isMessA ? rec.bbox.depthM * 0.5 + 2.8 : -(rec.bbox.depthM * 0.5 + 2.5);
  const porchRoof = new THREE.Mesh(
    new THREE.BoxGeometry(isMessA ? 18 : 15, 0.32, 5.2),
    accentMat
  );
  porchRoof.position.set(0, 4.15, porchZ);
  porchRoof.castShadow = true;
  g.add(porchRoof);
  for (const px of [-6.5, 6.5]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 3.8, 8), mats.darkMetal);
    post.position.set(px, 2.2, porchZ);
    g.add(post);
  }

  // Rooftop exhaust units positioned per dining hall scale
  for (const ex of [-rec.bbox.widthM * 0.22, rec.bbox.widthM * 0.22]) {
    const unit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.35, 2.2), mats.brushedSteel);
    unit.position.set(ex, totalH + 1.0, isMessA ? -rec.bbox.depthM * 0.28 : rec.bbox.depthM * 0.28);
    unit.castShadow = true;
    g.add(unit);
  }

  tagSelectable(g, rec.id, 'building');
  return g;
}

export function buildMessA(mats: Sector02MaterialSet): THREE.Group {
  return buildDiningHall(mats, MESS_A, mats.kioskAccentAmber);
}

export function MessA() {
  return null;
}
