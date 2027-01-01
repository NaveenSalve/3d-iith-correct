import * as THREE from 'three';
import { CAMPUS_BOUNDARY_LOCAL, groundHeightAt } from './coords';
import { CampusMaterialSet } from '../materials/campusMaterials';
import { CampusBuilding, LocalPoint, OsmCampusGIS } from '../types/campus';

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function pointInPolygon(x: number, z: number, poly: LocalPoint[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const zi = poly[i].z;
    const xj = poly[j].x;
    const zj = poly[j].z;
    const intersect = zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 0.0001) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

function buildPolylineRibbon(
  points: LocalPoint[],
  width: number,
  yOffset: number,
  mat: THREE.Material
): THREE.Mesh | null {
  if (points.length < 2) return null;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const halfW = width / 2;
  let dist = 0;

  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    const dx = next.x - prev.x;
    const dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    // Perpendicular vector in XZ plane
    const nx = -dz / len;
    const nz = dx / len;
    const p = points[i];
    if (i > 0) dist += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z);

    positions.push(p.x + nx * halfW, yOffset, p.z + nz * halfW);
    positions.push(p.x - nx * halfW, yOffset, p.z - nz * halfW);
    uvs.push(0, dist / 20, 1, dist / 20);

    if (i < points.length - 1) {
      const b = i * 2;
      indices.push(b, b + 1, b + 2, b + 1, b + 3, b + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function buildPolygonPad(
  pts: LocalPoint[],
  yOffset: number,
  mat: THREE.Material
): THREE.Mesh | null {
  if (pts.length < 3) return null;
  const shape = new THREE.Shape();
  shape.moveTo(pts[0].x, -pts[0].z);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i].x, -pts[i].z);
  shape.closePath();
  const geo = new THREE.ShapeGeometry(shape);
  geo.rotateX(-Math.PI / 2);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = yOffset;
  mesh.receiveShadow = true;
  return mesh;
}

function highwayWidth(type: string, name: string): number {
  const n = (name || '').toLowerCase();
  if (type === 'trunk' || type === 'primary') return 22;
  if (type === 'secondary') return 14;
  if (type === 'tertiary') return 11;
  if (n.includes('main road iith') || n.includes('main gate')) return 11.5;
  if (n.includes('tihan')) return 7.5;
  if (type === 'service' || type === 'unclassified') return 7.2;
  if (type === 'residential') return 6.2;
  if (type === 'pedestrian' || type === 'cycleway') return 4.2;
  return 2.6;
}

export function buildCampusEnvironment(
  mats: CampusMaterialSet,
  buildings: CampusBuilding[],
  osmGis: OsmCampusGIS
): THREE.Group {
  const env = new THREE.Group();
  env.name = 'IITH_OSM_Environment';

  // 1. Continuous Deccan Plateau Terrain extending smoothly outside real 565.7-acre OSM boundary
  const terrainSize = 5400;
  const terrainSegs = 112;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, terrainSegs, terrainSegs);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const vx = posAttr.getX(i);
    const vz = posAttr.getZ(i);
    posAttr.setY(i, groundHeightAt(vx, vz));
  }
  terrainGeo.computeVertexNormals();
  const terrainMesh = new THREE.Mesh(terrainGeo, mats.terrain);
  terrainMesh.receiveShadow = true;
  env.add(terrainMesh);

  // Subtle green tint base strictly matching the real 71-vertex OSM campus boundary polygon
  const campusPad = buildPolygonPad(CAMPUS_BOUNDARY_LOCAL, 0.08, mats.grassLawn);
  if (campusPad) env.add(campusPad);

  // 2. Real 71-vertex OSM Campus Boundary Wall & Perimeter Line (way/305851274)
  const boundaryPts = [...CAMPUS_BOUNDARY_LOCAL, CAMPUS_BOUNDARY_LOCAL[0]].map(
    (p) => new THREE.Vector3(p.x, groundHeightAt(p.x, p.z) + 2.6, p.z)
  );
  const boundaryLine = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(boundaryPts),
    new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.82 })
  );
  env.add(boundaryLine);

  for (let i = 0; i < CAMPUS_BOUNDARY_LOCAL.length; i++) {
    const a = CAMPUS_BOUNDARY_LOCAL[i];
    const b = CAMPUS_BOUNDARY_LOCAL[(i + 1) % CAMPUS_BOUNDARY_LOCAL.length];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    if (len < 1) continue;
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.4, len), mats.concreteDark);
    const mx = (a.x + b.x) / 2;
    const mz = (a.z + b.z) / 2;
    wall.position.set(mx, groundHeightAt(mx, mz) + 1.0, mz);
    wall.rotation.y = Math.atan2(b.x - a.x, b.z - a.z);
    wall.receiveShadow = true;
    env.add(wall);
  }

  // 3. ALL 195 REAL OpenStreetMap Roads, Footpaths, Pedestrian Lanes & TiHAN Test Track!
  const tihanRoadMat = mats.steelDark;
  for (const r of osmGis.roads) {
    const isFoot = r.highway === 'footway' || r.highway === 'path' || r.highway === 'pedestrian' || r.highway === 'cycleway';
    const isTiHAN = r.name.toLowerCase().includes('tihan');
    const w = highwayWidth(r.highway, r.name);
    const y = isFoot ? 0.28 : r.highway === 'trunk' ? 0.22 : isTiHAN ? 0.27 : 0.24;
    const mat = isFoot ? mats.paverSpine : isTiHAN ? tihanRoadMat : mats.asphalt;
    const mesh = buildPolylineRibbon(r.points, w, y, mat);
    if (mesh) env.add(mesh);
  }

  // 4. Real OpenStreetMap Sports Grounds & Athletic Track Polygons
  for (const sp of osmGis.sportsAreas) {
    if (sp.leisure === 'sports_centre') continue; // SNCC is rendered as a 3D building
    let mat: THREE.Material = mats.footballTurf;
    if (sp.sport === 'running') mat = mats.trackRed;
    else if (sp.sport === 'field_hockey') mat = mats.grassLawn;
    else if (sp.sport === 'basketball' || sp.sport === 'tennis') mat = mats.courtBlue;
    else if (sp.sport === 'volleyball' || sp.sport === 'badminton' || sp.sport === 'table_tennis') mat = mats.courtTerracotta;

    const polyMesh = buildPolygonPad(sp.points, 0.34, mat);
    if (polyMesh) env.add(polyMesh);

    // Inner turf field inside the real northern SNCC Athletic Track
    if (sp.sport === 'running') {
      const inner = new THREE.Mesh(
        new THREE.PlaneGeometry(sp.bounds.width * 0.56, sp.bounds.depth * 0.62),
        mats.footballTurf
      );
      inner.rotation.x = -Math.PI / 2;
      inner.position.set(sp.center.x, 0.38, sp.center.z);
      env.add(inner);
    }
  }

  // 5. Realistic Instanced Vegetation strictly inside/around campus & cleared of ALL real OSM footprints/roads
  const rand = seededRand(2027);
  const treePositions: { x: number; z: number; scale: number }[] = [];
  const b = osmGis.metadata.bounds;

  // Pre-build simple road sample points for fast tree clearance
  const roadSamples: LocalPoint[] = [];
  for (const r of osmGis.roads) {
    for (let i = 0; i < r.points.length; i += 2) {
      roadSamples.push(r.points[i]);
    }
  }

  const isClear = (tx: number, tz: number): boolean => {
    for (const bld of buildings) {
      const dx = Math.abs(tx - bld.position.x);
      const dz = Math.abs(tz - bld.position.z);
      if (dx < bld.footprint.width / 2 + 12 && dz < bld.footprint.depth / 2 + 12) return false;
    }
    for (const sp of osmGis.sportsAreas) {
      if (pointInPolygon(tx, tz, sp.points)) return false;
    }
    for (let i = 0; i < roadSamples.length; i += 2) {
      if (Math.hypot(tx - roadSamples[i].x, tz - roadSamples[i].z) < 15) return false;
    }
    return true;
  };

  let attempts = 0;
  while (treePositions.length < 620 && attempts < 6000) {
    attempts++;
    const tx = b.minX - 180 + rand() * (b.width + 360);
    const tz = b.minZ - 180 + rand() * (b.depth + 360);
    if (!pointInPolygon(tx, tz, CAMPUS_BOUNDARY_LOCAL) && rand() > 0.25) continue;
    if (!isClear(tx, tz)) continue;
    treePositions.push({ x: tx, z: tz, scale: 0.9 + rand() * 0.8 });
  }

  const dummy = new THREE.Object3D();
  const trunkGeo = new THREE.CylinderGeometry(0.35, 0.6, 5.2, 6);
  const crownGeoA = new THREE.IcosahedronGeometry(4.2, 1);
  const crownGeoB = new THREE.IcosahedronGeometry(2.9, 1);

  const trunks = new THREE.InstancedMesh(trunkGeo, mats.treeTrunk, treePositions.length);
  const crownsA = new THREE.InstancedMesh(crownGeoA, mats.treeFoliage, treePositions.length);
  const crownsB = new THREE.InstancedMesh(crownGeoB, mats.treeFoliage, treePositions.length);
  crownsA.castShadow = true;
  crownsA.receiveShadow = true;
  crownsB.castShadow = true;

  const palette = [
    new THREE.Color(0x456b3a),
    new THREE.Color(0x527a42),
    new THREE.Color(0x3b5c31),
    new THREE.Color(0x5d8247),
    new THREE.Color(0x6b7f3e),
  ];

  treePositions.forEach((tp, i) => {
    const gy = groundHeightAt(tp.x, tp.z);
    dummy.position.set(tp.x, gy + 2.6 * tp.scale, tp.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    dummy.scale.set(tp.scale, tp.scale, tp.scale);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tp.x, gy + 6.4 * tp.scale, tp.z);
    dummy.scale.set(tp.scale * 1.15, tp.scale * 0.78, tp.scale * 1.15);
    dummy.updateMatrix();
    crownsA.setMatrixAt(i, dummy.matrix);

    dummy.position.set(
      tp.x + (rand() - 0.5) * 2.0 * tp.scale,
      gy + 8.4 * tp.scale,
      tp.z + (rand() - 0.5) * 2.0 * tp.scale
    );
    dummy.scale.set(tp.scale * 0.9, tp.scale * 0.7, tp.scale * 0.9);
    dummy.updateMatrix();
    crownsB.setMatrixAt(i, dummy.matrix);

    const c = palette[Math.floor(rand() * palette.length)];
    crownsA.setColorAt(i, c);
    crownsB.setColorAt(i, c.clone().offsetHSL(0.01, 0.02, 0.05));
  });
  trunks.instanceMatrix.needsUpdate = true;
  crownsA.instanceMatrix.needsUpdate = true;
  crownsB.instanceMatrix.needsUpdate = true;
  if (crownsA.instanceColor) crownsA.instanceColor.needsUpdate = true;
  if (crownsB.instanceColor) crownsB.instanceColor.needsUpdate = true;
  trunks.computeBoundingSphere();
  crownsA.computeBoundingSphere();
  crownsB.computeBoundingSphere();
  env.add(trunks, crownsA, crownsB);

  // 6. Deccan Granite Boulder Outcrops strictly outside core developed footprints
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockInst = new THREE.InstancedMesh(rockGeo, mats.graniteRock, 36);
  const rColor = new THREE.Color();
  for (let i = 0; i < 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    const rad = 950 + rand() * 480;
    const rx = Math.cos(angle) * rad * 0.72;
    const rz = Math.sin(angle) * rad;
    const sx = 8 + rand() * 14;
    const sy = 4 + rand() * 8;
    const sz = 7 + rand() * 12;
    dummy.position.set(rx, groundHeightAt(rx, rz) + sy * 0.25, rz);
    dummy.rotation.set(rand() * 0.3, rand() * Math.PI, rand() * 0.3);
    dummy.scale.set(sx, sy, sz);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
    const t = 0.86 + rand() * 0.26;
    rColor.setRGB(0.52 * t, 0.49 * t, 0.45 * t);
    rockInst.setColorAt(i, rColor);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  env.add(rockInst);

  return env;
}
