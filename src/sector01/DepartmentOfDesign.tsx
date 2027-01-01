import { useEffect } from 'react';
import * as THREE from 'three';
import { Sector01BuildingRecord } from './types';
import { Sector01MaterialSet } from './sector01Materials';
import { extrudeWorldPolygon, getPolygonEdges } from './geometryUtils';

/**
 * Department of Design (DoD) — IITH-AC-004 (PARTIALLY_VERIFIED)
 * OSM way/1252801129: 7-vertex stepped L-plan (~95.4 m x 50.8 m, building:levels=4)
 * Official reference: https://design.iith.ac.in/about/facilities/
 */
export function buildDepartmentOfDesign(
  mats: Sector01MaterialSet,
  record: Sector01BuildingRecord
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'IITH_AC_004_DepartmentOfDesign';
  group.userData = {
    buildingId: record.id,
    osmWayId: record.osmWayId,
    name: record.name,
    status: record.status,
  };

  const ox = record.position.x;
  const oz = record.position.z;
  group.position.set(ox, 0, oz);

  const plinthH = 0.65;
  const floors = 4; // Verified via OSM tag building:levels=4
  const floorH = (record.heightM - plinthH) / floors;

  // Raised concrete & granite perimeter terrace base
  const plinthGeom = extrudeWorldPolygon(record.polygon, plinthH, 0, ox, oz, -2.5, 8, 0.05);
  const plinth = new THREE.Mesh(plinthGeom, mats.plazaGranite);
  plinth.name = 'DoD_PlinthTerrace';
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  const edges = getPolygonEdges(record.polygon, ox, oz);

  // Clean Indo-Japanese horizontal slab stacking with recessed studio curtain walls
  for (let lvl = 0; lvl < floors; lvl++) {
    const y0 = plinthH + lvl * floorH;
    // Deep horizontal floor slab overhang for solar shading
    const slabGeom = extrudeWorldPolygon(
      record.polygon,
      0.56,
      y0 + floorH - 0.56,
      ox,
      oz,
      lvl === 3 ? -0.95 : -0.45,
      8,
      0.04
    );
    const slab = new THREE.Mesh(slabGeom, mats.concreteLight);
    slab.name = `DoD_FloorSlab_L${lvl + 1}`;
    slab.castShadow = true;
    slab.receiveShadow = true;
    group.add(slab);

    // Recessed studio glass bay
    const wallGeom = extrudeWorldPolygon(
      record.polygon,
      floorH - 0.56,
      y0,
      ox,
      oz,
      lvl === 0 ? 1.05 : 0.75,
      6
    );
    const wall = new THREE.Mesh(wallGeom, lvl === 0 ? mats.glassInteriorGlow : mats.glassCurtain);
    wall.name = `DoD_StudioGlazing_L${lvl + 1}`;
    wall.receiveShadow = true;
    group.add(wall);
  }

  // Rhythmic vertical terracotta & dark anodized sunshade louvers along upper 3 design studio floors
  const louverGeom = new THREE.BoxGeometry(0.18, floorH * 3 - 0.56, 0.92);
  edges.forEach((edge, idx) => {
    if (edge.len < 8) return;
    const step = idx % 2 === 0 ? 2.6 : 3.2;
    const count = Math.floor(edge.len / step);
    for (let i = 1; i < count; i++) {
      const t = i / count;
      // Verified palette: neutral white/exposed concrete & dark metal (unverified terracotta removed)
      const louver = new THREE.Mesh(louverGeom, i % 3 === 0 ? mats.darkMetal : mats.concreteWhite);
      louver.position.set(
        edge.ax + (edge.bx - edge.ax) * t - edge.nx * 0.16,
        plinthH + floorH + (floorH * 3 - 0.56) / 2,
        edge.az + (edge.bz - edge.az) * t - edge.nz * 0.16
      );
      louver.rotation.y = edge.angleY;
      louver.castShadow = true;
      group.add(louver);
    }
  });

  // Ground-floor open walkway columns around L-wing
  const colGeom = new THREE.BoxGeometry(0.52, floorH - 0.56, 0.52);
  edges.forEach((edge) => {
    const count = Math.max(2, Math.floor(edge.len / 6.5));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      const col = new THREE.Mesh(colGeom, mats.concreteWhite);
      col.position.set(
        edge.ax + (edge.bx - edge.ax) * t - edge.nx * 0.25,
        plinthH + (floorH - 0.56) / 2,
        edge.az + (edge.bz - edge.az) * t - edge.nz * 0.25
      );
      col.rotation.y = edge.angleY;
      col.castShadow = true;
      group.add(col);
    }
  });

  // Landscaped outdoor collaboration terrace deck at the stepped northeast L-elbow
  const terraceDeck = new THREE.Mesh(new THREE.BoxGeometry(22, 0.36, 13), mats.woodDeck);
  terraceDeck.name = 'DoD_CourtyardTerraceDeck';
  terraceDeck.position.set(16.5, plinthH + 0.18, -14.5);
  terraceDeck.receiveShadow = true;
  group.add(terraceDeck);

  const terracePlanter = new THREE.Mesh(new THREE.BoxGeometry(9, 0.55, 4.2), mats.lawn);
  terracePlanter.position.set(16.5, plinthH + 0.52, -16.5);
  group.add(terracePlanter);

  // External sculptural circulation staircase rising cleanly up the north face
  const stairGroup = new THREE.Group();
  stairGroup.name = 'DoD_SculpturalExteriorStair';
  stairGroup.position.set(-18, plinthH, -19.2);
  for (let f = 0; f < 3; f++) {
    const flight = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.36, 2.3), mats.concreteWhite);
    flight.position.set(f % 2 === 0 ? 0 : 0.4, f * floorH + floorH * 0.5, f % 2 === 0 ? 0 : -2.4);
    flight.rotation.z = f % 2 === 0 ? 0.36 : -0.36;
    flight.castShadow = true;
    stairGroup.add(flight);

    const landing = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.32, 4.8), mats.concreteLight);
    landing.position.set(f % 2 === 0 ? 4.8 : -4.8, (f + 1) * floorH, -1.2);
    landing.castShadow = true;
    stairGroup.add(landing);
  }
  group.add(stairGroup);

  // North-light sawtooth clerestory roof monitors over main west studio bar
  for (let i = 0; i < 4; i++) {
    const mx = -42 + i * 16.5;
    const monitor = new THREE.Mesh(new THREE.BoxGeometry(11.5, 2.1, 22), mats.concreteWhite);
    monitor.name = `DoD_NorthLightMonitor_${i + 1}`;
    monitor.position.set(mx, record.heightM + 1.0, 5.5);
    monitor.rotation.z = -0.18;
    monitor.castShadow = true;
    group.add(monitor);

    const northGlass = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.85, 21.4), mats.glassSkylight);
    northGlass.position.set(mx + 5.7, record.heightM + 1.25, 5.5);
    group.add(northGlass);

    // Mullion ribs across north-light glazing
    [-7, -2.3, 2.3, 7].forEach((mz) => {
      const mBar = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.88, 0.14), mats.darkMetal);
      mBar.position.set(mx + 5.7, record.heightM + 1.25, 5.5 + mz);
      group.add(mBar);
    });
  }

  // --- v2 Architectural Refinements (preserving 7-vertex L-plan & 4 levels) ---
  // Brushed steel balustrade framing the courtyard timber terrace deck
  const terraceRailN = new THREE.Mesh(new THREE.BoxGeometry(22.0, 0.9, 0.12), mats.glassSkylight);
  terraceRailN.position.set(16.5, plinthH + 0.82, -20.9);
  group.add(terraceRailN);
  const terraceRailCap = new THREE.Mesh(new THREE.BoxGeometry(22.1, 0.08, 0.16), mats.brushedSteel);
  terraceRailCap.position.set(16.5, plinthH + 1.3, -20.9);
  group.add(terraceRailCap);

  // Dark anodized studio entrance door portal facing north plaza
  const dodEntryFrame = new THREE.Mesh(new THREE.BoxGeometry(8.2, 3.05, 0.42), mats.darkMetal);
  dodEntryFrame.name = 'DoD_MainStudioEntry';
  dodEntryFrame.position.set(-18, plinthH + 1.52, -16.8);
  group.add(dodEntryFrame);
  const dodEntryGlass = new THREE.Mesh(new THREE.BoxGeometry(7.4, 2.65, 0.48), mats.glassInteriorGlow);
  dodEntryGlass.position.set(-18, plinthH + 1.48, -16.8);
  group.add(dodEntryGlass);

  // Handrail along exterior sculptural stair flights
  const stairRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.0, 5.2), mats.brushedSteel);
  stairRail.position.set(-18, plinthH + floorH * 1.6, -19.2);
  group.add(stairRail);

  // Rooftop photovoltaic solar rack on east studio flat roof zone
  const dodSolar = new THREE.Mesh(new THREE.BoxGeometry(14, 0.14, 5.5), mats.glassCurtain);
  dodSolar.name = 'DoD_RoofSolarPV';
  dodSolar.position.set(19, record.heightM + 0.68, 9.5);
  dodSolar.rotation.x = 0.22;
  dodSolar.castShadow = true;
  group.add(dodSolar);

  return group;
}

export function DepartmentOfDesign({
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
    const obj = buildDepartmentOfDesign(materials, record);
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
