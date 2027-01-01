import { useEffect } from 'react';
import * as THREE from 'three';
import { Sector01BuildingRecord } from './types';
import { Sector01MaterialSet } from './sector01Materials';
import { extrudeWorldPolygon } from './geometryUtils';

/**
 * Lecture Hall Complex (LHC) — IITH-AC-003 (VERIFIED CCBA Designs architecture)
 * References: https://www.ccba.in/project/indian-institute-of-technology-%28iit%29
 *             https://www.archdaily.com/1027596/lecture-hall-complex-iit-hyderabad-ccba-designs
 * Key Features:
 *  - Exact 37-vertex curved OSM footprint (~191.3 m x 76.3 m, 8,308.6 sq.m envelope)
 *  - 15 auditorium pods arranged along flanking curved north & south wings
 *  - Two-level ~8.84 m (29 ft) open-air central pedestrian spine running E-W
 *  - Sweeping white curved fair-faced RC shear walls & undulating roof spines
 *  - Fluid ramps, sculptural staircases & clerestory skylights
 */
export function buildLectureHallComplex(
  mats: Sector01MaterialSet,
  record: Sector01BuildingRecord
): THREE.Group {
  const group = new THREE.Group();
  group.name = 'IITH_AC_003_LectureHallComplex';
  group.userData = {
    buildingId: record.id,
    osmWayId: record.osmWayId,
    name: record.name,
    status: record.status,
  };

  const ox = record.position.x;
  const oz = record.position.z;
  group.position.set(ox, 0, oz);

  // Exact curved OSM perimeter podium/plaza deck representing the open street floor plane
  const plinthGeom = extrudeWorldPolygon(record.polygon, 0.55, 0, ox, oz, -1.8, 9, 0.05);
  const plinth = new THREE.Mesh(plinthGeom, mats.plazaGranite);
  plinth.name = 'LHC_CurvedPlinth';
  plinth.castShadow = true;
  plinth.receiveShadow = true;
  group.add(plinth);

  // Gentle E-W curve centerline matching the 37-vertex OSM spine from west (-181) to east (+9)
  const spineCenterZ = (worldX: number): number => {
    const t = (worldX + 180) / 190; // 0 (west) -> 1 (east)
    return -35 + Math.sin(t * Math.PI * 1.15) * 14 + t * 8;
  };

  // Continuous paved open-air ~8.8 m central pedestrian street spine ribbon
  const spinePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 26; i++) {
    const wx = -176 + (i / 26) * 182;
    spinePts.push(new THREE.Vector3(wx - ox, 0.62, spineCenterZ(wx) - oz));
  }
  const spineCurve = new THREE.CatmullRomCurve3(spinePts);

  // Sweeping upper roof canopy spline spanning selectively above the central street
  const roofCurvePts = spinePts.map(
    (p, idx) => new THREE.Vector3(p.x, 12.2 + Math.sin((idx / 26) * Math.PI * 3) * 1.65, p.z)
  );
  const roofSpineCurve = new THREE.CatmullRomCurve3(roofCurvePts);

  const spineTube = new THREE.Mesh(
    new THREE.TubeGeometry(roofSpineCurve, 54, 1.05, 8, false),
    mats.concreteWhite
  );
  spineTube.scale.set(1, 0.42, 3.8);
  spineTube.position.y = 7.4;
  spineTube.name = 'LHC_CentralSpineCanopy';
  spineTube.castShadow = true;
  spineTube.receiveShadow = true;
  group.add(spineTube);

  // 15 sculptural auditorium pods / curved RC drums arranged strictly within the real 37-vertex OSM envelope
  const auditoriumSpecs: Array<{
    wx: number;
    wz: number;
    rx: number;
    rz: number;
    h: number;
    rot: number;
    side: 'N' | 'S';
  }> = [
    // Far-West cluster (4 pods)
    { wx: -162, wz: -44, rx: 14.5, rz: 12.5, h: 10.6, rot: 0.22, side: 'S' },
    { wx: -158, wz: -56, rx: 11.5, rz: 9.2, h: 9.6, rot: 0.14, side: 'N' },
    { wx: -141, wz: -31, rx: 12.8, rz: 11.0, h: 10.2, rot: -0.18, side: 'S' },
    { wx: -136, wz: -52, rx: 12.0, rz: 9.8, h: 11.2, rot: 0.1, side: 'N' },
    // West-Central major cluster (4 pods)
    { wx: -112, wz: -10, rx: 14.0, rz: 13.5, h: 11.8, rot: 0.12, side: 'S' },
    { wx: -96, wz: -12, rx: 14.5, rz: 14.0, h: 12.6, rot: -0.08, side: 'S' },
    { wx: -88, wz: -46, rx: 13.8, rz: 12.8, h: 11.5, rot: 0.06, side: 'N' },
    { wx: -70, wz: -48, rx: 13.2, rz: 11.5, h: 12.2, rot: -0.15, side: 'N' },
    // Central-East cluster (4 pods)
    { wx: -56, wz: -5, rx: 13.8, rz: 13.0, h: 12.0, rot: 0.18, side: 'S' },
    { wx: -38, wz: -4, rx: 13.5, rz: 12.0, h: 11.6, rot: -0.1, side: 'S' },
    { wx: -30, wz: -39, rx: 13.0, rz: 11.8, h: 11.8, rot: 0.25, side: 'N' },
    { wx: -16, wz: -44, rx: 12.5, rz: 10.6, h: 10.8, rot: -0.14, side: 'N' },
    // East gateway cluster (3 pods)
    { wx: -16, wz: -18, rx: 12.0, rz: 10.5, h: 11.4, rot: 0.08, side: 'S' },
    { wx: -2, wz: -30, rx: 11.2, rz: 10.2, h: 10.8, rot: -0.22, side: 'N' },
    { wx: 0, wz: -13, rx: 9.8, rz: 7.4, h: 9.8, rot: 0.02, side: 'S' },
  ];

  auditoriumSpecs.forEach((spec, idx) => {
    const podGroup = new THREE.Group();
    podGroup.name = `LHC_Auditorium_${String(idx + 1).padStart(2, '0')}`;
    podGroup.position.set(spec.wx - ox, 0.55, spec.wz - oz);
    podGroup.rotation.y = spec.rot;

    // Ground shaded colonnade recess
    const baseCyl = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1.03, 3.3, 20),
      mats.glassInteriorGlow
    );
    baseCyl.scale.set(spec.rx * 0.88, 1, spec.rz * 0.88);
    baseCyl.position.y = 1.65;
    podGroup.add(baseCyl);

    // Sculptural curved white concrete auditorium shell volume
    const drumShape = new THREE.Shape();
    drumShape.ellipse(0, 0, spec.rx, spec.rz, 0, Math.PI * 2, false, 0);
    const drumGeom = new THREE.ExtrudeGeometry(drumShape, {
      depth: spec.h - 2.6,
      bevelEnabled: true,
      bevelThickness: 0.32,
      bevelSize: 0.25,
      bevelSegments: 2,
      curveSegments: 20,
    });
    drumGeom.rotateX(-Math.PI / 2);
    const drum = new THREE.Mesh(drumGeom, mats.concreteWhite);
    drum.position.y = 2.6;
    drum.castShadow = true;
    drum.receiveShadow = true;
    podGroup.add(drum);

    // Swooping curved concrete shear wall fin slicing outward past auditorium shell
    const shearCurve = new THREE.Shape();
    shearCurve.moveTo(-spec.rx * 1.18, 0);
    shearCurve.quadraticCurveTo(0, spec.h + 2.4, spec.rx * 1.16, spec.h * 0.68);
    shearCurve.lineTo(spec.rx * 1.06, 0);
    shearCurve.closePath();
    const shearGeom = new THREE.ExtrudeGeometry(shearCurve, {
      depth: 0.62,
      bevelEnabled: false,
    });
    shearGeom.translate(0, 0, -0.31);
    const shearWall = new THREE.Mesh(shearGeom, mats.concreteWhite);
    shearWall.position.set(0, 0, spec.side === 'N' ? spec.rz * 0.78 : -spec.rz * 0.78);
    shearWall.castShadow = true;
    shearWall.receiveShadow = true;
    podGroup.add(shearWall);

    // Clerestory skylight ridge for natural daylight
    const skylightBase = new THREE.Mesh(
      new THREE.BoxGeometry(spec.rx * 0.85, 1.15, spec.rz * 0.38),
      mats.glassSkylight
    );
    skylightBase.position.y = spec.h + 0.55;
    podGroup.add(skylightBase);

    const skylightCap = new THREE.Mesh(
      new THREE.BoxGeometry(spec.rx * 0.96, 0.32, spec.rz * 0.52),
      mats.concreteWhite
    );
    skylightCap.position.y = spec.h + 1.18;
    skylightCap.castShadow = true;
    podGroup.add(skylightCap);

    // Dark recessed acoustic window slit wrapping upper curved fascia
    const slit = new THREE.Mesh(
      new THREE.CylinderGeometry(1.01, 1.01, 0.85, 20, 1, true),
      mats.darkMetal
    );
    slit.scale.set(spec.rx, 1, spec.rz);
    slit.position.y = spec.h - 2.15;
    podGroup.add(slit);

    // Exposed concrete piers supporting overhanging auditorium pod over ground walkways
    for (let p = 0; p < 8; p++) {
      const a = (p / 8) * Math.PI * 2;
      const pier = new THREE.Mesh(
        new THREE.CylinderGeometry(0.32, 0.35, 3.0, 10),
        mats.concreteLight
      );
      pier.position.set(Math.cos(a) * spec.rx * 0.9, 1.5, Math.sin(a) * spec.rz * 0.9);
      pier.castShadow = true;
      podGroup.add(pier);
    }

    // v2: Curved fascia rim band & glazed lobby entrance portal facing the open central spine
    const rimRing = new THREE.Mesh(
      new THREE.CylinderGeometry(1.018, 1.018, 0.38, 20, 1, true),
      mats.darkMetal
    );
    rimRing.scale.set(spec.rx, 1, spec.rz);
    rimRing.position.y = spec.h + 0.15;
    podGroup.add(rimRing);

    const doorDirZ = spec.side === 'N' ? 1 : -1;
    const podEntry = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.7, 0.45), mats.darkMetal);
    podEntry.position.set(0, 1.35, doorDirZ * spec.rz * 0.87);
    podGroup.add(podEntry);

    const podGlass = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.35, 0.5), mats.glassInteriorGlow);
    podGlass.position.set(0, 1.35, doorDirZ * spec.rz * 0.87);
    podGroup.add(podGlass);

    group.add(podGroup);
  });

  // Two-level upper walkway bridges & sculptural diagonal staircases inside the open-air ~8.8 m central spine
  for (let i = 0; i < 6; i++) {
    const t = 0.12 + i * 0.15;
    const pt = spineCurve.getPoint(t);
    const tangent = spineCurve.getTangent(t);
    const angle = Math.atan2(tangent.x, tangent.z);

    // Upper bridge deck crossing the 8.8 m central pedestrian street
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.48, 3.6), mats.concreteWhite);
    bridge.position.set(pt.x, 4.95, pt.z);
    bridge.rotation.y = angle;
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    group.add(bridge);

    // Glass/steel balustrade + top brushed steel handrail along bridge
    [-1.7, 1.7].forEach((offsetZ) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(14.5, 0.95, 0.12), mats.glassSkylight);
      rail.position.set(
        pt.x + Math.cos(angle) * offsetZ,
        5.65,
        pt.z - Math.sin(angle) * offsetZ
      );
      rail.rotation.y = angle;
      group.add(rail);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(14.6, 0.08, 0.16), mats.brushedSteel);
      cap.position.set(
        pt.x + Math.cos(angle) * offsetZ,
        6.16,
        pt.z - Math.sin(angle) * offsetZ
      );
      cap.rotation.y = angle;
      group.add(cap);
    });

    // Sculptural ramped staircase connecting level 0 to level 1 inside the spine
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.34, 2.2), mats.concreteLight);
    ramp.position.set(pt.x + 2.5, 2.65, pt.z);
    ramp.rotation.y = angle + Math.PI / 2;
    ramp.rotation.z = i % 2 === 0 ? 0.36 : -0.36;
    ramp.castShadow = true;
    group.add(ramp);

    // Dark anodized ramp edge stringer rail
    const rampRail = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.1, 0.1), mats.brushedSteel);
    rampRail.position.set(pt.x + 2.5, 3.55, pt.z + 0.95);
    rampRail.rotation.y = angle + Math.PI / 2;
    rampRail.rotation.z = i % 2 === 0 ? 0.36 : -0.36;
    group.add(rampRail);
  }

  // Dramatic east gateway curved arch shear portal welcoming pedestrians from KRC / DoD
  const eastPortalPts = [
    new THREE.Vector3(6 - ox, 0.55, -24 - oz),
    new THREE.Vector3(10 - ox, 11.2, -19 - oz),
    new THREE.Vector3(5 - ox, 13.6, -11 - oz),
    new THREE.Vector3(8 - ox, 0.55, -6 - oz),
  ];
  const eastArchCurve = new THREE.CatmullRomCurve3(eastPortalPts);
  const eastArch = new THREE.Mesh(
    new THREE.TubeGeometry(eastArchCurve, 28, 0.85, 10, false),
    mats.concreteWhite
  );
  eastArch.scale.set(0.85, 1, 1.65);
  eastArch.name = 'LHC_EastGatewayShearArch';
  eastArch.castShadow = true;
  group.add(eastArch);

  // Broad east gateway arrival threshold steps facing KRC / central plaza
  for (let s = 0; s < 3; s++) {
    const step = new THREE.Mesh(
      new THREE.BoxGeometry(0.65 + (2 - s) * 0.55, 0.18, 16.5),
      mats.plazaGranite
    );
    step.position.set(11.4 - s * 0.32 - ox, 0.09 + s * 0.18, -14.5 - oz);
    step.receiveShadow = true;
    group.add(step);
  }

  return group;
}

export function LectureHallComplex({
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
    const obj = buildLectureHallComplex(materials, record);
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
