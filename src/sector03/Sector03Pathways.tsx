import * as THREE from 'three';
import { SECTOR_03_PUBLIC_ROADS, SECTOR_03_WALK_EDGES, SECTOR_03_WALK_NODES } from './sector03Data';
import type { Sector03Materials } from './sector03Materials';

export function buildSector03Pathways(mats: Sector03Materials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Sector03_Pedestrian_Pathways';

  // OSM footways/paths/cycleways
  for (const road of SECTOR_03_PUBLIC_ROADS) {
    if (!road.isPath) continue;
    const pts = road.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.3) continue;
      const angle = Math.atan2(dx, dz);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.09, len + 0.5), mats.pathPaver);
      seg.position.set((a.x + b.x) / 2, 0.045, (a.z + b.z) / 2);
      seg.rotation.y = angle;
      seg.receiveShadow = true;
      g.add(seg);
    }
  }

  // Verified pedestrian navigation walkway strip around SNCC, Pool, OAT, Track, Old Sports & TRP
  const nodeMap = new Map(SECTOR_03_WALK_NODES.map((n) => [n.id, n]));
  for (const e of SECTOR_03_WALK_EDGES) {
    const a = nodeMap.get(e.from);
    const b = nodeMap.get(e.to);
    if (!a || !b) continue;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.5 || len > 250) continue; // skip long highway connectors already drawn as asphalt
    const angle = Math.atan2(dx, dz);
    const walk = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.07, len + 0.4), mats.pathPaver);
    walk.position.set((a.x + b.x) / 2, 0.035, (a.z + b.z) / 2);
    walk.rotation.y = angle;
    walk.receiveShadow = true;
    g.add(walk);
  }

  return g;
}
