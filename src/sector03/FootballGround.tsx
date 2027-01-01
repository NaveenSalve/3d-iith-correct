import * as THREE from 'three';
import { SECTOR_03_SPORTS } from './sector03Data';
import type { Sector03Materials } from './sector03Materials';

export function buildFootballGround(mats: Sector03Materials): THREE.Group {
  const fb = SECTOR_03_SPORTS.find((s) => s.id === 'IITH-OSM-742763408')!;
  const g = new THREE.Group();
  g.name = 'Old_Sports_Football_Ground';
  g.userData = { entityId: fb.id, selectable: true };

  // Exact OSM polygon way/742763408
  const shape = new THREE.Shape();
  fb.footprint.forEach((p, i) => {
    if (i === 0) shape.moveTo(p.x, -p.z);
    else shape.lineTo(p.x, -p.z);
  });
  shape.closePath();
  const turfGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.14, bevelEnabled: false });
  turfGeo.rotateX(-Math.PI / 2);
  const turf = new THREE.Mesh(turfGeo, mats.turfNatural);
  turf.position.y = 0.02;
  turf.receiveShadow = true;
  turf.userData = { entityId: fb.id, selectable: true };
  g.add(turf);

  // Regulation football markings centered inside polygon
  const cx = fb.position.x;
  const cz = fb.position.z;
  const fw = 68;
  const fd = 105;

  const lineRect = (x: number, z: number, w: number, d: number) => {
    const pts = [
      new THREE.Vector3(x - w / 2, 0.2, z - d / 2),
      new THREE.Vector3(x + w / 2, 0.2, z - d / 2),
      new THREE.Vector3(x + w / 2, 0.2, z + d / 2),
      new THREE.Vector3(x - w / 2, 0.2, z + d / 2),
      new THREE.Vector3(x - w / 2, 0.2, z - d / 2),
    ];
    const lm = new THREE.LineBasicMaterial({ color: 0xf4f4f0 });
    lm.name = 'Pitch_Line_Football';
    return new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lm);
  };

  g.add(lineRect(cx, cz, fw, fd));
  // Halfway line
  const halfGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(cx - fw / 2, 0.2, cz),
    new THREE.Vector3(cx + fw / 2, 0.2, cz),
  ]);
  const halfMat = new THREE.LineBasicMaterial({ color: 0xf4f4f0 });
  halfMat.name = 'Pitch_Line_Halfway';
  g.add(new THREE.Line(halfGeo, halfMat));

  // Center circle
  const circlePts: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    circlePts.push(new THREE.Vector3(cx + Math.cos(a) * 9.15, 0.2, cz + Math.sin(a) * 9.15));
  }
  const cMat = new THREE.LineBasicMaterial({ color: 0xf4f4f0 });
  cMat.name = 'Pitch_Center_Circle';
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(circlePts), cMat));

  // Penalty boxes & goalposts at N/S ends
  for (const s of [-1, 1]) {
    g.add(lineRect(cx, cz + s * (fd / 2 - 8.25), 40.3, 16.5));
    const goalPostGeo = new THREE.CylinderGeometry(0.12, 0.12, 2.5, 8);
    for (const gx of [-3.66, 3.66]) {
      const post = new THREE.Mesh(goalPostGeo, mats.courtLine);
      post.position.set(cx + gx, 1.4, cz + s * (fd / 2));
      g.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 7.5, 8), mats.courtLine);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(cx, 2.65, cz + s * (fd / 2));
    g.add(bar);
  }

  return g;
}
