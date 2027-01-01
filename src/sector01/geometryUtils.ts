import * as THREE from 'three';
import { LocalPoint2D } from './types';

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

/** Ensures polygon is CCW in (x, -z) / math XY space for clean outward normals. */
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
  tx: number; // unit tangent X
  tz: number; // unit tangent Z
  nx: number; // outward unit normal X
  nz: number; // outward unit normal Z
  angleY: number; // THREE rotation.y so local +X aligns with tangent and local +Z aligns with outward normal
}

export function getPolygonEdges(poly: LocalPoint2D[], ox = 0, oz = 0): EdgeInfo[] {
  const area = signedAreaXZ(poly);
  // In (X right, Z down), CW polygons have positive signed area; outward normal is (+tz, -tx) if area > 0 else (-tz, +tx)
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
    if (len < 0.2) continue;
    const tx = dx / len;
    const tz = dz / len;
    const nx = sign * tz;
    const nz = -sign * tx;
    // Check angle so local +Z (0,0,1) rotated by Ry lands on (nx,0,nz)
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

/** Simple centroid-directed inset for multi-layer setbacks & recessed glazing. */
export function insetPolygon(poly: LocalPoint2D[], insetMeters: number): LocalPoint2D[] {
  const edges = getPolygonEdges(poly, 0, 0);
  if (edges.length < 3) return poly;
  // Offset every vertex slightly inward along averaged adjacent edge normals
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
      // Scale factor for corner miter (clamped so acute corners never spike)
      const dot = Math.max(0.45, nx * next.nx + nz * next.nz);
      const dist = insetMeters / dot;
      out.push({ x: poly[i].x - nx * dist, z: poly[i].z - nz * dist });
    }
  }
  return out;
}

/** World-meter UV projection for extruded geometries to prevent stretched textures. */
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

/** Extrudes an exact world-space OSM polygon upward from yBase by height. */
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
    bevelSize: bevelSize,
    bevelSegments: bevelSize > 0 ? 1 : 0,
  });
  geom.rotateX(-Math.PI / 2);
  if (yBase !== 0) geom.translate(0, yBase, 0);
  geom.computeVertexNormals();
  normalizeExtrudeUVs(geom, uvTileM);
  return geom;
}

/**
 * Generates a closed solid hyperbolic paraboloid (hypar) concrete shell roof mesh
 * with thickness, used for the four signature KRC roof shells.
 * Formula: y = saddleRise * (u * v) over normalized u, v in [-1, 1]
 */
export function createHyparShellGeometry(
  width: number,
  depth: number,
  saddleRise: number,
  thickness = 0.65,
  tiltX = 0,
  tiltZ = 0,
  segs = 14
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const cols = segs + 1;
  const rows = segs + 1;

  const heightAt = (u: number, v: number) => saddleRise * u * v + tiltX * u + tiltZ * v;

  // Top surface
  for (let r = 0; r < rows; r++) {
    const v = (r / segs) * 2 - 1;
    for (let c = 0; c < cols; c++) {
      const u = (c / segs) * 2 - 1;
      positions.push((u * width) / 2, heightAt(u, v) + thickness / 2, (v * depth) / 2);
      uvs.push(c / segs, r / segs);
    }
  }
  const bottomOffset = cols * rows;
  // Bottom surface
  for (let r = 0; r < rows; r++) {
    const v = (r / segs) * 2 - 1;
    for (let c = 0; c < cols; c++) {
      const u = (c / segs) * 2 - 1;
      positions.push((u * width) / 2, heightAt(u, v) - thickness / 2, (v * depth) / 2);
      uvs.push(c / segs, r / segs);
    }
  }

  for (let r = 0; r < segs; r++) {
    for (let c = 0; c < segs; c++) {
      const a = r * cols + c;
      const b = a + 1;
      const d = a + cols;
      const e = d + 1;
      // Top (+Y normal)
      indices.push(a, d, b, b, d, e);
      // Bottom (-Y normal)
      const ab = a + bottomOffset;
      const bb = b + bottomOffset;
      const db = d + bottomOffset;
      const eb = e + bottomOffset;
      indices.push(ab, bb, db, bb, eb, db);
    }
  }

  // Stitch four side rims so shells export watertight
  const stitchEdge = (t0: number, t1: number) => {
    const b0 = t0 + bottomOffset;
    const b1 = t1 + bottomOffset;
    indices.push(t0, b0, t1, t1, b0, b1);
  };
  for (let c = 0; c < segs; c++) {
    stitchEdge(c + 1, c); // north rim
    const sRow = segs * cols;
    stitchEdge(sRow + c, sRow + c + 1); // south rim
  }
  for (let r = 0; r < segs; r++) {
    stitchEdge(r * cols, (r + 1) * cols); // west rim
    stitchEdge((r + 1) * cols + segs, r * cols + segs); // east rim
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  return geom;
}

/**
 * Generates a single wall bay pierced by a true parabolic arch opening
 * (used along the KRC ground-floor colonnade).
 */
export function createParabolicArchBay(
  bayWidth: number,
  bayHeight: number,
  archWidth: number,
  archHeight: number,
  depth: number,
  curveSegs = 16
): THREE.ExtrudeGeometry {
  const hw = bayWidth / 2;
  const ahw = Math.min(archWidth / 2, hw - 0.35);
  const shape = new THREE.Shape();
  shape.moveTo(-hw, 0);
  shape.lineTo(-ahw, 0);

  // Parabolic arch profile: y = archHeight * (1 - (x / ahw)^2)
  for (let i = 0; i <= curveSegs; i++) {
    const t = -1 + (2 * i) / curveSegs;
    const px = t * ahw;
    const py = archHeight * (1 - t * t);
    shape.lineTo(px, py);
  }
  shape.lineTo(ahw, 0);
  shape.lineTo(hw, 0);
  shape.lineTo(hw, bayHeight);
  shape.lineTo(-hw, bayHeight);
  shape.closePath();

  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
  geom.translate(0, 0, -depth / 2);
  geom.computeVertexNormals();
  normalizeExtrudeUVs(geom, 4.5);
  return geom;
}

/**
 * Point-in-polygon check (XZ plane) so landscape trees & props never clip buildings.
 */
export function pointInPolygonXZ(x: number, z: number, poly: LocalPoint2D[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x,
      zi = poly[i].z;
    const xj = poly[j].x,
      zj = poly[j].z;
    const intersect =
      zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}
