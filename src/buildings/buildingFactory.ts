import * as THREE from 'three';
import { CampusBuilding, LocalPoint } from '../types/campus';
import { CampusMaterialSet } from '../materials/campusMaterials';

/**
 * Converts a building's exact real OpenStreetMap footprint polygon (ENU x/z)
 * into a centered Three.js THREE.Shape ready for ExtrudeGeometry rotated upright (-PI/2 on X).
 */
function buildFootprintShape(b: CampusBuilding): THREE.Shape {
  const shape = new THREE.Shape();
  const cx = b.position.x;
  const cz = b.position.z;

  if (b.polygon && b.polygon.length >= 3) {
    // Note: rotateX(-PI/2) maps Shape (x, y) -> World (x, 0, -y), so pass y = -(p.z - cz)
    const pts: LocalPoint[] = b.polygon;
    shape.moveTo(pts[0].x - cx, -(pts[0].z - cz));
    for (let i = 1; i < pts.length; i++) {
      shape.lineTo(pts[i].x - cx, -(pts[i].z - cz));
    }
    shape.closePath();
    return shape;
  }

  const hw = b.footprint.width / 2;
  const hd = b.footprint.depth / 2;
  shape.moveTo(-hw, -hd);
  shape.lineTo(hw, -hd);
  shape.lineTo(hw, hd);
  shape.lineTo(-hw, hd);
  shape.closePath();
  return shape;
}

/**
 * Rescales extruded polygon UVs to world meters so procedural facade textures
 * (window floors, masonry courses, curtain-wall mullions) map at realistic scale.
 */
function normalizeWorldUVs(geo: THREE.BufferGeometry, tileMetersU = 18, tileMetersV = 14) {
  const pos = geo.attributes.position;
  const norm = geo.attributes.normal;
  const uvs = geo.attributes.uv;
  if (!pos || !norm || !uvs) return;

  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(norm.getX(i));
    const ny = Math.abs(norm.getY(i));
    const nz = Math.abs(norm.getZ(i));
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);

    if (ny > 0.6) {
      uvs.setXY(i, x / tileMetersU, z / tileMetersU);
    } else if (nx > nz) {
      uvs.setXY(i, z / tileMetersU, y / tileMetersV);
    } else {
      uvs.setXY(i, x / tileMetersU, y / tileMetersV);
    }
  }
  uvs.needsUpdate = true;
}

function extrudeFootprint(
  shape: THREE.Shape,
  height: number,
  yBottom: number,
  mat: THREE.Material,
  tileU = 18,
  tileV = 14,
  scaleXZ = 1
): THREE.Mesh {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: Math.max(0.2, height),
    bevelEnabled: false,
    curveSegments: 8,
  });
  geo.rotateX(-Math.PI / 2);
  if (scaleXZ !== 1) geo.scale(scaleXZ, 1, scaleXZ);
  normalizeWorldUVs(geo, tileU, tileV);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = yBottom;
  return mesh;
}

/** Mathematical Hyperbolic Paraboloid shell roof for KRC (Central Library). */
function createHyparShellGeometry(
  sizeX: number,
  sizeZ: number,
  rise: number,
  thickness: number,
  segments = 10
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const cols = segments + 1;

  for (let layer = 0; layer < 2; layer++) {
    const yOff = layer === 0 ? thickness / 2 : -thickness / 2;
    for (let j = 0; j <= segments; j++) {
      const v = j / segments;
      const z = (v - 0.5) * sizeZ;
      for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        const x = (u - 0.5) * sizeX;
        const y = rise * ((u - 0.5) * 2) * ((v - 0.5) * 2) + yOff;
        positions.push(x, y, z);
        uvs.push(u, v);
      }
    }
  }
  const stride = cols * (segments + 1);
  for (let j = 0; j < segments; j++) {
    for (let i = 0; i < segments; i++) {
      const a = j * cols + i;
      const b = a + 1;
      const c = a + cols;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
      const a2 = stride + a;
      indices.push(a2, a2 + 1, a2 + cols, a2 + 1, a2 + cols + 1, a2 + cols);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function addShadowFlags(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function addBox(
  parent: THREE.Group,
  w: number,
  h: number,
  d: number,
  x: number,
  yBottom: number,
  z: number,
  mat: THREE.Material
): THREE.Mesh {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, yBottom + h / 2, z);
  parent.add(m);
  return m;
}

export interface BuiltBuilding {
  building: CampusBuilding;
  group: THREE.Group;
  proxyMesh: THREE.Mesh;
  highlightRing: THREE.Mesh;
}

export function buildCampusBuildingMesh(
  b: CampusBuilding,
  mats: CampusMaterialSet,
  index: number
): BuiltBuilding {
  const g = new THREE.Group();
  const shape = buildFootprintShape(b);
  const { width, depth } = b.footprint;
  const h = b.height;

  // Under-construction / Proposed visual distinction
  if (b.status === 'PROPOSED') {
    const ghost = extrudeFootprint(shape, h, 0, mats.proposedGhost, 18, 14);
    g.add(ghost);
    const edges = new THREE.EdgesGeometry(ghost.geometry);
    const line = new THREE.LineSegments(
      edges,
      new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.78 })
    );
    g.add(line);
  } else if (b.status === 'UNDER_CONSTRUCTION') {
    const frame = extrudeFootprint(shape, h, 0, mats.underConstruction, 14, 12);
    g.add(frame);
    const edges = new THREE.EdgesGeometry(frame.geometry);
    g.add(
      new THREE.LineSegments(
        edges,
        new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.65 })
      )
    );
    // Site crane mast
    addBox(g, 1.1, h + 12, 1.1, width * 0.3, 0, -depth * 0.25, mats.terracotta);
    addBox(g, 18, 0.9, 1.0, width * 0.14, h + 11.2, -depth * 0.25, mats.terracotta);
  } else {
    // Grounded plinth slightly wider than real OSM footprint
    g.add(extrudeFootprint(shape, 0.55, 0, mats.concreteDark, 14, 4, 1.03));

    switch (b.typology) {
      case 'krc': {
        // Real KRC footprint: dry-stone base up to ~11m + glazed upper reading level + 4 hypar concrete shells
        const stoneH = Math.min(11, h * 0.62);
        g.add(extrudeFootprint(shape, stoneH, 0.55, mats.dryStone, 12, 8));
        g.add(extrudeFootprint(shape, h - stoneH - 1.2, 0.55 + stoneH, mats.academicWindowWall, 14, 6, 0.94));
        g.add(extrudeFootprint(shape, 0.9, h - 0.65, mats.concreteExposed, 16, 4, 1.04));

        // Central skylight core
        addBox(g, width * 0.32, 2.1, depth * 0.32, 0, h + 0.2, 0, mats.concreteLight);
        addBox(g, width * 0.24, 0.4, depth * 0.24, 0, h + 2.3, 0, mats.glassReflective);

        // 4 hyperbolic paraboloid shells fitted over the real OSM polygon footprint
        const shellGeo = createHyparShellGeometry(width * 0.47, depth * 0.47, 2.1, 0.5, 9);
        const offsets: [number, number][] = [
          [-width * 0.24, -depth * 0.24],
          [width * 0.24, -depth * 0.24],
          [-width * 0.24, depth * 0.24],
          [width * 0.24, depth * 0.24],
        ];
        offsets.forEach(([ox, oz], i) => {
          const shell = new THREE.Mesh(shellGeo, mats.concreteLight);
          shell.position.set(ox, h + 1.15, oz);
          if (i === 1 || i === 2) shell.rotation.y = Math.PI / 2;
          g.add(shell);
        });
        break;
      }

      case 'sncc': {
        // Real SNCC footprint: large sports centre with sawtooth RC folded-plate roof
        const baseH = h * 0.72;
        g.add(extrudeFootprint(shape, baseH, 0.55, mats.academicWindowWall, 18, 10, 0.94));
        g.add(extrudeFootprint(shape, 1.0, baseH + 0.55, mats.concreteExposed, 16, 4, 1.02));

        // Iconic 49m sawtooth folded-plate concrete canopy across central span
        const roofW = width * 0.78;
        const roofD = depth * 0.74;
        const pleats = 7;
        const pleatW = roofW / pleats;
        const roofShape = new THREE.Shape();
        const startX = -roofW / 2;
        roofShape.moveTo(startX, 0);
        for (let i = 0; i < pleats; i++) {
          roofShape.lineTo(startX + i * pleatW + pleatW * 0.5, 5.2);
          roofShape.lineTo(startX + (i + 1) * pleatW, 0);
        }
        roofShape.lineTo(startX + roofW, -0.8);
        for (let i = pleats - 1; i >= 0; i--) {
          roofShape.lineTo(startX + i * pleatW + pleatW * 0.5, 4.4);
          roofShape.lineTo(startX + i * pleatW, -0.8);
        }
        roofShape.closePath();
        const foldedGeo = new THREE.ExtrudeGeometry(roofShape, { depth: roofD, bevelEnabled: false });
        foldedGeo.translate(0, 0, -roofD / 2);
        const roofMesh = new THREE.Mesh(foldedGeo, mats.concreteLight);
        roofMesh.position.y = baseH + 1.5;
        g.add(roofMesh);
        break;
      }

      case 'lhc': {
        // Real LHC footprint extruded + CCBA sweeping curved shear walls & brise-soleil
        g.add(extrudeFootprint(shape, h - 1.2, 0.55, mats.academicWindowWall, 16, 12));
        g.add(extrudeFootprint(shape, 1.0, h - 0.65, mats.concreteLight, 16, 4, 1.04));

        // Curved concrete shear wall crest accent along primary axis
        for (const side of [-1, 1]) {
          const curve = new THREE.Shape();
          curve.moveTo(-width * 0.46, 0);
          curve.quadraticCurveTo(0, h + 3.2, width * 0.46, 0);
          curve.lineTo(width * 0.46, 1.6);
          curve.quadraticCurveTo(0, h + 1.2, -width * 0.46, 1.6);
          curve.closePath();
          const shear = new THREE.Mesh(
            new THREE.ExtrudeGeometry(curve, { depth: 1.2, bevelEnabled: false }),
            mats.concreteExposed
          );
          shear.position.set(0, 0.55, side * (depth * 0.42));
          g.add(shear);
        }
        addBox(g, width * 0.45, 0.4, depth * 0.35, 0, h + 0.4, 0, mats.solarPanel);
        break;
      }

      case 'convention': {
        // Real Convention Centre footprint + circular drum & 36 cantilevered radial fins
        g.add(extrudeFootprint(shape, h * 0.72, 0.55, mats.researchCurtainWall, 14, 12));
        g.add(extrudeFootprint(shape, 1.2, h * 0.72 + 0.55, mats.concreteLight, 14, 4, 1.06));
        const r = Math.min(width, depth) * 0.42;
        const finGeo = new THREE.BoxGeometry(0.6, h * 0.78, 4.4);
        for (let i = 0; i < 32; i++) {
          const a = (i / 32) * Math.PI * 2;
          const fin = new THREE.Mesh(finGeo, i % 4 === 0 ? mats.terracotta : mats.concreteExposed);
          fin.position.set(Math.cos(a) * (r + 1.8), h * 0.45, Math.sin(a) * (r + 1.8));
          fin.rotation.y = -a + Math.PI / 2;
          fin.rotation.x = 0.14;
          g.add(fin);
        }
        break;
      }

      case 'admin': {
        g.add(extrudeFootprint(shape, h - 1.0, 0.55, mats.academicWindowWall, 16, 13));
        g.add(extrudeFootprint(shape, 1.1, h - 0.45, mats.concreteLight, 16, 4, 1.05));
        addBox(g, width * 0.35, h * 0.45, 2.2, 0, 0.55, depth * 0.48, mats.terracotta);
        break;
      }

      case 'design_studio': {
        g.add(extrudeFootprint(shape, h - 1.8, 0.55, mats.academicWindowWall, 14, 12));
        g.add(extrudeFootprint(shape, 0.85, h - 1.25, mats.terracotta, 12, 4, 1.03));
        // North-light studio clerestories
        for (let i = -1; i <= 1; i++) {
          addBox(g, width * 0.72, 2.1, 4.8, 0, h - 0.4, i * (depth * 0.24), mats.concreteLight);
        }
        break;
      }

      case 'research_park': {
        g.add(extrudeFootprint(shape, h - 1.0, 0.55, mats.researchCurtainWall, 14, 13));
        g.add(extrudeFootprint(shape, 0.9, h - 0.45, mats.steelBrushed, 14, 4, 1.03));
        addBox(g, width * 0.4, 0.38, depth * 0.42, 0, h + 0.48, 0, mats.solarPanel);
        break;
      }

      case 'tihan': {
        // High-bay arched UAV hangar + glazed control tower right beside the real OSM TiHAN track loop
        addBox(g, width * 0.58, 7.6, depth - 2, -width * 0.18, 0.55, 0, mats.steelBrushed);
        const arch = new THREE.Mesh(
          new THREE.CylinderGeometry(depth * 0.45, depth * 0.45, width * 0.58, 18, 1, false, 0, Math.PI),
          mats.steelDark
        );
        arch.rotation.z = Math.PI / 2;
        arch.scale.set(1, 1, 0.36);
        arch.position.set(-width * 0.18, 8.15, 0);
        g.add(arch);
        addBox(g, width * 0.32, 10.5, depth - 6, width * 0.28, 0.55, 0, mats.researchCurtainWall);
        addBox(g, 8, 3.2, 8, width * 0.28, 11.1, 0, mats.glassReflective);
        const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.26, 6, 8), mats.steelBrushed);
        mast.position.set(width * 0.28, 17.2, 0);
        g.add(mast);
        break;
      }

      case 'hospital': {
        g.add(extrudeFootprint(shape, h - 0.8, 0.55, mats.hostelFacadeLight, 14, 10));
        g.add(extrudeFootprint(shape, 0.8, h - 0.25, mats.concreteLight, 14, 4, 1.04));
        // Subtle red/terracotta medical entrance band
        addBox(g, 12, 1.2, 4.5, 0, 3.8, depth * 0.48, mats.terracotta);
        break;
      }

      case 'circle_hub': {
        // Real Hostel Circle landscaped roundabout island
        const ring = new THREE.Mesh(
          new THREE.CylinderGeometry(13, 13.8, 0.75, 32),
          mats.concreteExposed
        );
        ring.position.y = 0.4;
        g.add(ring);
        const turf = new THREE.Mesh(
          new THREE.CylinderGeometry(10.5, 10.5, 0.9, 32),
          mats.grassLawn
        );
        turf.position.y = 0.45;
        g.add(turf);
        const monument = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 2.2, 3.2, 12),
          mats.terracotta
        );
        monument.position.y = 2.1;
        g.add(monument);
        break;
      }

      case 'tower': {
        // 14–18 story Faculty & Staff Towers at exact OSM footprint!
        g.add(extrudeFootprint(shape, h - 1.2, 0.55, mats.hostelFacadeBlue, 14, 14));
        g.add(extrudeFootprint(shape, 1.1, h - 0.65, mats.concreteLight, 14, 4, 1.04));
        // Rooftop elevator & water tank core
        addBox(g, width * 0.36, 3.8, depth * 0.36, 0, h + 0.45, 0, mats.concreteDark);
        // Night-mode accent strips
        addBox(g, width * 0.7, 0.55, 0.25, 0, h * 0.65, depth * 0.51, mats.windowGlowMat);
        addBox(g, width * 0.7, 0.55, 0.25, 0, h * 0.38, depth * 0.51, mats.windowGlowMat);
        break;
      }

      case 'hostel_tower': {
        // 10-story New Hostel Cluster precast towers
        const fac = index % 2 === 0 ? mats.hostelFacadeLight : mats.hostelFacadeBlue;
        g.add(extrudeFootprint(shape, h - 0.9, 0.55, fac, 14, 13));
        g.add(extrudeFootprint(shape, 0.85, h - 0.35, mats.concreteLight, 14, 4, 1.03));
        addBox(g, width * 0.42, 0.45, depth * 0.35, 0, h + 0.52, 0, mats.solarPanel);
        addBox(g, width * 0.25, 2.5, depth * 0.25, -width * 0.24, h + 0.5, 0, mats.concreteExposed);
        break;
      }

      case 'hostel_pod': {
        // 6-story Old Hostel Cluster blocks
        const fac = index % 2 === 0 ? mats.hostelFacadeWarm : mats.hostelFacadeLight;
        g.add(extrudeFootprint(shape, h - 0.8, 0.55, fac, 14, 12));
        g.add(extrudeFootprint(shape, 0.75, h - 0.25, mats.concreteLight, 14, 4, 1.03));
        addBox(g, width * 0.45, 0.42, depth * 0.32, 0, h + 0.52, 0, mats.solarPanel);
        break;
      }

      case 'dining': {
        g.add(extrudeFootprint(shape, h - 0.9, 0.55, mats.hostelFacadeWarm, 14, 10));
        g.add(extrudeFootprint(shape, 0.95, h - 0.35, mats.terracotta, 12, 4, 1.06));
        break;
      }

      case 'gate': {
        addBox(g, 8, 4.4, depth - 2, -width * 0.38, 0, 0, mats.dryStone);
        addBox(g, 8, 4.4, depth - 2, width * 0.38, 0, 0, mats.dryStone);
        addBox(g, 2.6, 8.8, 5, -width * 0.24, 0, 0, mats.concreteExposed);
        addBox(g, 2.6, 8.8, 5, width * 0.24, 0, 0, mats.concreteExposed);
        addBox(g, width * 0.76, 1.8, 8, 0, 7.6, 0, mats.concreteLight);
        addBox(g, width * 0.72, 0.45, 0.6, 0, 8.2, 4.1, mats.terracotta);
        break;
      }

      case 'academic_lab': {
        g.add(extrudeFootprint(shape, h - 0.8, 0.55, mats.concreteExposed, 14, 10));
        g.add(extrudeFootprint(shape, 0.8, h - 0.25, mats.steelDark, 14, 4, 1.02));
        break;
      }

      default: {
        // Real Academic Blocks A/B/C, CS/EE, MSME, BioMed, Chemistry, Math/Physics/LA, MSH, Guest House
        const isAcad = b.category === 'Academic';
        const facMat = isAcad ? mats.academicWindowWall : mats.hostelFacadeWarm;
        g.add(extrudeFootprint(shape, h - 1.0, 0.55, facMat, 16, 14));
        g.add(extrudeFootprint(shape, 0.9, h - 0.45, mats.concreteLight, 16, 4, 1.03));
        if (isAcad) {
          addBox(g, width * 0.38, 0.4, depth * 0.36, 0, h + 0.48, 0, mats.solarPanel);
        }
        addBox(g, width * 0.65, 0.45, 0.22, 0, h * 0.55, depth * 0.5, mats.windowGlowMat);
        break;
      }
    }
  }

  g.name = b.id;
  addShadowFlags(g, b.status !== 'PROPOSED', true);

  // Layer-1 invisible raycast proxy box
  const proxyGeo = new THREE.BoxGeometry(
    Math.max(12, width + 3),
    Math.max(6, h + 2),
    Math.max(12, depth + 3)
  );
  const proxyMesh = new THREE.Mesh(proxyGeo, new THREE.MeshBasicMaterial({ visible: false }));
  proxyMesh.position.set(0, Math.max(6, h + 2) / 2, 0);
  proxyMesh.layers.set(1);
  proxyMesh.userData.buildingId = b.id;
  g.add(proxyMesh);

  // Ground selection highlight ring
  const ringR = Math.max(14, Math.max(width, depth) * 0.62);
  const ringGeo = new THREE.RingGeometry(ringR, ringR + 2.4, 48);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const highlightRing = new THREE.Mesh(ringGeo, ringMat);
  highlightRing.position.y = 0.55;
  g.add(highlightRing);

  return { building: b, group: g, proxyMesh, highlightRing };
}
