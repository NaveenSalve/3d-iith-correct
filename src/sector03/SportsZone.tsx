import * as THREE from 'three';
import { buildSportsCulturalComplex } from './SportsCulturalComplex';
import { buildSwimmingPool } from './SwimmingPool';
import { buildAmphitheatre } from './Amphitheatre';
import { buildAthleticsTrack } from './AthleticsTrack';
import { buildOldSportsGround } from './OldSportsGround';
import type { Sector03Materials } from './sector03Materials';

export interface SportsZoneGroups {
  sportsComplex: THREE.Group;
  sportsGrounds: THREE.Group;
}

export function buildSportsZone(mats: Sector03Materials): SportsZoneGroups {
  const sportsComplex = new THREE.Group();
  sportsComplex.name = 'Sector03_CollectionA_SNCC_Complex';
  sportsComplex.add(buildSportsCulturalComplex(mats));
  sportsComplex.add(buildSwimmingPool(mats));
  sportsComplex.add(buildAmphitheatre(mats));

  const sportsGrounds = new THREE.Group();
  sportsGrounds.name = 'Sector03_CollectionA_Grounds_And_Courts';
  sportsGrounds.add(buildAthleticsTrack(mats));
  sportsGrounds.add(buildOldSportsGround(mats));

  return { sportsComplex, sportsGrounds };
}
