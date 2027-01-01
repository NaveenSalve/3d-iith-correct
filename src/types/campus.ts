export type BuildingCategory =
  | 'Academic'
  | 'Library'
  | 'Hostel'
  | 'Sports'
  | 'Research'
  | 'Dining'
  | 'Admin'
  | 'Residential'
  | 'Gate';

export type BuildingStatus = 'EXISTING' | 'UNDER_CONSTRUCTION' | 'PROPOSED';

export type VerificationStatus =
  | 'OSM_FOOTPRINT_VERIFIED'
  | 'OSM_NODE_REFERENCE'
  | 'VERIFIED_ARCHITECTURAL'
  | 'VERIFIED_OFFICIAL_LISTING'
  | 'PENDING_VERIFICATION';

export type BuildingTypology =
  | 'krc'
  | 'lhc'
  | 'sncc'
  | 'convention'
  | 'admin'
  | 'academic_quad'
  | 'academic_lab'
  | 'design_studio'
  | 'hostel_pod'
  | 'hostel_tower'
  | 'dining'
  | 'pavilion'
  | 'tihan'
  | 'research_park'
  | 'hospital'
  | 'circle_hub'
  | 'tower'
  | 'pool'
  | 'amphitheatre'
  | 'guest_house'
  | 'housing'
  | 'gate';

export interface LocalPoint {
  x: number;
  z: number;
}

export interface CampusBuilding {
  id: string;
  osmId?: number;
  name: string;
  shortName: string;
  category: BuildingCategory;
  zone: string;
  typology: BuildingTypology;
  position: { x: number; y: number; z: number };
  rotationY: number;
  footprint: { width: number; depth: number };
  polygon?: LocalPoint[];
  floors: number;
  height: number;
  status: BuildingStatus;
  verificationStatus: VerificationStatus;
  architecturalStyle: string;
  description: string;
  departments?: string[];
  sourceRef: string;
  entranceNodeId: string;
}

export interface OsmRoad {
  id: string;
  osmId: number;
  name: string;
  highway: string;
  points: LocalPoint[];
}

export interface OsmSportsArea {
  id: string;
  name: string;
  leisure: string;
  sport: string;
  points: LocalPoint[];
  center: LocalPoint;
  bounds: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    width: number;
    depth: number;
    cx: number;
    cz: number;
  };
}

export interface OsmPOI {
  osmId: number;
  name: string;
  lat: number;
  lon: number;
  x: number;
  z: number;
}

export interface OsmCampusGIS {
  metadata: {
    source: string;
    campusWayId: number;
    originLat: number;
    originLon: number;
    areaAcres: number;
    bounds: {
      minX: number;
      maxX: number;
      minZ: number;
      maxZ: number;
      width: number;
      depth: number;
      cx: number;
      cz: number;
    };
  };
  boundary: LocalPoint[];
  roads: OsmRoad[];
  sportsAreas: OsmSportsArea[];
  waterBodies: { id: string; name: string; points: LocalPoint[] }[];
  pois: OsmPOI[];
}

export interface CampusLocation {
  id: string;
  name: string;
  category: BuildingCategory;
  buildingId: string;
  floor: number | null;
  latitude: number | null;
  longitude: number | null;
  position: {
    x: number | null;
    y: number | null;
    z: number | null;
  };
  verificationStatus: VerificationStatus;
  entranceNodeId?: string;
}

export interface WalkNode {
  id: string;
  label: string;
  x: number;
  z: number;
  type: 'gate' | 'junction' | 'spine' | 'entrance' | 'road';
  buildingId?: string;
}

export interface WalkEdge {
  from: string;
  to: string;
  surface: 'covered_spine' | 'paved_walkway' | 'road_sidewalk' | 'plaza';
  accessible: boolean;
}

export interface CampusWalkGraph {
  metadata: {
    name: string;
    originLat: number;
    originLon: number;
    walkingSpeedMps: number;
    verificationStatus: string;
  };
  nodes: WalkNode[];
  edges: WalkEdge[];
}

export interface RouteStep {
  instruction: string;
  distanceM: number;
  nodeId: string;
  surface: string;
}

export interface ComputedRoute {
  fromId: string;
  toId: string;
  fromLabel: string;
  toLabel: string;
  nodeIds: string[];
  points: { x: number; y: number; z: number }[];
  distanceM: number;
  durationSec: number;
  steps: RouteStep[];
}

export type TimeOfDay = 'day' | 'golden' | 'night';

export type CameraPreset =
  | 'aerial'
  | 'topdown'
  | 'ground'
  | 'academic'
  | 'hostels'
  | 'sports'
  | 'research'
  | 'towers';
