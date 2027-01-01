import * as THREE from 'three';
import { buildNewHostelCluster } from './NewHostelCluster';
import { buildOldHostelCluster } from './OldHostelCluster';
import { buildOldGirlsHostelCluster } from './OldGirlsHostelCluster';
import { buildAdditionalHostels } from './AdditionalHostels';
import { buildMessA } from './MessA';
import { buildMessB } from './MessB';
import { buildHCUPavilion } from './HCUPavilion';
import { buildHostelCircle } from './HostelCircle';
import { buildWetCanteen } from './WetCanteen';
import { buildNescafe } from './Nescafe';
import type { Sector02MaterialSet } from './sector02Materials';

export interface ResidentialZoneGroups {
  root: THREE.Group;
  newHostels: THREE.Group;
  oldHostels: THREE.Group;
  oldGirlsHostels: THREE.Group;
  additionalHostels: THREE.Group;
  messAndHcu: THREE.Group;
  hostelCircle: THREE.Group;
  foodFacilities: THREE.Group;
}

export function buildResidentialZone(mats: Sector02MaterialSet): ResidentialZoneGroups {
  const root = new THREE.Group();
  root.name = 'IITH_Sector_02_Residential_Zone';

  const newHostels = buildNewHostelCluster(mats);
  const oldHostels = buildOldHostelCluster(mats);
  const oldGirlsHostels = buildOldGirlsHostelCluster(mats);
  const additionalHostels = buildAdditionalHostels(mats);

  const messAndHcu = new THREE.Group();
  messAndHcu.name = 'Cluster_Mess_And_HCU';
  messAndHcu.add(buildMessA(mats), buildMessB(mats), buildHCUPavilion(mats));

  const hostelCircle = buildHostelCircle(mats);

  const foodFacilities = new THREE.Group();
  foodFacilities.name = 'Cluster_Food_Facilities';
  foodFacilities.add(buildWetCanteen(mats), buildNescafe(mats));

  root.add(
    newHostels,
    oldHostels,
    oldGirlsHostels,
    additionalHostels,
    messAndHcu,
    hostelCircle,
    foodFacilities
  );

  return {
    root,
    newHostels,
    oldHostels,
    oldGirlsHostels,
    additionalHostels,
    messAndHcu,
    hostelCircle,
    foodFacilities,
  };
}

export function ResidentialZone() {
  return null;
}
