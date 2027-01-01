import * as THREE from 'three';
import { SECTOR_03_BUILDINGS } from './sector03Data';
import type { Sector03Materials } from './sector03Materials';

export function buildAmphitheatre(mats: Sector03Materials): THREE.Group {
  const oat = SECTOR_03_BUILDINGS.find((b) => b.id === 'IITH-OSM-1242150846')!;
  const g = new THREE.Group();
  g.name = 'Open_Amphitheatre_OAT_SNCC';
  g.userData = { entityId: oat.id, selectable: true };
  g.position.set(oat.position.x, 0, oat.position.z);

  const outerR = Math.min(oat.dimensions.width, oat.dimensions.depth) / 2; // ~40.4 m

  // Base circular retaining plaza
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(outerR + 0.5, outerR + 1.2, 0.4, 32),
    mats.oatConcrete
  );
  base.position.y = 0.2;
  base.receiveShadow = true;
  base.userData = { entityId: oat.id, selectable: true };
  g.add(base);

  // 7 concentric tiered concrete seating arcs (open on west side facing stage)
  const tiers = 7;
  for (let i = 0; i < tiers; i++) {
    const innerR = 13.5 + i * 3.5;
    const stepR = innerR + 3.45;
    const h = 0.6 + (i + 1) * 0.68;
    const ringShape = new THREE.Shape();
    const startA = -Math.PI * 0.72;
    const endA = Math.PI * 0.72;
    ringShape.absarc(0, 0, stepR, startA, endA, false);
    ringShape.absarc(0, 0, innerR, endA, startA, true);
    ringShape.closePath();

    const stepGeo = new THREE.ExtrudeGeometry(ringShape, { depth: h, bevelEnabled: false, curveSegments: 24 });
    stepGeo.rotateX(-Math.PI / 2);
    const step = new THREE.Mesh(stepGeo, i % 2 === 0 ? mats.oatConcrete : mats.plazaStone);
    step.position.y = 0.25;
    step.castShadow = true;
    step.receiveShadow = true;
    step.userData = { entityId: oat.id, selectable: true };
    g.add(step);
  }

  // Central performance arena floor
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(13.2, 13.2, 0.45, 28),
    mats.oatStage
  );
  floor.position.y = 0.22;
  floor.receiveShadow = true;
  g.add(floor);

  // Raised performance stage on west side + acoustic canopy ribs
  const stage = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.35, 22), mats.oatStage);
  stage.position.set(-14.5, 0.8, 0);
  stage.castShadow = true;
  stage.receiveShadow = true;
  stage.userData = { entityId: oat.id, selectable: true };
  g.add(stage);

  const stageBack = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.2, 20), mats.snccTerracotta);
  stageBack.position.set(-19.2, 3.8, 0);
  stageBack.castShadow = true;
  g.add(stageBack);

  // Stage awning canopy
  const awning = new THREE.Mesh(new THREE.BoxGeometry(11.5, 0.35, 22.5), mats.trpCanopy);
  awning.position.set(-14.6, 7.0, 0);
  awning.rotation.z = -0.06;
  awning.castShadow = true;
  g.add(awning);

  // Outer curved retaining wall segments
  const wallShape = new THREE.Shape();
  wallShape.absarc(0, 0, outerR + 0.6, -Math.PI * 0.72, Math.PI * 0.72, false);
  wallShape.absarc(0, 0, outerR - 0.6, Math.PI * 0.72, -Math.PI * 0.72, true);
  wallShape.closePath();
  const wallGeo = new THREE.ExtrudeGeometry(wallShape, { depth: 5.8, bevelEnabled: false, curveSegments: 24 });
  wallGeo.rotateX(-Math.PI / 2);
  const wall = new THREE.Mesh(wallGeo, mats.snccConcrete);
  wall.position.y = 0.25;
  wall.castShadow = true;
  g.add(wall);

  return g;
}
