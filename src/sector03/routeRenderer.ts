import * as THREE from 'three';
import type { RouteResult } from './types';

export interface RouteVisual {
  group: THREE.Group;
  dispose: () => void;
}

export function buildSector03RouteVisual(route: RouteResult): RouteVisual {
  const group = new THREE.Group();
  group.name = 'Sector03_Active_Route';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  if (route.points.length >= 2) {
    const curvePts = route.points.map((p) => new THREE.Vector3(p.x, 0.85, p.z));
    const curve = new THREE.CatmullRomCurve3(curvePts, false, 'catmullrom', 0.15);
    const tubeGeo = new THREE.TubeGeometry(curve, Math.max(24, route.points.length * 12), 0.72, 8, false);
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.7,
      roughness: 0.3,
    });
    tubeMat.name = 'Route_Ribbon_Amber';
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    group.add(tube);
    geometries.push(tubeGeo);
    materials.push(tubeMat);

    const startPinGeo = new THREE.ConeGeometry(2.0, 4.8, 12);
    const startMat = new THREE.MeshStandardMaterial({ color: 0x10b981, emissive: 0x059669, emissiveIntensity: 0.5 });
    const startPin = new THREE.Mesh(startPinGeo, startMat);
    startPin.position.set(route.points[0].x, 3.2, route.points[0].z);
    startPin.rotation.x = Math.PI;
    group.add(startPin);
    geometries.push(startPinGeo);
    materials.push(startMat);

    const last = route.points[route.points.length - 1];
    const endPinGeo = new THREE.SphereGeometry(2.1, 14, 14);
    const endMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xb91c1c, emissiveIntensity: 0.6 });
    const endPin = new THREE.Mesh(endPinGeo, endMat);
    endPin.position.set(last.x, 3.0, last.z);
    group.add(endPin);
    geometries.push(endPinGeo);
    materials.push(endMat);
  }

  return {
    group,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
