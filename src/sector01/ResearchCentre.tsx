import { useEffect } from 'react';
import * as THREE from 'three';
import { Sector01BuildingRecord } from './types';
import { Sector01MaterialSet } from './sector01Materials';
import { extrudeWorldPolygon } from './geometryUtils';

/**
 * Research Centers Complex (RCC) — IITH-AC-005 (PENDING_VERIFICATION for facade details)
 * OSM way/1110938613: 10-vertex faceted footprint (~54.3 m x 72.0 m, 3,103.6 sq.m)
 *
 * Verified in JICA schematic report:
 *  - Ground (4.0 m) + 1F (4.0 m) + 2F (4.5 m) + 3F (4.5 m) + 4F (4.5 m) = 21.5 m above grade
 *  - Fair-faced exposed concrete institutional massing
 *  - Adjacent OSM way/1215695221 ("Road to RCC") aligns with east arrival flank
 *
 * Unverified facade ornament & speculative rooftop solar PV intentionally omitted.
 */
export function buildResearchCentre(
  mats: Sector01MaterialSet,
  record: Sector01BuildingRecord
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'IITH_AC_005_ResearchCentre_PENDING';
  group.userData = {
    buildingId: record.id,
    osmWayId: record.osmWayId,
    name: record.name,
    status: record.status,
  };

  const ox = record.position.x;
  const oz = record.position.z;
  group.position.set(ox, 0, oz);

  const plinthH = 0.5;
  // Verified JICA floor-to-floor heights (above grade): 4.0 + 4.0 + 4.5 + 4.5 + 4.5 = 21.5 m
  const floorHeights = [4.0, 4.0, 4.5, 4.5, 4.5];
  const totalHeight = plinthH + floorHeights.reduce((a, b) => a + b, 0); // 22.0 m

  // Neutral ground apron preserving exact 10-vertex OSM footprint
  const plinthGeom = extrudeWorldPolygon(record.polygon, plinthH, 0, ox, oz, -1.8, 10, 0.04);
  const plinth = new THREE.Mesh(plinthGeom, mats.curb);
  plinth.name = 'ResCtr_NeutralPlinth';
  plinth.receiveShadow = true;
  group.add(plinth);

  // Neutral exposed-concrete spandrel & recessed schematic ribbon glazing using JICA floor heights
  let yCursor = plinthH;
  floorHeights.forEach((fh, lvl) => {
    const spandrelH = 1.45;
    const spandrelGeom = extrudeWorldPolygon(record.polygon, spandrelH, yCursor, ox, oz, 0, 10);
    const spandrel = new THREE.Mesh(spandrelGeom, mats.blockoutNeutral);
    spandrel.name = `ResCtr_Spandrel_L${lvl + 1}`;
    spandrel.castShadow = true;
    spandrel.receiveShadow = true;
    group.add(spandrel);

    const glassGeom = extrudeWorldPolygon(record.polygon, fh - spandrelH, yCursor + spandrelH, ox, oz, 0.45, 8);
    const glass = new THREE.Mesh(glassGeom, mats.windowNeutral);
    glass.name = `ResCtr_SchematicGlazing_L${lvl + 1}`;
    group.add(glass);

    yCursor += fh;
  });

  // Minimal flat roof coping & mechanical core (unverified PV rack removed per final audit)
  const roofGeom = extrudeWorldPolygon(record.polygon, 0.85, totalHeight, ox, oz, -0.2, 10);
  const roof = new THREE.Mesh(roofGeom, mats.blockoutNeutral);
  roof.name = 'ResCtr_RoofBlockout';
  roof.castShadow = true;
  roof.receiveShadow = true;
  group.add(roof);

  const copingGeom = extrudeWorldPolygon(record.polygon, 0.22, totalHeight + 0.85, ox, oz, -0.05, 10);
  const coping = new THREE.Mesh(copingGeom, mats.darkMetal);
  coping.name = 'ResCtr_ParapetCoping';
  group.add(coping);

  const mechBox = new THREE.Mesh(new THREE.BoxGeometry(16, 2.5, 18), mats.concreteDark);
  mechBox.name = 'ResCtr_SchematicMechanical';
  mechBox.position.set(0, totalHeight + 2.1, -4);
  mechBox.castShadow = true;
  group.add(mechBox);

  // Restrained east arrival canopy aligned toward verified OSM 'Road to RCC' (way/1215695221)
  const rccCanopy = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.36, 10.5), mats.concreteDark);
  rccCanopy.name = 'ResCtr_RoadToRCC_EntryCanopy';
  rccCanopy.position.set(27.8, 4.0, 2.5);
  rccCanopy.castShadow = true;
  group.add(rccCanopy);

  [-4.2, 4.2].forEach((cz) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 3.8, 8), mats.darkMetal);
    col.position.set(29.8, 1.9, 2.5 + cz);
    group.add(col);
  });

  return group;
}

export function ResearchCentre({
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
    const obj = buildResearchCentre(materials, record);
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
