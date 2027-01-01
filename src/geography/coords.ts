/**
 * Real Geospatial Coordinate Reference System for
 * Indian Institute of Technology Hyderabad (Kandi, Sangareddy, Telangana 502284).
 *
 * Local ENU Tangent Plane (meters):
 *   Origin: 17.5922973° N, 78.1237173° E (Exact OpenStreetMap way/305851274 centroid)
 *   +X = East (+Longitude)
 *   +Y = Up (Elevation above local datum in meters)
 *   +Z = South (-Latitude, right-handed Three.js orientation with North = -Z)
 */
import osmGisRaw from '../data/osm_campus_gis.json';
import { OsmCampusGIS } from '../types/campus';

const OSM_GIS = osmGisRaw as OsmCampusGIS;

export const CAMPUS_ORIGIN = {
  lat: 17.5922973,
  lon: 78.1237173,
  elevationDatumM: 536,
  areaAcres: OSM_GIS.metadata.areaAcres,
  source: OSM_GIS.metadata.source,
} as const;

const METERS_PER_DEG_LAT = 110680;
const METERS_PER_DEG_LON = 111320 * Math.cos((CAMPUS_ORIGIN.lat * Math.PI) / 180);

export interface LatLon {
  lat: number;
  lon: number;
}

export interface LocalPoint {
  x: number;
  z: number;
}

export function latLonToLocal(lat: number, lon: number): LocalPoint {
  return {
    x: Number(((lon - CAMPUS_ORIGIN.lon) * METERS_PER_DEG_LON).toFixed(2)),
    z: Number((-(lat - CAMPUS_ORIGIN.lat) * METERS_PER_DEG_LAT).toFixed(2)),
  };
}

export function localToLatLon(x: number, z: number): LatLon {
  return {
    lat: Number((CAMPUS_ORIGIN.lat - z / METERS_PER_DEG_LAT).toFixed(6)),
    lon: Number((CAMPUS_ORIGIN.lon + x / METERS_PER_DEG_LON).toFixed(6)),
  };
}

/**
 * Gently undulating Deccan Plateau topography representative of Kandi, Sangareddy.
 * Kept flat strictly inside the built campus bounding area (way/305851274) so real
 * OSM building polygons, roads, and athletic tracks align without vertical distortion.
 */
export function groundHeightAt(x: number, z: number): number {
  const b = OSM_GIS.metadata.bounds;
  const dx = Math.max(0, Math.max(b.minX - 60 - x, x - (b.maxX + 60)));
  const dz = Math.max(0, Math.max(b.minZ - 60 - z, z - (b.maxZ + 60)));
  const distOutside = Math.hypot(dx, dz);

  if (distOutside < 1) return 0;

  // Smooth transition into surrounding Sangareddy rolling plateau hills
  const t = Math.min(1, distOutside / 550);
  const smooth = t * t * (3 - 2 * t);
  const hills =
    18 * smooth +
    (Math.sin(x * 0.0028 + 0.5) * 11 +
      Math.cos(z * 0.0026 - 0.3) * 9 +
      Math.sin((x + z) * 0.0018) * 6) *
      smooth;

  // Keep NH-65 southern highway corridor level across the south edge
  const southDist = Math.abs(z - 1220);
  const hwMask = Math.min(1, Math.max(0, (southDist - 90) / 140));
  return hills * hwMask;
}

/** Real 71-vertex OpenStreetMap boundary polygon (way/305851274). */
export const CAMPUS_BOUNDARY_LOCAL: LocalPoint[] = OSM_GIS.boundary;
