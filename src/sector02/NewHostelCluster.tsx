import * as THREE from 'three';
import { NEW_HOSTELS } from './sector02Data';
import { buildHostelBuilding } from './HostelBuilding';
import type { Sector02MaterialSet } from './sector02Materials';

export function buildNewHostelCluster(mats: Sector02MaterialSet): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'Cluster_New_Hostels_GMP_10F';
  for (const rec of NEW_HOSTELS) {
    grp.add(buildHostelBuilding(mats, rec));
  }
  // Low covered branch-walkway links tying leaf-cluster courtyards visually
  const links: [number, number, number, number][] = [
    [-35.2, -793.8, -83.8, -789.5],
    [-20.7, -743.1, -74.8, -725.7],
    [-74.8, -725.7, -118.9, -741.4],
    [-110.1, -687.6, -158.3, -696.5],
  ];
  for (const [x1, z1, x2, z2] of links) {
    const dx = x2 - x1;
    const dz = z2 - z1;
    const len = Math.hypot(dx, dz) * 0.42;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(len, 0.25, 3.2),
      mats.gmpCorridorSlab
    );
    roof.position.set((x1 + x2) / 2, 3.4, (z1 + z2) / 2);
    roof.rotation.y = -Math.atan2(dz, dx);
    roof.castShadow = true;
    roof.receiveShadow = true;
    grp.add(roof);
  }
  return grp;
}

export function NewHostelCluster() {
  return null;
}
