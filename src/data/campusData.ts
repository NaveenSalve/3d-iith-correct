import buildingsRaw from './campus_buildings.json';
import walkGraphRaw from './campus_walk_graph.json';
import assetsRaw from './campus_assets.json';
import locationsRaw from './campus_locations.json';
import osmGisRaw from './osm_campus_gis.json';
import {
  CampusBuilding,
  CampusLocation,
  CampusWalkGraph,
  OsmCampusGIS,
} from '../types/campus';
import { localToLatLon, CAMPUS_BOUNDARY_LOCAL, CAMPUS_ORIGIN } from '../geography/coords';

export const CAMPUS_BUILDINGS: CampusBuilding[] = buildingsRaw as CampusBuilding[];
export const CAMPUS_WALK_GRAPH: CampusWalkGraph = walkGraphRaw as CampusWalkGraph;
export const CAMPUS_LOCATIONS: CampusLocation[] = locationsRaw as CampusLocation[];
export const OSM_CAMPUS_GIS: OsmCampusGIS = osmGisRaw as OsmCampusGIS;
export const CAMPUS_ASSETS = assetsRaw;

export function buildCampusGeoJSON() {
  const boundaryRing = [...CAMPUS_BOUNDARY_LOCAL, CAMPUS_BOUNDARY_LOCAL[0]].map((p) => {
    const ll = localToLatLon(p.x, p.z);
    return [ll.lon, ll.lat];
  });

  const features = [
    {
      type: 'Feature',
      properties: {
        id: 'OSM-WAY-305851274',
        name: 'Indian Institute of Technology Hyderabad (OSM Boundary)',
        areaAcres: CAMPUS_ORIGIN.areaAcres,
        verificationStatus: 'OSM_FOOTPRINT_VERIFIED',
        source: CAMPUS_ORIGIN.source,
      },
      geometry: {
        type: 'Polygon',
        coordinates: [boundaryRing],
      },
    },
    ...CAMPUS_BUILDINGS.map((b) => {
      const poly = b.polygon && b.polygon.length >= 3
        ? [...b.polygon, b.polygon[0]]
        : [
            { x: b.position.x - b.footprint.width / 2, z: b.position.z - b.footprint.depth / 2 },
            { x: b.position.x + b.footprint.width / 2, z: b.position.z - b.footprint.depth / 2 },
            { x: b.position.x + b.footprint.width / 2, z: b.position.z + b.footprint.depth / 2 },
            { x: b.position.x - b.footprint.width / 2, z: b.position.z + b.footprint.depth / 2 },
            { x: b.position.x - b.footprint.width / 2, z: b.position.z - b.footprint.depth / 2 },
          ];
      return {
        type: 'Feature',
        properties: {
          id: b.id,
          osmId: b.osmId,
          name: b.name,
          category: b.category,
          zone: b.zone,
          floors: b.floors,
          heightM: b.height,
          status: b.status,
          verificationStatus: b.verificationStatus,
          sourceRef: b.sourceRef,
        },
        geometry: {
          type: 'Polygon',
          coordinates: [poly.map((p) => { const ll = localToLatLon(p.x, p.z); return [ll.lon, ll.lat]; })],
        },
      };
    }),
  ];

  return {
    type: 'FeatureCollection',
    name: 'IITH_Campus360_OSM_Georeferenced',
    crs: { type: 'name', properties: { name: 'urn:ogc:def:crs:OGC:1.3:CRS84' } },
    features,
  };
}
