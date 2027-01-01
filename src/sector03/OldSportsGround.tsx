import * as THREE from 'three';
import { SECTOR_03_SPORTS } from './sector03Data';
import { buildFootballGround } from './FootballGround';
import { buildCricketGround } from './CricketGround';
import { buildOutdoorCourts } from './OutdoorCourts';
import type { Sector03Materials } from './sector03Materials';

export function buildOldSportsGround(mats: Sector03Materials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Old_Sports_Ground_Cluster';

  // Football + shared-use cricket pitch overlay
  g.add(buildFootballGround(mats));
  g.add(buildCricketGround(mats));

  // Real OSM Hockey Ground way/742763409
  const hockey = SECTOR_03_SPORTS.find((s) => s.id === 'IITH-OSM-742763409')!;
  const hg = new THREE.Group();
  hg.name = 'Old_Sports_Hockey_Ground';
  hg.userData = { entityId: hockey.id, selectable: true };

  const hShape = new THREE.Shape();
  hockey.footprint.forEach((p, i) => {
    if (i === 0) hShape.moveTo(p.x, -p.z);
    else hShape.lineTo(p.x, -p.z);
  });
  hShape.closePath();
  const hGeo = new THREE.ExtrudeGeometry(hShape, { depth: 0.14, bevelEnabled: false });
  hGeo.rotateX(-Math.PI / 2);
  const hMesh = new THREE.Mesh(hGeo, mats.turfHockey);
  hMesh.position.y = 0.02;
  hMesh.receiveShadow = true;
  hMesh.userData = { entityId: hockey.id, selectable: true };
  hg.add(hMesh);

  // Hockey field perimeter markings
  const hw = 55;
  const hd = 91.4;
  const hx = hockey.position.x;
  const hz = hockey.position.z;
  const hPts = [
    new THREE.Vector3(hx - hw / 2, 0.2, hz - hd / 2),
    new THREE.Vector3(hx + hw / 2, 0.2, hz - hd / 2),
    new THREE.Vector3(hx + hw / 2, 0.2, hz + hd / 2),
    new THREE.Vector3(hx - hw / 2, 0.2, hz + hd / 2),
    new THREE.Vector3(hx - hw / 2, 0.2, hz - hd / 2),
  ];
  const hLineMat = new THREE.LineBasicMaterial({ color: 0xf4f4f0 });
  hLineMat.name = 'Pitch_Line_Hockey';
  hg.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(hPts), hLineMat));
  g.add(hg);

  // Four stadium floodlight masts around the combined sports grounds
  const mastCoords: Array<[number, number]> = [
    [408, -622],
    [582, -616],
    [408, -472],
    [584, -472],
  ];
  for (const [mx, mz] of mastCoords) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 18.0, 8), mats.brushedSteel);
    pole.position.set(mx, 9.0, mz);
    pole.castShadow = true;
    g.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 0.6), mats.lampGlow);
    head.position.set(mx, 18.2, mz);
    g.add(head);
  }

  // Adjacent surveyed outdoor courts
  g.add(buildOutdoorCourts(mats));

  return g;
}
