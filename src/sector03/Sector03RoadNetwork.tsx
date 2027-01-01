import * as THREE from 'three';
import { SECTOR_03_PUBLIC_ROADS } from './sector03Data';
import type { Sector03Materials } from './sector03Materials';

export function buildSector03RoadNetwork(mats: Sector03Materials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Sector03_Public_Road_Network';

  // Render all real OSM non-path public campus roads
  for (const road of SECTOR_03_PUBLIC_ROADS) {
    if (road.isPath) continue;
    const width = (road.name || '').includes('Main') ? 8.2 : 6.0;
    const pts = road.points;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i];
      const b = pts[i + 1];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.3) continue;
      const angle = Math.atan2(dx, dz);
      const seg = new THREE.Mesh(new THREE.BoxGeometry(width, 0.1, len + 0.8), mats.roadAsphalt);
      seg.position.set((a.x + b.x) / 2, 0.05, (a.z + b.z) / 2);
      seg.rotation.y = angle;
      seg.receiveShadow = true;
      g.add(seg);
    }
  }

  // Subtle read-only context shells for neighboring TIP / Convention Center (NOT Sector 03 deliverables)
  const contexts: Array<[number, number, number, number, number, string]> = [
    [-209.06, 360.13, 86, 48, 12, 'Context_TIP'],
    [-401.75, 500.08, 76, 52, 13, 'Context_Convention_Center'],
  ];
  for (const [cx, cz, cw, cd, ch, name] of contexts) {
    const shell = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, cd), mats.contextShell);
    shell.position.set(cx, ch / 2, cz);
    shell.name = name;
    g.add(shell);
  }

  return g;
}
