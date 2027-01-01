import * as THREE from 'three';
import { SECTOR_01_CONTEXT } from '../sector01Data';
import { Sector01MaterialSet } from '../sector01Materials';

export function buildEnvironmentInfrastructure(mats: Sector01MaterialSet): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Sector01_Environment_Infrastructure';

  // Street & plaza luminaire poles with curved horizontal arm brackets
  const lampPts: Array<[number, number]> = [
    [42, 42], [42, 68], [42, 92], [78, 38], [108, 38],
    [12, 30], [-14, 18], [-44, 16], [-78, 18], [-116, 14],
    [22, -28], [22, -68], [22, -120], [22, -180], [22, -230],
    [98, -220], [98, -252], [-162, 10], [116, -40],
  ];
  const poleGeom = new THREE.CylinderGeometry(0.08, 0.12, 5.4, 8);
  const armGeom = new THREE.BoxGeometry(1.15, 0.08, 0.1);
  const headGeom = new THREE.BoxGeometry(0.42, 0.12, 0.24);
  const poles = new THREE.InstancedMesh(poleGeom, mats.lampPole, lampPts.length);
  const arms = new THREE.InstancedMesh(armGeom, mats.lampPole, lampPts.length);
  const bulbs = new THREE.InstancedMesh(headGeom, mats.lampBulb, lampPts.length);
  poles.castShadow = true;

  const dummy = new THREE.Object3D();
  lampPts.forEach(([x, z], i) => {
    dummy.position.set(x, 2.7, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x + 0.52, 5.36, z);
    dummy.updateMatrix();
    arms.setMatrixAt(i, dummy.matrix);

    dummy.position.set(x + 0.96, 5.26, z);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  });
  poles.instanceMatrix.needsUpdate = true;
  arms.instanceMatrix.needsUpdate = true;
  bulbs.instanceMatrix.needsUpdate = true;
  group.add(poles, arms, bulbs);

  // Low illuminated plaza security bollards along the KRC–Admin–DoD pedestrian spine
  const bollardCoords: Array<[number, number]> = [
    [62, 40], [66, 40], [70, 40], [74, 40],
    [102, 40], [106, 40], [110, 40], [114, 40],
    [22, 12], [22, 18], [22, 24], [22, 30],
    [-8, 38], [-12, 38], [-16, 38],
  ];
  const bolGeom = new THREE.CylinderGeometry(0.14, 0.16, 0.92, 10);
  const bolTopGeom = new THREE.CylinderGeometry(0.145, 0.145, 0.1, 10);
  const bols = new THREE.InstancedMesh(bolGeom, mats.darkMetal, bollardCoords.length);
  const bolTops = new THREE.InstancedMesh(bolTopGeom, mats.lampBulb, bollardCoords.length);
  bollardCoords.forEach(([x, z], i) => {
    dummy.position.set(x, 0.46, z);
    dummy.updateMatrix();
    bols.setMatrixAt(i, dummy.matrix);
    dummy.position.set(x, 0.88, z);
    dummy.updateMatrix();
    bolTops.setMatrixAt(i, dummy.matrix);
  });
  bols.instanceMatrix.needsUpdate = true;
  bolTops.instanceMatrix.needsUpdate = true;
  group.add(bols, bolTops);

  // Linear drainage grate strips along plaza edges
  [
    { x: 56, z: 37, w: 68, d: 0.42 },
    { x: -16, z: 32, w: 0.42, d: 46 },
  ].forEach((gr, idx) => {
    const grate = new THREE.Mesh(new THREE.BoxGeometry(gr.w, 0.04, gr.d), mats.darkMetal);
    grate.name = `DrainageGrate_${idx + 1}`;
    grate.position.set(gr.x, 0.1, gr.z);
    group.add(grate);
  });

  // Real OSM POIs: timber-and-steel benches, KRC Food Court pavilion, and wayfinding totems
  for (const poi of SECTOR_01_CONTEXT.pois) {
    if (poi.kind === 'bench') {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.65), mats.woodDeck);
      seat.name = `OSM_Bench_${poi.osmId}`;
      seat.position.set(poi.x, 0.48, poi.z);
      seat.castShadow = true;
      seat.receiveShadow = true;
      group.add(seat);
      [-1.05, 1.05].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.56), mats.darkMetal);
        leg.position.set(poi.x + lx, 0.23, poi.z);
        group.add(leg);
      });
    } else if (poi.kind === 'fast_food' && poi.name.includes('KRC Food Court')) {
      const fcGroup = new THREE.Group();
      fcGroup.name = 'OSM_KRC_FoodCourt_Pavilion';
      fcGroup.position.set(poi.x, 0, poi.z);
      const canopy = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.26, 4.6), mats.concreteWhite);
      canopy.position.y = 3.1;
      canopy.castShadow = true;
      fcGroup.add(canopy);
      [
        [-3.2, -1.9],
        [3.2, -1.9],
        [-3.2, 1.9],
        [3.2, 1.9],
      ].forEach(([cx, cz]) => {
        const p = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 3.1, 8), mats.darkMetal);
        p.position.set(cx, 1.55, cz);
        p.castShadow = true;
        fcGroup.add(p);
      });
      group.add(fcGroup);
    } else if (poi.kind === 'guidepost') {
      const totem = new THREE.Mesh(new THREE.BoxGeometry(0.55, 2.05, 0.16), mats.darkMetal);
      totem.name = `OSM_Wayfinding_${poi.osmId}`;
      totem.position.set(poi.x, 1.02, poi.z);
      totem.castShadow = true;
      group.add(totem);
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.65, 0.18), mats.concreteWhite);
      panel.position.set(poi.x, 1.45, poi.z);
      group.add(panel);
    }
  }

  return group;
}
