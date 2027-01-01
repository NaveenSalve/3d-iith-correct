import * as THREE from 'three';
import { OLD_GIRLS_HOSTELS } from './sector02Data';
import { buildHostelBuilding } from './HostelBuilding';
import type { Sector02MaterialSet } from './sector02Materials';

export function buildOldGirlsHostelCluster(mats: Sector02MaterialSet): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'Cluster_Old_Girls_Hostels_6F';
  for (const rec of OLD_GIRLS_HOSTELS) {
    grp.add(buildHostelBuilding(mats, rec));
  }
  return grp;
}

export function OldGirlsHostelCluster() {
  return null;
}
