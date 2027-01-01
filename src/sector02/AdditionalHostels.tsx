import * as THREE from 'three';
import { ADDITIONAL_AMENITIES, ADDITIONAL_HOSTELS } from './sector02Data';
import { buildHostelBuilding } from './HostelBuilding';
import type { Sector02MaterialSet } from './sector02Materials';

export function buildAdditionalHostels(mats: Sector02MaterialSet): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'Cluster_Additional_Hostels';
  for (const rec of ADDITIONAL_HOSTELS) {
    grp.add(buildHostelBuilding(mats, rec));
  }
  for (const amn of ADDITIONAL_AMENITIES) {
    grp.add(buildHostelBuilding(mats, amn));
  }
  return grp;
}

export function AdditionalHostels() {
  return null;
}
