import buildingsRaw from './data/sector_03_buildings.json';
import sportsRaw from './data/sector_03_sports_facilities.json';
import researchRaw from './data/sector_03_research_facilities.json';
import locationsRaw from './data/sector_03_locations.json';
import roadsRaw from './data/sector_03_roads.json';
import walkGraphRaw from './data/sector_03_walk_graph.json';
import geoValRaw from './data/sector_03_geography_validation.json';
import type {
  CameraPreset,
  RouteResolutionStatus,
  Sector03Building,
  Sector03Location,
  Sector03ResearchFacility,
  Sector03RoadPolyline,
  Sector03SportsFacility,
  TiHANTrackWay,
  WalkEdge,
  WalkNode,
} from './types';

export const SECTOR_03_META = {
  title: 'Sector 03 — Sports, Recreation & Research',
  originText: '17.5923° N, 78.1237° E · ENU datum (S01/S02 untouched)',
  geoValidation: geoValRaw,
} as const;

export const SECTOR_03_BUILDINGS = buildingsRaw.buildings as Sector03Building[];
export const SECTOR_03_SPORTS = sportsRaw.facilities as Sector03SportsFacility[];
export const SECTOR_03_RESEARCH = researchRaw.facilities as Sector03ResearchFacility[];
export const SECTOR_03_TIHAN_WAYS = researchRaw.tihanWays as TiHANTrackWay[];
export const SECTOR_03_LOCATIONS = locationsRaw.locations as Sector03Location[];
export const SECTOR_03_PUBLIC_ROADS = roadsRaw.publicRoads as Sector03RoadPolyline[];
export const SECTOR_03_WALK_NODES = walkGraphRaw.nodes as WalkNode[];
export const SECTOR_03_WALK_EDGES = walkGraphRaw.edges as WalkEdge[];

export const SECTOR_03_CAMERA_PRESETS: CameraPreset[] = [
  { id: 'overview', label: 'All Subzones', position: [140, 560, 620], target: [80, 0, -520] },
  { id: 'sncc', label: 'SNCC Complex', position: [-145, 110, -830], target: [20, 4, -1080] },
  { id: 'pool', label: 'Swimming Pool', position: [115, 42, -1165], target: [36, 1, -1134] },
  { id: 'oat', label: 'Amphitheatre', position: [165, 58, -945], target: [121, 2, -1053] },
  { id: 'track', label: '400m Track', position: [315, 92, -965], target: [223, 0, -1105] },
  { id: 'tihan', label: 'TiHAN Proving', position: [560, 145, -940], target: [350, 4, -1140] },
  { id: 'old_sports', label: 'Old Sports', position: [560, 125, -310], target: [485, 0, -515] },
  { id: 'trp', label: 'TRP Research', position: [-255, 76, 515], target: [-392, 10, 366] },
];

export interface EntitySummary {
  id: string;
  name: string;
  category: string;
  subzone: string;
  verificationStatus: string;
  osmId: string | null;
  areaM2?: number;
  notes: string;
  source: string;
  restricted?: boolean;
  position: { x: number; y: number; z: number };
}

export function findSector03Entity(id: string | null): EntitySummary | null {
  if (!id) return null;
  const b = SECTOR_03_BUILDINGS.find((x) => x.id === id);
  if (b) {
    return {
      id: b.id,
      name: b.name,
      category: b.category,
      subzone: b.subzone,
      verificationStatus: b.verificationStatus,
      osmId: b.osmId,
      areaM2: b.areaM2,
      notes: b.notes,
      source: b.source,
      restricted: b.restricted,
      position: b.position,
    };
  }
  const s = SECTOR_03_SPORTS.find((x) => x.id === id);
  if (s) {
    return {
      id: s.id,
      name: s.name,
      category: s.sport,
      subzone: s.subzone,
      verificationStatus: s.verificationStatus,
      osmId: s.osmId,
      areaM2: s.areaM2,
      notes: s.notes,
      source: s.source,
      restricted: false,
      position: s.position,
    };
  }
  const r = SECTOR_03_RESEARCH.find((x) => x.id === id);
  if (r) {
    return {
      id: r.id,
      name: r.name,
      category: r.type,
      subzone: r.subzone,
      verificationStatus: r.verificationStatus,
      osmId: null,
      notes: r.notes || r.source,
      source: r.source,
      restricted: r.restricted,
      position: r.position,
    };
  }
  return null;
}

export interface EndpointResolution {
  status: RouteResolutionStatus;
  nodeId: string | null;
  label: string;
  message?: string;
}

export function resolveSector03Endpoint(idOrName: string): EndpointResolution {
  const q = idOrName.trim();
  const byNode = SECTOR_03_WALK_NODES.find((n) => n.id === q);
  if (byNode) {
    return { status: 'RESOLVED', nodeId: byNode.id, label: byNode.name };
  }
  const loc = SECTOR_03_LOCATIONS.find(
    (l) => l.id === q || l.name.toLowerCase() === q.toLowerCase() || l.shortName.toLowerCase() === q.toLowerCase()
  );
  if (!loc) {
    return {
      status: 'INVALID_LOCATION',
      nodeId: null,
      label: q,
      message: `Location "${q}" is not mapped in Sector 03 public routing (no fallback substituted).`,
    };
  }
  if (loc.restricted) {
    return {
      status: 'RESTRICTED_ZONE',
      nodeId: null,
      label: loc.name,
      message: `${loc.name} is inside a restricted TiHAN operational testbed; route to the TiHAN Public Entry Gate instead.`,
    };
  }
  if (!loc.entranceNodeId) {
    return {
      status: 'UNVERIFIED_DESTINATION',
      nodeId: null,
      label: loc.name,
      message: `${loc.name} has no verified public pedestrian entrance node.`,
    };
  }
  return { status: 'RESOLVED', nodeId: loc.entranceNodeId, label: loc.shortName };
}

export function getNavigableSector03Destinations(): Array<{ id: string; label: string; restricted?: boolean }> {
  return [
    { id: 'S03-ENT-SNCC-SOUTH', label: 'SNCC Main South Entrance' },
    { id: 'S03-ENT-POOL', label: 'Swimming Pool Deck' },
    { id: 'S03-ENT-OAT', label: 'Open Amphitheatre (OAT)' },
    { id: 'S03-ENT-TRACK', label: '400m Athletics Track' },
    { id: 'S03-ENT-OLD-SPORTS', label: 'Old Sports Ground (Football/Cricket)' },
    { id: 'S03-ENT-COURTS', label: 'Outdoor Courts (Tennis/Basket/Volley)' },
    { id: 'S03-ENT-TIHAN-GATE', label: 'TiHAN Public Entry Gate' },
    { id: 'S03-TIHAN-SOUTH-RD', label: 'Main Campus Road (TiHAN Turnoff)' },
    { id: 'S03-ENT-TRP-EAST', label: 'TRP Verified Research Entrance' },
    { id: 'IITH-S03-TIHAN-TRACK', label: 'TiHAN Test Track (Restricted)', restricted: true },
  ];
}
