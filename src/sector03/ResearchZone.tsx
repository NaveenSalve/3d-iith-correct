import * as THREE from 'three';
import { buildTiHANMainBuilding } from './TiHANMainBuilding';
import { buildTiHANHangar } from './TiHANHangar';
import { buildTiHANTestTrack } from './TiHANTestTrack';
import { buildTiHANProvingGround } from './TiHANProvingGround';
import { buildTiHANDroneFacilities } from './TiHANDroneFacilities';
import { buildTechnologyResearchPark } from './TechnologyResearchPark';
import type { Sector03Materials } from './sector03Materials';

export interface ResearchZoneGroups {
  tihan: THREE.Group;
  trp: THREE.Group;
}

export function buildResearchZone(mats: Sector03Materials): ResearchZoneGroups {
  const tihan = new THREE.Group();
  tihan.name = 'Sector03_CollectionB_TiHAN_Testbed';
  tihan.add(buildTiHANMainBuilding(mats));
  tihan.add(buildTiHANHangar(mats));
  tihan.add(buildTiHANTestTrack(mats));
  tihan.add(buildTiHANProvingGround(mats));
  tihan.add(buildTiHANDroneFacilities(mats));

  const trp = new THREE.Group();
  trp.name = 'Sector03_CollectionB_TRP';
  trp.add(buildTechnologyResearchPark(mats));

  return { tihan, trp };
}
