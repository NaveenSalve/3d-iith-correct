export type VerificationStatus =
  | 'VERIFIED'
  | 'PARTIALLY_VERIFIED'
  | 'PENDING_VERIFICATION';

export type Sector02Cluster =
  | 'new_hostels'
  | 'old_hostels'
  | 'old_girls_hostels'
  | 'additional_hostels'
  | 'mess_a'
  | 'mess_b'
  | 'hcu'
  | 'hostel_circle'
  | 'food_facilities';

export interface LocalPoint2D {
  x: number;
  z: number;
}

export interface Sector02BuildingRecord {
  id: string;
  osmWayId: number | null;
  osmName: string | null;
  name: string;
  shortName: string;
  category: string;
  cluster: Sector02Cluster;
  status: VerificationStatus;
  coordinates: {
    lat: number;
    lon: number;
  };
  position: {
    x: number;
    y: number;
    z: number;
  };
  bbox: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    widthM: number;
    depthM: number;
  };
  footprintAreaSqM: number;
  floors: number;
  heightM: number;
  polygon: LocalPoint2D[];
  archNote: string;
  entranceNodeId: string;
  sources: string[];
  glbFile?: string;
}

export interface Sector02HcuRecord {
  id: string;
  name: string;
  shortName: string;
  category: string;
  cluster: 'hcu';
  position: { x: number; y: number; z: number };
  coordinates: { lat: number; lon: number };
  status: VerificationStatus;
  note: string;
}

export interface Sector02CircleRecord {
  id: string;
  name: string;
  osmNodeId: number;
  position: { x: number; y: number; z: number };
  coordinates: { lat: number; lon: number };
  radiusM: number;
  status: VerificationStatus;
  note: string;
}

export interface Sector02PoiRecord {
  id: string;
  name: string;
  kind: string;
  osmNodeId: number | null;
  pos: LocalPoint2D;
  position: { x: number; y: number; z: number };
  coordinates: { lat: number; lon: number };
  status: VerificationStatus;
  note?: string;
}

export interface Sector02RoadSegment {
  id: string;
  osmId: number;
  name: string;
  highway: string;
  points: LocalPoint2D[];
  lit?: boolean;
  bridge?: boolean;
}

export interface Sector02BenchRecord {
  osmId: number;
  name: string;
  x: number;
  z: number;
}

export interface WalkGraphNode {
  id: string;
  label: string;
  x: number;
  z: number;
  type: 'hub' | 'building' | 'poi' | 'junction' | string;
}

export interface WalkGraphEdge {
  from: string;
  to: string;
  surface: string;
  accessible: boolean;
}

export type RouteResolutionStatus =
  | 'RESOLVED'
  | 'UNVERIFIED_DESTINATION'
  | 'NO_VALID_ENTRANCE'
  | 'NO_WALKABLE_PATH'
  | 'INVALID_LOCATION';

export interface ResolveEndpointResult {
  status: RouteResolutionStatus;
  nodeId?: string;
  label?: string;
  reason?: string;
}

export interface RouteResult {
  nodes: WalkGraphNode[];
  distanceM: number;
  estimatedMinutes: number;
  segments: {
    fromLabel: string;
    toLabel: string;
    distanceM: number;
    surface: string;
    bearing?: string;
  }[];
  turnByTurn: string[];
}

export interface RouteAttemptResult {
  status: RouteResolutionStatus;
  route: RouteResult | null;
  message: string;
}

export interface CameraPreset {
  id: string;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}

export type TimeOfDay = 'day' | 'golden' | 'night';

export interface Sector02LayerState {
  newHostels: boolean;
  oldHostels: boolean;
  oldGirlsHostels: boolean;
  additionalHostels: boolean;
  messAndHcu: boolean;
  hostelCircle: boolean;
  foodFacilities: boolean;
  roads: boolean;
  pathways: boolean;
  landscaping: boolean;
  infrastructure: boolean;
  labels: boolean;
}
