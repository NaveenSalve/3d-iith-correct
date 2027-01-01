import * as THREE from 'three';
import type { LocalPoint2D } from './types';

/**
 * Converts a world-space ENU polygon ({x: East, z: South}) into a THREE.Shape
 * centered at (ox, oz). When rotated by rotation.x = -Math.PI/2, every vertex
 * maps back exactly to world (ox + sx, Y, oz - sy) with zero mirroring.
 */
export function makeLocalShape(poly: LocalPoint2D[], ox = 0, oz = 0, inset = 0): THREE.Shape {
  const pts = inset !== 0 ? insetPolygon(poly, inset) : poly;
  const shape = new THREE.Shape();
  pts.forEach((p, idx) => {
    const sx = p.x - ox;
    const sy = -(p.z - oz);
    if (idx === 0) shape.moveTo(sx, sy);
    else shape.lineTo(sx, sy);
  });
  shape.closePath();
  return shape;
}

export function signedAreaXZ(poly: LocalPoint2D[]): number {
  let a = 0;
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    a += poly[i].x * poly[j].z - poly[j].x * poly[i].z;
  }
  return a / 2;
}

export interface EdgeInfo {
  ax: number;
  az: number;
  bx: number;
  bz: number;
  mx: number;
  mz: number;
  len: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
  angleY: number;
}

export function getPolygonEdges(poly: LocalPoint2D[], ox = 0, oz = 0): EdgeInfo[] {
  const area = signedAreaXZ(poly);
  const sign = area > 0 ? 1 : -1;
  const edges: EdgeInfo[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    const ax = a.x - ox;
    const az = a.z - oz;
    const bx = b.x - ox;
    const bz = b.z - oz;
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.25) continue;
    const tx = dx / len;
    const tz = dz / len;
    const nx = sign * tz;
    const nz = -sign * tx;
    const angleY = Math.atan2(nx, nz);
    edges.push({
      ax,
      az,
      bx,
      bz,
      mx: (ax + bx) / 2,
      mz: (az + bz) / 2,
      len,
      tx,
      tz,
      nx,
      nz,
      angleY,
    });
  }
  return edges;
}

export function insetPolygon(poly: LocalPoint2D[], insetMeters: number): LocalPoint2D[] {
  const edges = getPolygonEdges(poly, 0, 0);
  if (edges.length < 3) return poly;
  const out: LocalPoint2D[] = [];
  for (let i = 0; i < poly.length; i++) {
    const prev = edges[(i - 1 + edges.length) % edges.length];
    const next = edges[i % edges.length];
    let nx = prev.nx + next.nx;
    let nz = prev.nz + next.nz;
    const nlen = Math.hypot(nx, nz);
    if (nlen < 0.001) {
      out.push({ x: poly[i].x, z: poly[i].z });
    } else {
      nx /= nlen;
      nz /= nlen;
      const dot = Math.max(0.45, nx * next.nx + nz * next.nz);
      const dist = insetMeters / dot;
      out.push({ x: poly[i].x - nx * dist, z: poly[i].z - nz * dist });
    }
  }
  return out;
}

export function normalizeExtrudeUVs(geom: THREE.BufferGeometry, metersPerTile = 8): void {
  const pos = geom.attributes.position;
  const norm = geom.attributes.normal;
  if (!pos || !norm) return;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    if (ny >= nx && ny >= nz) {
      uv[i * 2] = x / metersPerTile;
      uv[i * 2 + 1] = z / metersPerTile;
    } else if (nx >= nz) {
      uv[i * 2] = z / metersPerTile;
      uv[i * 2 + 1] = y / metersPerTile;
    } else {
      uv[i * 2] = x / metersPerTile;
      uv[i * 2 + 1] = y / metersPerTile;
    }
  }
  geom.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
}

export function extrudeWorldPolygon(
  poly: LocalPoint2D[],
  height: number,
  yBase = 0,
  ox = 0,
  oz = 0,
  inset = 0,
  uvTileM = 8,
  bevelSize = 0
): THREE.ExtrudeGeometry {
  const shape = makeLocalShape(poly, ox, oz, inset);
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth: height,
    bevelEnabled: bevelSize > 0,
    bevelThickness: bevelSize,
    bevelSize,
    bevelSegments: bevelSize > 0 ? 1 : 0,
  });
  geom.rotateX(-Math.PI / 2);
  if (yBase !== 0) geom.translate(0, yBase, 0);
  geom.computeVertexNormals();
  normalizeExtrudeUVs(geom, uvTileM);
  return geom;
}

export function pointInPolygonXZ(x: number, z: number, poly: LocalPoint2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const zi = poly[i].z;
    const xj = poly[j].x;
    const zj = poly[j].z;
    const intersect =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function distanceToSegmentXZ(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

export function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function tagSelectable(
  obj: THREE.Object3D,
  entityId: string,
  entityType: 'building' | 'hcu' | 'circle' | 'poi' = 'building'
): void {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.userData.entityId = entityId;
      child.userData.entityType = entityType;
      child.layers.enable(1);
    }
  });
}

/** Creates a crisp road/pathway flat ribbon strip along a polyline at elevation y. */
export function buildRibbonGeometry(
  points: LocalPoint2D[],
  width: number,
  y: number,
  uvMeters = 6
): THREE.BufferGeometry | null {
  if (points.length < 2) return null;
  const halfW = width / 2;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let accLen = 0;

  for (let i = 0; i < points.length; i++) {
    const prev = points[Math.max(0, i - 1)];
    const curr = points[i];
    const next = points[Math.min(points.length - 1, i + 1)];
    if (i > 0) accLen += Math.hypot(curr.x - prev.x, curr.z - prev.z);

    let tx = next.x - prev.x;
    let tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    tx /= len;
    tz /= len;
    const nx = -tz;
    const nz = tx;

    positions.push(curr.x + nx * halfW, y, curr.z + nz * halfW);
    positions.push(curr.x - nx * halfW, y, curr.z - nz * halfW);
    uvs.push(0, accLen / uvMeters);
    uvs.push(1, accLen / uvMeters);

    if (i < points.length - 1) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}
