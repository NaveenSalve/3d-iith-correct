import { useEffect } from 'react';
import * as THREE from 'three';
import { Sector01BuildingRecord } from './types';
import { Sector01MaterialSet } from './sector01Materials';
import {
  createHyparShellGeometry,
  createParabolicArchBay,
  extrudeWorldPolygon,
  getPolygonEdges,
} from './geometryUtils';

/**
 * Knowledge Resource Centre (KRC) — IITH-AC-002 (VERIFIED architectural spec)
 * References: IITH Brochure 2026 PDF, https://library.iith.ac.in/
 * Key Features:
 *  - Exact 4-vertex square OSM footprint (~61.55 m x 61.22 m, 3,565.3 sq.m)
 *  - G+3 (4 levels), GRIHA-4 rated, relocated March 27, 2024
 *  - Fair-faced exposed concrete parabolic arches on ground-floor colonnade
 *  - Deccan dry-stone masonry cladding wrapping lower podium up to ~11 m
 *  - Performance double-glazed upper curtain-wall reading hall with mullions
 *  - Roof: central square glazed atrium/skylight + 4 hyperbolic paraboloid (hypar) concrete shell roofs
 *  - External grand staircases & accessible ramps
 */
export function buildKnowledgeResourceCentre(
  mats: Sector01MaterialSet,
  record: Sector01BuildingRecord
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'IITH_AC_002_KnowledgeResourceCentre';
  group.userData = {
    buildingId: record.id,
    osmWayId: record.osmWayId,
    name: record.name,
    status: record.status,
  };

  const ox = record.position.x;
  const oz = record.position.z;
  group.position.set(ox, 0, oz);

  const plinthH = 1.05;
  const groundH = 5.4; // Ground parabolic arcade floor height
  const stoneTopY = 11.1; // Published dry-stone cladding height up to ~11 m
  const upperTopY = 18.2; // G+3 parapet edge below hypar shells

  // Grand stepped granite plaza base (+3.8 m perimeter apron)
  const plinthGeom = extrudeWorldPolygon(record.polygon, plinthH, 0, ox, oz, -3.8, 8, 0.08);
  const plinth = new THREE.Mesh(plinthGeom, mats.plazaGranite);
  plinth.name = 'KRC_GranitePlinth';
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Recessed interior double-height glass lobby behind the ground parabolic arcade
  const groundCoreGeom = extrudeWorldPolygon(record.polygon, groundH, plinthH, ox, oz, 3.2, 6);
  const groundCore = new THREE.Mesh(groundCoreGeom, mats.glassInteriorGlow);
  groundCore.name = 'KRC_GroundLobbyGlass';
  groundCore.receiveShadow = true;
  group.add(groundCore);

  // True parabolic exposed concrete arches around all four sides of the OSM square
  const edges = getPolygonEdges(record.polygon, ox, oz);
  edges.forEach((edge, sideIdx) => {
    const numBays = 7;
    const bayW = edge.len / numBays;

    for (let i = 0; i < numBays; i++) {
      // Varied arch widths & heights (dramatic tall central entrance portal arch)
      const isCenter = i === Math.floor(numBays / 2);
      const isFlank = Math.abs(i - Math.floor(numBays / 2)) === 1;
      const archW = isCenter ? bayW * 0.84 : isFlank ? bayW * 0.72 : bayW * 0.62;
      const archH = isCenter ? groundH - 0.55 : isFlank ? groundH - 1.2 : groundH - 1.7;

      const archGeom = createParabolicArchBay(bayW + 0.06, groundH, archW, archH, 1.35, 16);
      const archMesh = new THREE.Mesh(archGeom, mats.concreteLight);
      archMesh.name = `KRC_ParabolicArch_S${sideIdx}_B${i}`;
      const t = (i + 0.5) / numBays;
      archMesh.position.set(
        edge.ax + (edge.bx - edge.ax) * t - edge.nx * 0.68,
        plinthH,
        edge.az + (edge.bz - edge.az) * t - edge.nz * 0.68
      );
      archMesh.rotation.y = edge.angleY;
      archMesh.castShadow = true;
      archMesh.receiveShadow = true;
      group.add(archMesh);

      // Subtle stone reveal pier between arches
      const reveal = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, groundH, 1.55),
        mats.concreteWhite
      );
      reveal.position.set(
        edge.ax + (edge.bx - edge.ax) * (i / numBays) - edge.nx * 0.72,
        plinthH + groundH / 2,
        edge.az + (edge.bz - edge.az) * (i / numBays) - edge.nz * 0.72
      );
      reveal.rotation.y = edge.angleY;
      reveal.castShadow = true;
      group.add(reveal);
    }

    // External grand entrance stairs on South & West faces + accessible side ramps
    if (sideIdx === 0 || sideIdx === 1) {
      const stairCount = 6;
      for (let s = 0; s < stairCount; s++) {
        const stepDepth = 0.48;
        const step = new THREE.Mesh(
          new THREE.BoxGeometry(15.5, 0.175, stepDepth + (stairCount - 1 - s) * stepDepth),
          mats.plazaGranite
        );
        step.position.set(
          edge.mx + edge.nx * (4.15 - s * 0.24),
          0.09 + s * 0.175,
          edge.mz + edge.nz * (4.15 - s * 0.24)
        );
        step.rotation.y = edge.angleY;
        step.receiveShadow = true;
        group.add(step);
      }

      // Accessible gentle ramp flanking entrance stair
      const rampGroup = new THREE.Group();
      rampGroup.position.set(edge.mx + edge.tx * 12.2 + edge.nx * 3.8, 0, edge.mz + edge.tz * 12.2 + edge.nz * 3.8);
      rampGroup.rotation.y = edge.angleY;
      const rampSlab = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.22, 2.2), mats.concreteLight);
      rampSlab.position.set(0, 0.52, 0.0);
      rampSlab.rotation.z = -0.098;
      rampSlab.castShadow = true;
      rampSlab.receiveShadow = true;
      rampGroup.add(rampSlab);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.08, 0.08), mats.brushedSteel);
      rail.position.set(0, 1.45, 1.02);
      rail.rotation.z = -0.098;
      rampGroup.add(rail);
      group.add(rampGroup);
    }
  });

  // Dry-stone masonry podium cladding band (from arcade top ~6.45 m up to ~11.1 m)
  const stoneBandH = stoneTopY - (plinthH + groundH);
  const stoneBandGeom = extrudeWorldPolygon(
    record.polygon,
    stoneBandH,
    plinthH + groundH,
    ox,
    oz,
    -0.12,
    5.5,
    0.05
  );
  const stoneBand = new THREE.Mesh(stoneBandGeom, mats.dryStone);
  stoneBand.name = 'KRC_DryStoneCladding_11m';
  stoneBand.castShadow = true;
  stoneBand.receiveShadow = true;
  group.add(stoneBand);

  // Horizontal recessed glazing strip carved through dry-stone band (reading room band)
  const stoneWinGeom = extrudeWorldPolygon(
    record.polygon,
    1.95,
    plinthH + groundH + 1.35,
    ox,
    oz,
    0.3,
    6
  );
  const stoneWin = new THREE.Mesh(stoneWinGeom, mats.glassCurtain);
  stoneWin.name = 'KRC_StoneBandGlazing';
  group.add(stoneWin);

  // Stone upper cornice ring at 11.1 m
  const corniceGeom = extrudeWorldPolygon(record.polygon, 0.55, stoneTopY, ox, oz, -0.55, 7, 0.04);
  const cornice = new THREE.Mesh(corniceGeom, mats.concreteWhite);
  cornice.name = 'KRC_11mCornice';
  cornice.castShadow = true;
  cornice.receiveShadow = true;
  group.add(cornice);

  // Double-glazed performance curtain wall (levels 2–3 above stone podium)
  const upperH = upperTopY - (stoneTopY + 0.55);
  const glassWallGeom = extrudeWorldPolygon(record.polygon, upperH, stoneTopY + 0.55, ox, oz, 0.85, 6);
  const glassWall = new THREE.Mesh(glassWallGeom, mats.glassCurtain);
  glassWall.name = 'KRC_UpperDoubleGlazedFacade';
  glassWall.castShadow = true;
  glassWall.receiveShadow = true;
  group.add(glassWall);

  // Mid-level horizontal concrete slab ring splitting upper two reading floors
  const midSlabGeom = extrudeWorldPolygon(
    record.polygon,
    0.58,
    stoneTopY + 0.55 + upperH * 0.5,
    ox,
    oz,
    -0.28,
    7
  );
  const midSlab = new THREE.Mesh(midSlabGeom, mats.concreteWhite);
  midSlab.castShadow = true;
  group.add(midSlab);

  // Vertical anodized mullions & external shading fins across double-glazed reading hall
  const finGeom = new THREE.BoxGeometry(0.24, upperH, 0.95);
  edges.forEach((edge) => {
    const finCount = Math.floor(edge.len / 2.8);
    for (let i = 1; i < finCount; i++) {
      const t = i / finCount;
      const fin = new THREE.Mesh(finGeom, mats.darkMetal);
      fin.position.set(
        edge.ax + (edge.bx - edge.ax) * t - edge.nx * 0.32,
        stoneTopY + 0.55 + upperH / 2,
        edge.az + (edge.bz - edge.az) * t - edge.nz * 0.32
      );
      fin.rotation.y = edge.angleY;
      fin.castShadow = true;
      group.add(fin);
    }
  });

  // Upper perimeter roof ring deck / gutter parapet
  const roofRingGeom = extrudeWorldPolygon(record.polygon, 0.8, upperTopY, ox, oz, -0.75, 8, 0.05);
  const roofRing = new THREE.Mesh(roofRingGeom, mats.concreteLight);
  roofRing.name = 'KRC_RoofEaveSlab';
  roofRing.castShadow = true;
  roofRing.receiveShadow = true;
  group.add(roofRing);

  // Roof structure: central square glazed atrium/skylight surrounded by 4 HYPERBOLIC PARABOLOID shell roofs
  const shellBaseY = upperTopY + 2.35;
  const shellSize = 23.2;
  const offset = 15.8;

  const hyparCorners: Array<{ x: number; z: number; rise: number; tx: number; tz: number }> = [
    { x: -offset, z: -offset, rise: 2.85, tx: -0.55, tz: -0.55 }, // NW shell
    { x: offset, z: -offset, rise: -2.85, tx: 0.55, tz: -0.55 },  // NE shell
    { x: -offset, z: offset, rise: -2.85, tx: -0.55, tz: 0.55 },  // SW shell
    { x: offset, z: offset, rise: 2.85, tx: 0.55, tz: 0.55 },     // SE shell
  ];

  hyparCorners.forEach((cfg, idx) => {
    const shellGeom = createHyparShellGeometry(shellSize, shellSize, cfg.rise, 0.72, cfg.tx, cfg.tz, 16);
    const shell = new THREE.Mesh(shellGeom, mats.concreteWhite);
    shell.name = `KRC_HyparShell_Q${idx + 1}`;
    shell.position.set(cfg.x, shellBaseY, cfg.z);
    shell.castShadow = true;
    shell.receiveShadow = true;
    group.add(shell);

    // Clerestory daylight glazing beneath each hypar shell
    const drum = new THREE.Mesh(
      new THREE.BoxGeometry(shellSize * 0.86, 2.2, shellSize * 0.86),
      mats.glassSkylight
    );
    drum.position.set(cfg.x, upperTopY + 1.15, cfg.z);
    group.add(drum);

    // Corner support concrete columns anchoring each shell's low/high vertices
    [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ].forEach(([su, sv]) => {
      const colH = 2.35 + cfg.rise * su * sv + cfg.tx * su + cfg.tz * sv;
      const col = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.36, Math.max(0.8, colH), 10),
        mats.concreteLight
      );
      col.position.set(
        cfg.x + (su * shellSize) / 2.25,
        upperTopY + Math.max(0.8, colH) / 2,
        cfg.z + (sv * shellSize) / 2.25
      );
      col.castShadow = true;
      group.add(col);
    });
  });

  // Central square glazed atrium & skylight roof framing the 4 hypar shells
  const centralFrame = new THREE.Mesh(new THREE.BoxGeometry(14.6, 1.35, 14.6), mats.darkMetal);
  centralFrame.name = 'KRC_CentralSquareAtriumFrame';
  centralFrame.position.set(0, upperTopY + 1.45, 0);
  centralFrame.castShadow = true;
  group.add(centralFrame);

  const skylightGlass = new THREE.Mesh(new THREE.BoxGeometry(13.4, 0.24, 13.4), mats.glassSkylight);
  skylightGlass.name = 'KRC_CentralAtriumSkylight';
  skylightGlass.position.set(0, upperTopY + 2.2, 0);
  group.add(skylightGlass);

  // Diagonal structural skylight mullions
  for (let i = -2; i <= 2; i++) {
    const barX = new THREE.Mesh(new THREE.BoxGeometry(13.5, 0.28, 0.18), mats.darkMetal);
    barX.position.set(0, upperTopY + 2.26, i * 2.6);
    group.add(barX);
    const barZ = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 13.5), mats.darkMetal);
    barZ.position.set(i * 2.6, upperTopY + 2.26, 0);
    group.add(barZ);
  }

  // --- v2 Verified Refinements (IITH Brochure 2026 / Yoshiyuki Kawazoe / GRIHA-4) ---
  // Uniquely angled vertical shading fins across the upper double-glazed reading hall
  const angledFinGeom = new THREE.BoxGeometry(0.16, upperH - 0.1, 1.32);
  edges.forEach((edge, sideIdx) => {
    const count = Math.floor(edge.len / 2.2);
    for (let i = 1; i < count; i++) {
      const t = i / count;
      const fin = new THREE.Mesh(angledFinGeom, i % 4 === 0 ? mats.terracotta : mats.concreteWhite);
      fin.position.set(
        edge.ax + (edge.bx - edge.ax) * t - edge.nx * 0.18,
        stoneTopY + 0.55 + upperH / 2,
        edge.az + (edge.bz - edge.az) * t - edge.nz * 0.18
      );
      // Varied solar-responsive louver twist angle per bay
      fin.rotation.y = edge.angleY + (sideIdx % 2 === 0 ? 0.38 : -0.38) * Math.sin(t * Math.PI);
      fin.castShadow = true;
      group.add(fin);
    }

    // Fine horizontal glass transom lines splitting double-glazed reading floors
    [0.24, 0.74].forEach((frac) => {
      const transom = new THREE.Mesh(
        new THREE.BoxGeometry(edge.len - 1.2, 0.16, 0.42),
        mats.darkMetal
      );
      transom.position.set(
        edge.mx - edge.nx * 0.52,
        stoneTopY + 0.55 + upperH * frac,
        edge.mz - edge.nz * 0.52
      );
      transom.rotation.y = edge.angleY;
      group.add(transom);
    });

    // Ground-floor double-door entrance portal framing beneath main center arch
    const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.3, 0.38), mats.darkMetal);
    doorFrame.name = `KRC_PortalDoor_S${sideIdx}`;
    doorFrame.position.set(edge.mx - edge.nx * 2.8, plinthH + 1.65, edge.mz - edge.nz * 2.8);
    doorFrame.rotation.y = edge.angleY;
    group.add(doorFrame);

    // Subtle dark metal rain gutter edge rim around roof overhang
    const gutter = new THREE.Mesh(
      new THREE.BoxGeometry(edge.len + 1.6, 0.24, 0.36),
      mats.darkMetal
    );
    gutter.position.set(edge.mx + edge.nx * 0.78, upperTopY + 0.85, edge.mz + edge.nz * 0.78);
    gutter.rotation.y = edge.angleY;
    group.add(gutter);
  });

  // Rooftop Solar Photovoltaic Arrays atop the 4 hyperbolic paraboloid shell roofs (published feature)
  hyparCorners.forEach((cfg, idx) => {
    const pvPanel = new THREE.Mesh(
      new THREE.BoxGeometry(10.8, 0.14, 7.6),
      mats.glassCurtain
    );
    pvPanel.name = `KRC_HyparSolarPV_Q${idx + 1}`;
    pvPanel.position.set(cfg.x, shellBaseY + 1.35, cfg.z);
    pvPanel.rotation.x = cfg.z < 0 ? 0.16 : -0.16;
    pvPanel.rotation.z = cfg.x < 0 ? -0.12 : 0.12;
    pvPanel.castShadow = true;
    group.add(pvPanel);

    const pvFrame = new THREE.Mesh(
      new THREE.BoxGeometry(11.1, 0.08, 7.9),
      mats.darkMetal
    );
    pvFrame.position.set(cfg.x, shellBaseY + 1.28, cfg.z);
    pvFrame.rotation.copy(pvPanel.rotation);
    group.add(pvFrame);
  });

  // Adjacent Japanese Garden Courtyard (west-south apron referencing IITH Brochure 2026)
  const jg = new THREE.Group();
  jg.name = 'KRC_JapaneseGardenCourtyard';
  jg.position.set(-41.5, 0.04, 10.5);

  const gravelBed = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.14, 18.0), mats.plazaGranite);
  gravelBed.receiveShadow = true;
  jg.add(gravelBed);

  // Granite border curb
  const jgBorder = new THREE.Mesh(new THREE.BoxGeometry(12.1, 0.24, 18.6), mats.concreteDark);
  jgBorder.position.y = -0.06;
  jg.add(jgBorder);

  // Stepping stone path
  for (let s = 0; s < 6; s++) {
    const stone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.68, 0.72, 0.14, 7),
      mats.graniteRock
    );
    stone.position.set(Math.sin(s * 0.9) * 1.4, 0.1, -6.5 + s * 2.55);
    stone.receiveShadow = true;
    jg.add(stone);
  }

  // Moss mound & sculpted Deccan boulder composition
  const moss = new THREE.Mesh(new THREE.SphereGeometry(2.3, 12, 8), mats.lawn);
  moss.scale.set(1.2, 0.26, 1.5);
  moss.position.set(2.4, 0.06, -3.5);
  jg.add(moss);

  const zenBoulder = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 1), mats.graniteRock);
  zenBoulder.position.set(2.1, 0.7, -3.2);
  zenBoulder.scale.set(1.15, 0.85, 0.92);
  zenBoulder.castShadow = true;
  jg.add(zenBoulder);

  // Minimalist stone lantern (Tōrō silhouette)
  const lanternBase = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 1.15, 6), mats.concreteDark);
  lanternBase.position.set(-2.8, 0.65, 3.8);
  jg.add(lanternBase);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.65, 0.42, 6), mats.concreteLight);
  lanternCap.position.set(-2.8, 1.45, 3.8);
  lanternCap.castShadow = true;
  jg.add(lanternCap);

  group.add(jg);

  return group;
}

export function KnowledgeResourceCentre({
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
    const obj = buildKnowledgeResourceCentre(materials, record);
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
