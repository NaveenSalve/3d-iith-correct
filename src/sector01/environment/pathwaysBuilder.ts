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
    uvs.push(0, accum / 5, 1, accum / 5);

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

export function buildEnvironmentPathways(mats: Sector01MaterialSet): THREE.Group {
  const group = new THREE.Group();
  group.name = 'Sector01_Environment_Pathways';

  // Real clipped OSM footpaths & pedestrian corridors
  const footways = SECTOR_01_CONTEXT.roads.filter(
    (r) => r.highway === 'footway' || r.highway === 'pedestrian' || r.highway === 'path'
  );
  for (const r of footways) {
    const curb = makeRibbon(r.points, 3.85, 0.11, mats.curb);
    if (curb) group.add(curb);
    const pave = makeRibbon(r.points, 3.35, 0.145, mats.footpath);
    if (pave) {
      pave.name = `Path_${r.id}`;
      group.add(pave);
    }
  }

  // Central Academic Core Granite Plaza connecting Admin, KRC, DoD, and LHC East Gateway
  const plazaPts: LocalPoint2D[] = [
    { x: -12, z: -24 },
    { x: 120, z: -24 },
    { x: 120, z: 108 },
    { x: -24, z: 108 },
    { x: -24, z: 42 },
    { x: -12, z: 22 },
  ];
  const plazaShape = new THREE.Shape();
  plazaPts.forEach((p, idx) => {
    if (idx === 0) plazaShape.moveTo(p.x, -p.z);
    else plazaShape.lineTo(p.x, -p.z);
  });
  plazaShape.closePath();
  const plazaGeom = new THREE.ExtrudeGeometry(plazaShape, { depth: 0.09, bevelEnabled: false });
  plazaGeom.rotateX(-Math.PI / 2);
  const plaza = new THREE.Mesh(plazaGeom, mats.plazaGranite);
  plaza.name = 'AcademicCore_CentralPlaza';
  plaza.position.y = -0.005;
  plaza.receiveShadow = true;
  group.add(plaza);

  // Explicit entrance connector aprons tying every building doorway directly to walkways
  const connectors: Array<{ name: string; pts: LocalPoint2D[]; width: number }> = [
    // Admin north entrance -> KRC south portal
    { name: 'Connector_Admin_KRC', pts: [{ x: 93, z: 44 }, { x: 88, z: 36 }], width: 10 },
    // DoD north studio door -> LHC east gateway
    { name: 'Connector_DoD_LHC', pts: [{ x: -39, z: 48 }, { x: -30, z: 16 }, { x: 12, z: -12 }], width: 4.5 },
    // KRC west arch / Japanese Garden -> LHC east gateway
    { name: 'Connector_KRC_LHC', pts: [{ x: 46, z: 2 }, { x: 12, z: -13 }], width: 5.5 },
    // Research Centre east entrance -> Road to RCC terminus (x=100.08, z=-235.87)
    { name: 'Connector_ResCtr_RoadToRCC', pts: [{ x: 84, z: -248 }, { x: 100, z: -236 }], width: 4.4 },
    // Research Centre south promenade linking toward KRC north approach
    { name: 'Connector_ResCtr_SouthSpine', pts: [{ x: 58, z: -214 }, { x: 58, z: -145 }, { x: 58, z: -34 }], width: 3.6 },
  ];
  for (const c of connectors) {
    const m = makeRibbon(c.pts, c.width, 0.125, mats.plazaGranite);
    if (m) {
      m.name = c.name;
      group.add(m);
    }
  }

  return group;
}
