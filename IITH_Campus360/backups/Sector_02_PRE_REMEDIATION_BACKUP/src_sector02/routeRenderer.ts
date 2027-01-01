import * as THREE from 'three';
import type { RouteResult } from './types';

export interface RouteVisual {
  group: THREE.Group;
  update: (elapsedSec: number) => void;
  dispose: () => void;
}

export function buildRouteVisual(route: RouteResult): RouteVisual {
  const group = new THREE.Group();
  group.name = 'Active_Pedestrian_Route';

  const pts = route.nodes.map((n) => new THREE.Vector3(n.x, 1.35, n.z));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.12);

  const tubeGeom = new THREE.TubeGeometry(curve, Math.max(24, pts.length * 10), 0.72, 8, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: 0xf59e0b,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.7,
    roughness: 0.3,
    metalness: 0.1,
  });
  const tube = new THREE.Mesh(tubeGeom, tubeMat);
  group.add(tube);

  // Crisp glowing beacon at start (teal) and destination (amber-red)
  const startGeom = new THREE.CylinderGeometry(1.8, 2.2, 0.55, 20);
  const startMat = new THREE.MeshStandardMaterial({
    color: 0x10b981,
    emissive: 0x10b981,
    emissiveIntensity: 0.65,
  });
  const startMarker = new THREE.Mesh(startGeom, startMat);
  startMarker.position.set(pts[0].x, 0.6, pts[0].z);
  group.add(startMarker);

  const endGeom = new THREE.ConeGeometry(2.0, 5.2, 16);
  const endMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 0.7,
  });
  const endMarker = new THREE.Mesh(endGeom, endMat);
  const endPt = pts[pts.length - 1];
  endMarker.position.set(endPt.x, 4.6, endPt.z);
  endMarker.rotation.x = Math.PI;
  group.add(endMarker);

  // Animated traveler marker gliding along the A* route
  const runnerGeom = new THREE.SphereGeometry(1.35, 14, 14);
  const runnerMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.1,
  });
  const runner = new THREE.Mesh(runnerGeom, runnerMat);
  group.add(runner);

  const disposables: (THREE.BufferGeometry | THREE.Material)[] = [
    tubeGeom,
    tubeMat,
    startGeom,
    startMat,
    endGeom,
    endMat,
    runnerGeom,
    runnerMat,
  ];

  const speed = Math.max(0.06, Math.min(0.28, 38 / Math.max(80, route.distanceM)));

  return {
    group,
    update: (elapsedSec: number) => {
      const t = (elapsedSec * speed) % 1;
      const pos = curve.getPointAt(t);
      runner.position.set(pos.x, pos.y + 0.9, pos.z);
      endMarker.position.y = 4.6 + Math.sin(elapsedSec * 3.0) * 0.45;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
