import * as THREE from 'three';
import { OLD_HOSTELS, OLD_HOSTEL_AMENITIES } from './sector02Data';
import { buildHostelBuilding } from './HostelBuilding';
import type { Sector02MaterialSet } from './sector02Materials';

export function buildOldHostelCluster(mats: Sector02MaterialSet): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'Cluster_Old_Hostels_6F';
  for (const rec of OLD_HOSTELS) {
    grp.add(buildHostelBuilding(mats, rec));
  }
  for (const amn of OLD_HOSTEL_AMENITIES) {
    grp.add(buildHostelBuilding(mats, amn));
  }
  return grp;
}

export function OldHostelCluster() {
  return null;
}
