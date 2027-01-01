import buildingsRaw from './data/sector_02_buildings.json';
import contextRaw from './data/sector_02_context.json';
import walkGraphRaw from './data/sector_02_walk_graph.json';
import inventoryRaw from './data/sector_02_building_inventory.json';
import validationRaw from './data/sector_02_geography_validation.json';
import type {
  CameraPreset,
  ResolveEndpointResult,
  Sector02BenchRecord,
  Sector02BuildingRecord,
  Sector02CircleRecord,
  Sector02HcuRecord,
  Sector02PoiRecord,
  Sector02RoadSegment,
  WalkGraphEdge,
  WalkGraphNode,
} from './types';

export const SECTOR_02_META = buildingsRaw.metadata;
export const SECTOR_02_BOUNDS = buildingsRaw.metadata.bounds;

export const SECTOR_02_BUILDINGS: Sector02BuildingRecord[] = (
  buildingsRaw.buildings as unknown as Sector02BuildingRecord[]
).map((b) => ({
  ...b,
  glbFile: `${b.id.toLowerCase()}.glb`,
}));

export const SECTOR_02_HCU: Sector02HcuRecord =
  buildingsRaw.hcu as unknown as Sector02HcuRecord;

export const SECTOR_02_CIRCLE: Sector02CircleRecord =
  buildingsRaw.hostelCircle as unknown as Sector02CircleRecord;

export const SECTOR_02_POIS: Sector02PoiRecord[] =
  buildingsRaw.foodAndServicePois as unknown as Sector02PoiRecord[];

export const POI_ENTRANCE_NODES: Record<string, string> =
  ((buildingsRaw as Record<string, unknown>).poiEntranceNodes as Record<string, string>) ?? {};

export const SECTOR_02_ROADS: Sector02RoadSegment[] =
  contextRaw.roads as unknown as Sector02RoadSegment[];

export const SECTOR_02_BENCHES: Sector02BenchRecord[] =
  contextRaw.benches as unknown as Sector02BenchRecord[];

export const SECTOR_02_WALK_NODES: WalkGraphNode[] =
  walkGraphRaw.nodes as unknown as WalkGraphNode[];

export const SECTOR_02_WALK_EDGES: WalkGraphEdge[] =
  walkGraphRaw.edges as unknown as WalkGraphEdge[];

export const SECTOR_02_INVENTORY = inventoryRaw;
export const SECTOR_02_VALIDATION = validationRaw;

export const NEW_HOSTELS = SECTOR_02_BUILDINGS.filter((b) => b.cluster === 'new_hostels');
export const OLD_HOSTELS = SECTOR_02_BUILDINGS.filter(
  (b) => b.cluster === 'old_hostels' && b.category !== 'Amenity'
);
export const OLD_HOSTEL_AMENITIES = SECTOR_02_BUILDINGS.filter(
  (b) => b.cluster === 'old_hostels' && b.category === 'Amenity'
);
export const OLD_GIRLS_HOSTELS = SECTOR_02_BUILDINGS.filter(
  (b) => b.cluster === 'old_girls_hostels'
);
export const ADDITIONAL_HOSTELS = SECTOR_02_BUILDINGS.filter(
  (b) => b.cluster === 'additional_hostels' && b.category !== 'Amenity'
);
export const ADDITIONAL_AMENITIES = SECTOR_02_BUILDINGS.filter(
  (b) => b.cluster === 'additional_hostels' && b.category === 'Amenity'
);
export const MESS_A = SECTOR_02_BUILDINGS.find((b) => b.id === 'IITH-DIN-MESS-A')!;
export const MESS_B = SECTOR_02_BUILDINGS.find((b) => b.id === 'IITH-DIN-MESS-B')!;
export const NESCAFE_BUILDING = SECTOR_02_BUILDINGS.find((b) => b.id === 'IITH-AMN-NESCAFE')!;
export const OLD_GYM_BUILDING = SECTOR_02_BUILDINGS.find((b) => b.id === 'IITH-AMN-OLD-GYM')!;

export const SECTOR_02_CAMERA_PRESETS: CameraPreset[] = [
  {
    id: 'aerial',
    label: 'Aerial Overview',
    pos: [100, 310, -230],
    target: [105, 8, -640],
  },
  {
    id: 'top',
    label: 'North-Up Plan',
    pos: [100, 740, -648],
    target: [100, 0, -650],
  },
  {
    id: 'new_hostels',
    label: 'New Hostels (GMP)',
    pos: [-195, 78, -605],
    target: [-82, 16, -736],
  },
  {
    id: 'old_hostels',
    label: 'Old Hostels (A–H)',
    pos: [170, 82, -460],
    target: [276, 10, -576],
  },
  {
    id: 'old_girls',
    label: 'Old Girls (I & J)',
    pos: [130, 52, -335],
    target: [216, 10, -414],
  },
  {
    id: 'hostel_circle',
    label: 'Hostel Circle',
    pos: [120, 36, -432],
    target: [182, 3, -497],
  },
  {
    id: 'nescafe',
    label: 'NESCAFÉ (OSM)',
    pos: [305, 28, -412],
    target: [342, 3, -459],
  },
  {
    id: 'mess_a',
    label: 'Mess A',
    pos: [128, 34, -618],
    target: [206, 5, -668],
  },
  {
    id: 'mess_b',
    label: 'Mess B',
    pos: [-176, 34, -562],
    target: [-104, 5, -619],
  },
  {
    id: 'hcu',
    label: 'HCU & Old Gym',
    pos: [292, 34, -522],
    target: [333, 3, -568],
  },
];

export interface SelectableEntitySummary {
  id: string;
  name: string;
  shortName: string;
  category: string;
  clusterLabel: string;
  status: 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'PENDING_VERIFICATION';
  lat: number;
  lon: number;
  x: number;
  z: number;
  floors?: number;
  heightM?: number;
  areaSqM?: number;
  osmId: number | null;
  note: string;
  entranceNodeId?: string;
  sources: string[];
}

export const CLUSTER_LABELS: Record<string, string> = {
  new_hostels: 'New Hostels (GMP)',
  old_hostels: 'Old Hostels (6F)',
  old_girls_hostels: 'Old Girls Hostels (6F)',
  additional_hostels: 'Additional / Staff Hostels',
  mess_a: 'Mess A (Old Hostel Dining)',
  mess_b: 'Mess B (New Hostel Dining)',
  hcu: 'Hostel Coordinating Unit',
  hostel_circle: 'Hostel Circle Transit Hub',
  food_facilities: 'Food & Campus Services',
};

export function findEntitySummary(id: string): SelectableEntitySummary | null {
  const b = SECTOR_02_BUILDINGS.find((item) => item.id === id);
  if (b) {
    return {
      id: b.id,
      name: b.name,
      shortName: b.shortName,
      category: b.category,
      clusterLabel: CLUSTER_LABELS[b.cluster] ?? b.cluster,
      status: b.status,
      lat: b.coordinates.lat,
      lon: b.coordinates.lon,
      x: b.position.x,
      z: b.position.z,
      floors: b.floors,
      heightM: b.heightM,
      areaSqM: b.footprintAreaSqM,
      osmId: b.osmWayId,
      note: b.archNote,
      entranceNodeId: b.entranceNodeId,
      sources: b.sources,
    };
  }
  if (id === SECTOR_02_HCU.id) {
    return {
      id: SECTOR_02_HCU.id,
      name: SECTOR_02_HCU.name,
      shortName: SECTOR_02_HCU.shortName,
      category: SECTOR_02_HCU.category,
      clusterLabel: CLUSTER_LABELS.hcu,
      status: SECTOR_02_HCU.status,
      lat: SECTOR_02_HCU.coordinates.lat,
      lon: SECTOR_02_HCU.coordinates.lon,
      x: SECTOR_02_HCU.position.x,
      z: SECTOR_02_HCU.position.z,
      floors: 1,
      heightM: 4.5,
      osmId: null,
      note: SECTOR_02_HCU.note,
      entranceNodeId: 'S02-ENT-IITH-RES-HCU-001',
      sources: ['https://hostel.iith.ac.in/contact-us/'],
    };
  }
  if (id === SECTOR_02_CIRCLE.id) {
    return {
      id: SECTOR_02_CIRCLE.id,
      name: SECTOR_02_CIRCLE.name,
      shortName: 'Hostel Circle',
      category: 'Transit Roundabout',
      clusterLabel: CLUSTER_LABELS.hostel_circle,
      status: SECTOR_02_CIRCLE.status,
      lat: SECTOR_02_CIRCLE.coordinates.lat,
      lon: SECTOR_02_CIRCLE.coordinates.lon,
      x: SECTOR_02_CIRCLE.position.x,
      z: SECTOR_02_CIRCLE.position.z,
      osmId: SECTOR_02_CIRCLE.osmNodeId,
      note: SECTOR_02_CIRCLE.note,
      entranceNodeId: 'HUB-CIRCLE',
      sources: ['OpenStreetMap node/11728400508'],
    };
  }
  const p = SECTOR_02_POIS.find((item) => item.id === id);
  if (p) {
    return {
      id: p.id,
      name: p.name,
      shortName: p.name,
      category: p.kind.toUpperCase(),
      clusterLabel: CLUSTER_LABELS.food_facilities,
      status: p.status,
      lat: p.coordinates.lat,
      lon: p.coordinates.lon,
      x: p.position.x,
      z: p.position.z,
      osmId: p.osmNodeId,
      note:
        p.note ??
        (p.osmNodeId
          ? `Exact surveyed OpenStreetMap node/${p.osmNodeId}.`
          : 'Schematic kiosk location pending ground-level survey.'),
      entranceNodeId: POI_ENTRANCE_NODES[p.id],
      sources: p.osmNodeId
        ? [`OpenStreetMap node/${p.osmNodeId}`]
        : ['https://hostel.iith.ac.in/facilities/'],
    };
  }
  return null;
}

export function getNavigableDestinations(): { id: string; label: string; group: string }[] {
  return [
    { id: 'HUB-CIRCLE', label: 'Hostel Circle (Transit Hub)', group: 'Hubs' },
    { id: 'S02-ENT-IITH-RES-HCU-001', label: 'HCU Pavilion Office', group: 'Hubs' },
    { id: 'S02-ENT-IITH-AMN-OLD-GYM', label: 'Old Gym (way/742764810)', group: 'Amenities' },
    { id: 'S02-ENT-IITH-AMN-NESCAFE', label: 'NESCAFÉ Coffee Shop (way/743234721)', group: 'Dining' },
    { id: 'S02-ENT-IITH-DIN-MESS-A', label: 'Mess A — Old Hostel Mess', group: 'Dining' },
    { id: 'S02-ENT-IITH-DIN-MESS-B', label: 'Mess B — New Hostel Mess', group: 'Dining' },
    { id: 'HUB-BRIDGE-E', label: 'New Mess – Acads Bridge', group: 'Hubs' },
    ...SECTOR_02_BUILDINGS.filter((b) => b.cluster === 'new_hostels').map((b) => ({
      id: b.entranceNodeId,
      label: `${b.shortName} (New 10F)`,
      group: 'New Hostels',
    })),
    ...SECTOR_02_BUILDINGS.filter(
      (b) => b.cluster === 'old_hostels' && b.category !== 'Amenity'
    ).map((b) => ({
      id: b.entranceNodeId,
      label: `${b.shortName} (Old 6F)`,
      group: 'Old Hostels',
    })),
    ...SECTOR_02_BUILDINGS.filter((b) => b.cluster === 'old_girls_hostels').map((b) => ({
      id: b.entranceNodeId,
      label: `${b.shortName} (Girls 6F)`,
      group: 'Old Girls Hostels',
    })),
    ...SECTOR_02_BUILDINGS.filter(
      (b) => b.category === 'Amenity' && b.id !== 'IITH-AMN-NESCAFE' && b.id !== 'IITH-AMN-OLD-GYM'
    ).map((b) => ({
      id: b.entranceNodeId,
      label: b.shortName,
      group: 'Amenities',
    })),
    { id: 'IITH-POI-WET-CANTEEN', label: 'Wet Canteen (Unverified — No Entrance)', group: 'Pending' },
  ];
}

/**
 * STRICT endpoint resolver — NEVER silently substitutes Hostel Circle or any other fallback!
 */
export function resolveWalkEndpoint(input: string): ResolveEndpointResult {
  if (!input || !input.trim()) {
    return { status: 'INVALID_LOCATION', reason: 'Empty location identifier.' };
  }
  const trimmed = input.trim();

  // Direct walk graph node match
  const direct = SECTOR_02_WALK_NODES.find((n) => n.id === trimmed);
  if (direct) {
    return { status: 'RESOLVED', nodeId: direct.id, label: direct.label };
  }

  // Building match
  const b = SECTOR_02_BUILDINGS.find((item) => item.id === trimmed);
  if (b) {
    const ent = SECTOR_02_WALK_NODES.find((n) => n.id === b.entranceNodeId);
    if (ent) {
      return { status: 'RESOLVED', nodeId: ent.id, label: ent.label };
    }
    return {
      status: 'NO_VALID_ENTRANCE',
      reason: `${b.name} does not have a verified exterior pedestrian entrance node.`,
    };
  }

  // HCU / Hostel Circle IDs
  if (trimmed === SECTOR_02_HCU.id) {
    const ent = SECTOR_02_WALK_NODES.find((n) => n.id === 'S02-ENT-IITH-RES-HCU-001');
    return ent
      ? { status: 'RESOLVED', nodeId: ent.id, label: ent.label }
      : { status: 'NO_VALID_ENTRANCE', reason: 'HCU Pavilion has no mapped entrance node.' };
  }
  if (trimmed === SECTOR_02_CIRCLE.id) {
    return { status: 'RESOLVED', nodeId: 'HUB-CIRCLE', label: 'Hostel Circle' };
  }

  // POI match
  const p = SECTOR_02_POIS.find((item) => item.id === trimmed);
  if (p) {
    if (p.status !== 'VERIFIED' || !POI_ENTRANCE_NODES[p.id]) {
      return {
        status: 'UNVERIFIED_DESTINATION',
        reason: `${p.name} has no verified OSM footprint or exterior entrance node.`,
      };
    }
    const ent = SECTOR_02_WALK_NODES.find((n) => n.id === POI_ENTRANCE_NODES[p.id]);
    if (ent) return { status: 'RESOLVED', nodeId: ent.id, label: p.name };
    return {
      status: 'NO_VALID_ENTRANCE',
      reason: `${p.name} entrance node is missing from the walk graph.`,
    };
  }

  return {
    status: 'INVALID_LOCATION',
    reason: `Location "${trimmed}" is not mapped in Sector 02 (no fallback substituted).`,
  };
}

export function getSuggestedRoutes(): { label: string; from: string; to: string }[] {
  return [
    { label: 'Gargi → Hostel Circle', from: 'S02-ENT-IITH-RES-GIRLS-02', to: 'HUB-CIRCLE' },
    { label: 'Maitreyi → Hostel Circle', from: 'S02-ENT-IITH-RES-GIRLS-01', to: 'HUB-CIRCLE' },
    { label: 'Kautilya → HCU', from: 'S02-ENT-IITH-RES-OLD-05', to: 'S02-ENT-IITH-RES-HCU-001' },
    { label: 'Kautilya → Old Gym', from: 'S02-ENT-IITH-RES-OLD-05', to: 'S02-ENT-IITH-AMN-OLD-GYM' },
    { label: 'Raman → Mess B', from: 'S02-ENT-IITH-RES-NEW-01', to: 'S02-ENT-IITH-DIN-MESS-B' },
    { label: 'Bhaskara → Mess A', from: 'S02-ENT-IITH-RES-OLD-02', to: 'S02-ENT-IITH-DIN-MESS-A' },
    { label: 'Aryabhatta → NESCAFÉ', from: 'S02-ENT-IITH-RES-OLD-01', to: 'S02-ENT-IITH-AMN-NESCAFE' },
  ];
}
