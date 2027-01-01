export type Sector01VerificationStatus =
  | 'VERIFIED'
  | 'PARTIALLY_VERIFIED'
  | 'PENDING_VERIFICATION';

export type Sector01ViewMode = 'aerial' | 'ground' | 'topdown';

export interface LocalPoint2D {
  x: number;
  z: number;
}

export interface Sector01BuildingRecord {
  id: string;
  osmBuildingId: string;
  osmWayId: number;
  slug: string;
  glbFile: string;
  name: string;
  osmName: string;
  shortName: string;
  sector: string;
  status: Sector01VerificationStatus;
  footprintStatus: Sector01VerificationStatus;
  facadeStatus: Sector01VerificationStatus;
  architect: string;
  coordinates: {
    lat: number;
    lon: number;
    originRef: { lat: number; lon: number };
  };
  position: { x: number; y: number; z: number };
  bbox: {
    minX: number;
    maxX: number;
    minZ: number;
    maxZ: number;
    widthM: number;
    depthM: number;
  };
  footprintAreaSqM: number;
  publishedBuiltUpSqM: number | null;
  floors: number;
  floorsPublished: string;
  heightM: number;
  heightSource: string;
  polygon: LocalPoint2D[];
  keyFeatures: string[];
  unresolvedNotes: string[];
  officialSources: string[];
  entranceNodeId: string;
}

export interface Sector01PairwiseDistance {
  fromId: string;
  fromName: string;
  toId: string;
  toName: string;
  distanceM: number;
  bearingDeg: number;
  compassFromTo: string;
}

export interface Sector01MismatchEntry {
  pair: string;
  briefingStatement: string;
  actualOsmRelation: string;
  action: string;
}

export interface Sector01BuildingsPayload {
  metadata: {
    sector: string;
    institute: string;
    originLat: number;
    originLon: number;
    coordinateSystem: string;
    gisSource: string;
    bounds: {
      minX: number;
      maxX: number;
      minZ: number;
      maxZ: number;
      centerX: number;
      centerZ: number;
      widthM: number;
      depthM: number;
    };
    generatedAt: string;
    missingInputFiles: string[];
    verificationCounts: Record<Sector01VerificationStatus, number>;
  };
  buildings: Sector01BuildingRecord[];
  pairwiseDistances: Sector01PairwiseDistance[];
  spatialMismatchReport: Sector01MismatchEntry[];
}

export interface Sector01RoadSegment {
  id: string;
  osmId: number;
  name: string;
  highway: string;
  points: LocalPoint2D[];
}

export interface Sector01POI {
  osmId: number;
  name: string;
  kind: string;
  lat: number;
  lon: number;
  x: number;
  z: number;
  note?: string;
}

export interface Sector01ContextBuilding {
  id: string;
  osmId: number;
  name: string;
  shortName: string;
  position: { x: number; y: number; z: number };
  height: number;
  polygon: LocalPoint2D[];
}

export interface Sector01ContextPayload {
  bounds: Sector01BuildingsPayload['metadata']['bounds'];
  roads: Sector01RoadSegment[];
  pois: Sector01POI[];
  contextBuildings: Sector01ContextBuilding[];
}

export interface ProjectedLabel {
  id: string;
  code: string;
  name: string;
  status: Sector01VerificationStatus;
  x: number;
  y: number;
  visible: boolean;
}
