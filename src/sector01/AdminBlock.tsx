import { useEffect } from 'react';
import * as THREE from 'three';
import { Sector01BuildingRecord } from './types';
import { Sector01MaterialSet } from './sector01Materials';
import { extrudeWorldPolygon, getPolygonEdges } from './geometryUtils';

export function buildAdminBlock(
  mats: Sector01MaterialSet,
  record: Sector01BuildingRecord
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'IITH_AC_001_AdminBlock';
  group.userData = {
    buildingId: record.id,
    osmWayId: record.osmWayId,
    name: record.name,
    status: record.status,
  };

  const ox = record.position.x;
  const oz = record.position.z;
  group.position.set(ox, 0, oz);

  const totalH = record.heightM; // ~14.7 m
  const podiumH = 0.75;

  // Raised entrance plinth following exact 12-vertex OSM footprint (+2.2 m apron)
  const plinthGeom = extrudeWorldPolygon(record.polygon, podiumH, 0, ox, oz, -2.2, 8, 0.08);
  const plinth = new THREE.Mesh(plinthGeom, mats.plazaGranite);
  plinth.name = 'Admin_GranitePlinth';
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Recessed ground-floor colonnade glass core
  const groundCoreGeom = extrudeWorldPolygon(record.polygon, 3.8, podiumH, ox, oz, 1.35, 6);
  const groundCore = new THREE.Mesh(groundCoreGeom, mats.glassCurtain);
  groundCore.name = 'Admin_GroundGlassCore';
  groundCore.castShadow = true;
  groundCore.receiveShadow = true;
  group.add(groundCore);

  // Outer structural colonnade piers along all long edges of the 12-vertex plan
  const edges = getPolygonEdges(record.polygon, ox, oz);
  const pierGeom = new THREE.BoxGeometry(0.65, 3.8, 0.75);
  edges.forEach((e) => {
    const count = Math.max(2, Math.floor(e.len / 6.2));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const px = e.ax + (e.bx - e.ax) * t - e.nx * 0.45;
      const pz = e.az + (e.bz - e.az) * t - e.nz * 0.45;
      const pier = new THREE.Mesh(pierGeom, mats.concreteLight);
      pier.position.set(px, podiumH + 1.9, pz);
      pier.rotation.y = e.angleY;
      pier.castShadow = true;
      pier.receiveShadow = true;
      group.add(pier);
    }
  });

  // Main upper concrete massing (3 distinct floor slab bands with recessed curtain wall)
  const upperStart = podiumH + 3.8;
  const upperLevels = 3;
  const levelH = (totalH - upperStart) / upperLevels;

  for (let lvl = 0; lvl < upperLevels; lvl++) {
    const y0 = upperStart + lvl * levelH;
    // Slab & spandrel band extending to true OSM footprint edge
    const slabGeom = extrudeWorldPolygon(record.polygon, 0.85, y0, ox, oz, 0.0, 9, 0.04);
    const slab = new THREE.Mesh(slabGeom, mats.concreteLight);
    slab.name = `Admin_Slab_L${lvl + 2}`;
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);

    // Recessed ribbon glazing
    const winGeom = extrudeWorldPolygon(record.polygon, levelH - 0.85, y0 + 0.85, ox, oz, 0.55, 6);
    const win = new THREE.Mesh(winGeom, lvl === 0 ? mats.glassInteriorGlow : mats.glassCurtain);
    win.name = `Admin_Glazing_L${lvl + 2}`;
    win.receiveShadow = true;
    group.add(win);
  }

  // Crisp overhanging roof slab + parapet coping
  const roofCapGeom = extrudeWorldPolygon(record.polygon, 0.75, totalH, ox, oz, -0.45, 9, 0.06);
  const roofCap = new THREE.Mesh(roofCapGeom, mats.concreteWhite);
  roofCap.name = 'Admin_RoofCap';
  roofCap.castShadow = true;
  roofCap.receiveShadow = true;
  group.add(roofCap);

  const parapetGeom = extrudeWorldPolygon(record.polygon, 0.9, totalH + 0.75, ox, oz, 0.05, 8);
  const parapet = new THREE.Mesh(parapetGeom, mats.concreteLight);
  parapet.name = 'Admin_RoofParapet';
  parapet.castShadow = true;
  group.add(parapet);

  // Recessed interior flat roof terrace bed inside parapet
  const roofInnerGeom = extrudeWorldPolygon(record.polygon, 0.95, totalH + 0.72, ox, oz, 1.0, 8);
  const roofInner = new THREE.Mesh(roofInnerGeom, mats.concreteDark);
  roofInner.receiveShadow = true;
  group.add(roofInner);

  // Vertical architectural precast fins around upper wings
  const finGeom = new THREE.BoxGeometry(0.28, totalH - upperStart, 0.92);
  edges.forEach((e) => {
    if (e.len < 6) return;
    const count = Math.floor(e.len / 3.4);
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const fx = e.ax + (e.bx - e.ax) * t - e.nx * 0.12;
      const fz = e.az + (e.bz - e.az) * t - e.nz * 0.12;
      const fin = new THREE.Mesh(finGeom, mats.concreteWhite);
      fin.position.set(fx, upperStart + (totalH - upperStart) / 2, fz);
      fin.rotation.y = e.angleY;
      fin.castShadow = true;
      group.add(fin);
    }
  });

  // Cantilevered Hall of Fame entrance canopy facing KRC (North edge)
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(16, 0.55, 8.2), mats.concreteWhite);
  canopy.name = 'Admin_HallOfFameCanopy';
  canopy.position.set(5.5, podiumH + 4.35, -31.5);
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  group.add(canopy);

  const canopyFascia = new THREE.Mesh(new THREE.BoxGeometry(16.2, 0.18, 8.4), mats.darkMetal);
  canopyFascia.position.set(5.5, podiumH + 4.02, -31.5);
  group.add(canopyFascia);

  const colGeom = new THREE.CylinderGeometry(0.28, 0.3, 4.1, 10);
  [-1.5, 5.5, 12.5].forEach((cx) => {
    const col = new THREE.Mesh(colGeom, mats.brushedSteel);
    col.position.set(cx, podiumH + 2.05, -34.6);
    col.castShadow = true;
    group.add(col);
  });

  // Clean granite arrival forecourt paving (unverified reflecting pool removed per final verification audit)
  const forecourt = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.14, 6.8), mats.plazaGranite);
  forecourt.name = 'Admin_ArrivalForecourt';
  forecourt.position.set(5.5, 0.07, -39.5);
  forecourt.receiveShadow = true;
  group.add(forecourt);

  // Broad granite entrance steps along north-west wing
  for (let s = 0; s < 4; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.18, 0.45 + (3 - s) * 0.42),
      mats.plazaGranite
    );
    step.position.set(5.5, 0.09 + s * 0.18, -35.8 + s * 0.22);
    step.receiveShadow = true;
    group.add(step);
  }

  // Rooftop mechanical screen & solar array rack
  const hvacScreen = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.2, 7.5), mats.darkMetal);
  hvacScreen.name = 'Admin_RoofMechanical';
  hvacScreen.position.set(1.5, totalH + 2.7, 3.5);
  hvacScreen.castShadow = true;
  group.add(hvacScreen);

  const pvRack = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.16, 4.6), mats.glassCurtain);
  pvRack.position.set(2.0, totalH + 2.2, -9.5);
  pvRack.rotation.x = 0.24;
  pvRack.castShadow = true;
  group.add(pvRack);

  // --- v2 Architectural Refinements (preserving all original massing & IDs) ---
  // Dark anodized roof parapet coping trim wrapping the 12-vertex edge
  const copingGeom = extrudeWorldPolygon(record.polygon, 0.16, totalH + 1.62, ox, oz, -0.04, 8);
  const coping = new THREE.Mesh(copingGeom, mats.darkMetal);
  coping.name = 'Admin_ParapetCopingTrim';
  group.add(coping);

  // Hall of Fame framed double-door glass portal & recessed soffit downlights
  const portalFrame = new THREE.Mesh(new THREE.BoxGeometry(7.2, 3.3, 0.36), mats.darkMetal);
  portalFrame.name = 'Admin_EntrancePortalFrame';
  portalFrame.position.set(5.5, podiumH + 1.65, -28.05);
  group.add(portalFrame);

  const portalGlass = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.95, 0.42), mats.glassInteriorGlow);
  portalGlass.position.set(5.5, podiumH + 1.55, -28.05);
  group.add(portalGlass);

  const doorMullion = new THREE.Mesh(new THREE.BoxGeometry(0.14, 3.0, 0.48), mats.brushedSteel);
  doorMullion.position.set(5.5, podiumH + 1.55, -28.05);
  group.add(doorMullion);

  // Canopy recessed soffit warm downlight discs
  [-1.0, 2.2, 5.5, 8.8, 12.0].forEach((lx) => {
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 10), mats.lampBulb);
    disc.position.set(lx, podiumH + 3.94, -31.8);
    group.add(disc);
  });

  // Low granite planter beds flanking the Hall of Fame reflecting pool
  [-2.6, 13.6].forEach((px, idx) => {
    const curbWall = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.56, 6.2), mats.concreteLight);
    curbWall.name = `Admin_PlazaPlanter_${idx + 1}`;
    curbWall.position.set(px, 0.28, -39.5);
    curbWall.castShadow = true;
    curbWall.receiveShadow = true;
    group.add(curbWall);

    const soil = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.14, 5.8), mats.lawn);
    soil.position.set(px, 0.58, -39.5);
    group.add(soil);
  });

  // Stainless steel handrails flanking main northern entrance steps
  [-0.2, 11.2].forEach((hx) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.8), mats.brushedSteel);
    rail.position.set(hx, 1.05, -35.6);
    rail.rotation.x = 0.26;
    group.add(rail);
  });

  return group;
}

export function AdminBlock({
  parent,
  materials,
  record,
}: {
  parent: THREE.Group | null;
  materials: Sector01MaterialSet | null;
  record: Sector01BuildingRecord;
}) {
  useEffect(() => {
    if (!parent || !materials) return;
    const obj = buildAdminBlock(materials, record);
    parent.add(obj);
    return () => {
      parent.remove(obj);
      obj.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          (child as THREE.Mesh).geometry?.dispose();
        }
      });
    };
  }, [parent, materials, record]);
  return null;
}
