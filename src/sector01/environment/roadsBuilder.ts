import * as THREE from 'three';
import { SECTOR_01_CONTEXT } from '../sector01Data';
import { Sector01MaterialSet } from '../sector01Materials';
import { LocalPoint2D } from '../types';

function makeRibbon(
  points: LocalPoint2D[],
  width: number,
  yOffset: number,
  material: THREE.Material
): THREE.Mesh | null {
  if (points.length < 2) return null;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let accum = 0;

  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 1)];
    let dx = next.x - prev.x;
    let dz = next.z - prev.z;
    const len = Math.hypot(dx, dz) || 1;
    dx /= len;
    dz /= len;
    const nx = -dz;
    const nz = dx;
    if (i > 0) accum += Math.hypot(p.x - points[i - 1].x, p.z - points[i - 1].z);

    const hw = width / 2;
    positions.push(p.x + nx * hw, yOffset, p.z + nz * hw);
    positions.push(p.x - nx * hw, yOffset, p.z - nz * hw);
    uvs.push(0, accum / 6, 1, accum / 6);

    if (i < points.length - 1) {
      const a = i * 2;
      indices.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeVertexNormals();

  const mesh = new THREE.Mesh(geom, material);
  mesh.receiveShadow = true;
  return mesh;
}

export function buildEnvironmentRoads(mats: Sector01MaterialSet): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Sector01_Environment_Roads';

  const laneMat = mats.concreteWhite;
  const dashGeom = new THREE.BoxGeometry(0.18, 0.03, 2.2);
  const crosswalkStripe = new THREE.BoxGeometry(0.45, 0.03, 2.8);

  const vehicularRoads = SECTOR_01_CONTEXT.roads.filter(
    (r) => r.highway !== 'footway' && r.highway !== 'pedestrian' && r.highway !== 'path'
  );

  for (const r of vehicularRoads) {
    const isMain = r.name.includes('Main road');
    const width = isMain ? 7.8 : r.name.includes('RCC') ? 6.0 : 5.6;

    // Road shoulder curb apron
    const shoulder = makeRibbon(r.points, width + 1.1, 0.07, mats.curb);
    if (shoulder) {
      shoulder.name = `Shoulder_${r.id}`;
      group.add(shoulder);
    }

    // Asphalt driving surface
    const asphalt = makeRibbon(r.points, width, 0.11, mats.asphalt);
    if (asphalt) {
      asphalt.name = `Road_${r.id}`;
      group.add(asphalt);
    }

    // Dashed white centerline markings along straight/curved segments
    for (let i = 0; i < r.points.length - 1; i++) {
      const a = r.points[i];
      const b = r.points[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 6) continue;
      const angleY = Math.atan2(dx, dz);
      const count = Math.floor(len / 5.4);
      for (let k = 0; k < count; k++) {
        const t = (k + 0.5) / count;
        const dash = new THREE.Mesh(dashGeom, laneMat);
        dash.position.set(a.x + dx * t, 0.135, a.z + dz * t);
        dash.rotation.y = angleY;
        group.add(dash);
      }

      // Zebra pedestrian crosswalk near major intersections / mid-spine crossing
      if (isMain && i % 3 === 1 && len > 10) {
        const cx = a.x + dx * 0.5;
        const cz = a.z + dz * 0.5;
        const nx = -dz / len;
        const nz = dx / len;
        for (let s = -2; s <= 2; s++) {
          const stripe = new THREE.Mesh(crosswalkStripe, laneMat);
          stripe.position.set(cx + nx * s * 0.95, 0.14, cz + nz * s * 0.95);
          stripe.rotation.y = angleY + Math.PI / 2;
          group.add(stripe);
        }
      }
    }
  }

  return group;
}
