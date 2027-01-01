import rawBuildings from './data/sector_01_buildings.json';
import rawContext from './data/sector_01_context.json';
import {
  Sector01BuildingRecord,
  Sector01BuildingsPayload,
  Sector01ContextPayload,
} from './types';

export const SECTOR_01_DATA = rawBuildings as Sector01BuildingsPayload;
export const SECTOR_01_CONTEXT = rawContext as Sector01ContextPayload;

export const SECTOR_01_BUILDINGS: Sector01BuildingRecord[] = SECTOR_01_DATA.buildings;

export function getSector01Building(id: string): Sector01BuildingRecord {
  const b = SECTOR_01_BUILDINGS.find((item) => item.id === id);
  if (!b) {
    throw new Error(`Sector 01 building not found: ${id}`);
  }
  return b;
}

/** Ground center of Sector 01 for initial camera target (weighted toward the 4-building core around KRC/LHC/DoD/Admin). */
export const SECTOR_01_CORE_CENTER = {
  x: -5,
  y: 6,
  z: 10,
};

/** Full Sector 01 envelope center (includes Research Centre 250 m north of KRC). */
export const SECTOR_01_FULL_CENTER = {
  x: SECTOR_01_DATA.metadata.bounds.centerX,
  y: 8,
  z: SECTOR_01_DATA.metadata.bounds.centerZ,
};

export const SECTOR_01_CAMERA_PRESETS: Record<
  string,
  { pos: [number, number, number]; target: [number, number, number]; label: string }
> = {
  aerial: {
    pos: [175, 118, 225],
    target: [-8, 7, 4],
    label: 'Aerial',
  },
  topdown: {
    pos: [SECTOR_01_FULL_CENTER.x, 540, SECTOR_01_FULL_CENTER.z + 18],
    target: [SECTOR_01_FULL_CENTER.x, 0, SECTOR_01_FULL_CENTER.z],
    label: 'Top-Down',
  },
  front: {
    pos: [40, 26, 152],
    target: [32, 9, 8],
    label: 'Front',
  },
  ground: {
    pos: [40, 2.6, 56],
    target: [76, 9.5, 4],
    label: 'Ground',
  },
  rear: {
    pos: [22, 34, -148],
    target: [18, 9, -8],
    label: 'Rear',
  },
  side: {
    pos: [-242, 42, 22],
    target: [-32, 8, 8],
    label: 'Side',
  },
};
