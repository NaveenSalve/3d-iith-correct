export type TimeOfDay = 'day' | 'golden' | 'dusk';

export type VerificationStatus = 'VERIFIED' | 'PARTIALLY_VERIFIED' | 'PENDING_VERIFICATION';

export interface Vec2 {
  x: number;
  z: number;
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Sector03Building {
  id: string;
  osmId: string | null;
  name: string;
  shortName: string;
  subzone: 'SPORTS_SNCC' | 'RESEARCH_TRP' | 'RESEARCH_TIHAN' | string;
  category: string;
  verificationStatus: VerificationStatus;
  position: Vec3;
  latLon?: { lat: number; lon: number };
  dimensions: { width: number; depth: number; height: number };
  areaM2: number;
  footprint: Vec2[];
  source: string;
  notes: string;
  entranceNodeId?: string;
  parentBuildingId?: string;
  restricted?: boolean;
}

export interface Sector03SportsFacility {
  id: string;
  osmId: string;
  name: string;
  shortName: string;
  sport: string;
  subzone: string;
  verificationStatus: VerificationStatus;
  position: Vec3;
  dimensions: { width: number; depth: number };
  areaM2: number;
  footprint: Vec2[];
  source: string;
  notes: string;
  entranceNodeId: string;
}

export interface TiHANTrackWay {
  id: string;
  osmId: string;
  lanes: number;
  oneway: boolean;
  points: Vec2[];
}

export interface Sector03ResearchFacility {
  id: string;
  name: string;
  type: string;
  subzone: string;
  restricted?: boolean;
  verificationStatus: VerificationStatus;
  position: Vec3;
  footprint?: Vec2[];
  parentId?: string;
  source: string;
  notes?: string;
}

export interface Sector03RoadPolyline {
  id: string;
  osmId: string;
  highway: string;
  name: string | null;
  isPath: boolean;
  points: Vec2[];
}

export interface Sector03Location {
  id: string;
  name: string;
  shortName: string;
  category: string;
  subzone: string;
  position: Vec3;
  verificationStatus: VerificationStatus;
  entranceNodeId: string | null;
  restricted: boolean;
}

export interface WalkNode {
  id: string;
  name: string;
  x: number;
  z: number;
  subzone: string;
  type: 'entrance' | 'junction' | string;
}

export interface WalkEdge {
  from: string;
  to: string;
  weight: number;
}

export type RouteResolutionStatus =
  | 'RESOLVED'
  | 'RESTRICTED_ZONE'
  | 'UNVERIFIED_DESTINATION'
  | 'NO_WALKABLE_PATH'
  | 'INVALID_LOCATION';

export interface RouteStep {
  instruction: string;
  bearing: string;
  distanceM: number;
}

export interface RouteResult {
  fromId: string;
  toId: string;
  fromName: string;
  toName: string;
  distanceM: number;
  estimatedMinutes: number;
  points: Vec2[];
  turnByTurn: RouteStep[];
}

export interface RouteAttemptResult {
  status: RouteResolutionStatus;
  message: string;
  route: RouteResult | null;
}

export interface Sector03LayerState {
  sportsComplex: boolean;
  sportsGrounds: boolean;
  tihan: boolean;
  trp: boolean;
  roads: boolean;
  pathways: boolean;
  landscaping: boolean;
  infrastructure: boolean;
  labels: boolean;
}

export interface CameraPreset {
  id: string;
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}
