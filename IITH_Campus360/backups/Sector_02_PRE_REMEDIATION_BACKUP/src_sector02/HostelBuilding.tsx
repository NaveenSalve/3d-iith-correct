import * as THREE from 'three';
import {
  extrudeWorldPolygon,
  getPolygonEdges,
  tagSelectable,
} from './geometryUtils';
import type { Sector02MaterialSet } from './sector02Materials';
import type { Sector02BuildingRecord } from './types';

/**
 * GMP 10-storey New Hostel ("leaf" concept):
 * - White plastered curved shell walls
 * - Signature rust-red precast vertical louvers angled at 45 degrees
 * - Permeable ground-floor stilt arcade
 * - Recessed dark glazing & continuous horizontal balcony slabs
 * - Flat gravel terrace with parapet & solar hot-water collector banks
 */
function buildGmpNewHostel(
  mats: Sector02MaterialSet,
  rec: Sector02BuildingRecord
): THREE.Group {
  const g = new THREE.Group();
  g.name = `${rec.id}_${rec.shortName.replace(/\s+/g, '_')}`;
  const ox = rec.position.x;
  const oz = rec.position.z;
  g.position.set(ox, 0, oz);

  const floors = rec.floors;
  const stiltH = 3.9;
  const upperH = rec.heightM - stiltH;
  const floorH = upperH / (floors - 1);

  // Ground plinth pad matching exact footprint
  const plinth = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 0.35, 0, ox, oz, -0.35, 6),
    mats.courtyardStone
  );
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  // Permeable ground-floor recessed lobby core (creates open stilt/arcade depth)
  const gfCore = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, stiltH - 0.35, 0.35, ox, oz, 2.2, 8),
    mats.oldRecess
  );
  gfCore.castShadow = true;
  gfCore.receiveShadow = true;
  g.add(gfCore);

  // Structural ground-floor stilt columns around perimeter
  const edges = getPolygonEdges(rec.polygon, ox, oz);
  const colGeom = new THREE.CylinderGeometry(0.32, 0.36, stiltH - 0.25, 8);
  const colPositions: [number, number][] = [];
  for (const e of edges) {
    if (e.len < 2.5) continue;
    const count = Math.max(1, Math.floor(e.len / 5.5));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      colPositions.push([
        e.ax + (e.bx - e.ax) * t - e.nx * 0.55,
        e.az + (e.bz - e.az) * t - e.nz * 0.55,
      ]);
    }
  }
  const colInst = new THREE.InstancedMesh(colGeom, mats.gmpWhitePlaster, Math.max(1, colPositions.length));
  colInst.castShadow = true;
  colInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  colPositions.forEach(([x, z], i) => {
    dummy.position.set(x, 0.35 + (stiltH - 0.35) / 2, z);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    colInst.setMatrixAt(i, dummy.matrix);
  });
  colInst.instanceMatrix.needsUpdate = true;
  g.add(colInst);

  // Recessed interior glazed core rising floors 2–10
  const glazingCore = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, upperH - 0.4, stiltH, ox, oz, 1.35, 8),
    mats.windowInteriorGlow
  );
  glazingCore.castShadow = false;
  glazingCore.receiveShadow = false;
  g.add(glazingCore);

  // White plastered outer shell parapet & slab rings (iconic white horizontal bands)
  const bandGeom = extrudeWorldPolygon(rec.polygon, 0.58, 0, ox, oz, 0.05, 10);
  const bandInst = new THREE.InstancedMesh(bandGeom, mats.gmpWhitePlaster, floors);
  bandInst.castShadow = true;
  bandInst.receiveShadow = true;
  for (let f = 0; f < floors; f++) {
    dummy.position.set(0, stiltH + f * floorH - 0.25, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    bandInst.setMatrixAt(f, dummy.matrix);
  }
  bandInst.instanceMatrix.needsUpdate = true;
  g.add(bandInst);

  // Subtle solid white end-shear walls along the short leaf ends
  const endWallGroup = new THREE.Group();
  for (const e of edges) {
    if (e.len < 6.5 || e.len > 14.5) continue;
    const wMesh = new THREE.Mesh(
      new THREE.BoxGeometry(e.len * 0.96, upperH + 0.35, 0.65),
      mats.gmpWhitePlaster
    );
    wMesh.position.set(e.mx - e.nx * 0.25, stiltH + upperH / 2, e.mz - e.nz * 0.25);
    wMesh.rotation.y = e.angleY;
    wMesh.castShadow = true;
    wMesh.receiveShadow = true;
    endWallGroup.add(wMesh);
  }
  g.add(endWallGroup);

  // Signature GMP rust-red precast vertical louvers angled at 45° along long curved facades
  const louverSpecs: { x: number; z: number; ry: number; h: number }[] = [];
  for (const e of edges) {
    if (e.len < 2.2) continue;
    // Skip solid end-caps to preserve white-vs-red leaf contrast
    if (e.len >= 6.5 && e.len <= 14.5) continue;
    // Variable density mimicking GMP bedroom (tight) vs study/corridor (wider) rhythm
    const step = e.len > 8 ? 1.55 : 2.15;
    const n = Math.max(1, Math.floor(e.len / step));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const lx = e.ax + (e.bx - e.ax) * t + e.nx * 0.14;
      const lz = e.az + (e.bz - e.az) * t + e.nz * 0.14;
      louverSpecs.push({
        x: lx,
        z: lz,
        ry: e.angleY + Math.PI / 4, // 45-degree angled fins
        h: upperH - 0.15,
      });
    }
  }
  if (louverSpecs.length > 0) {
    const finGeom = new THREE.BoxGeometry(0.16, 1, 0.68);
    const finInst = new THREE.InstancedMesh(finGeom, mats.gmpRedLouver, louverSpecs.length);
    finInst.castShadow = true;
    finInst.receiveShadow = true;
    louverSpecs.forEach((s, i) => {
      dummy.position.set(s.x, stiltH + s.h / 2, s.z);
      dummy.rotation.set(0, s.ry, 0);
      dummy.scale.set(1, s.h, 1);
      dummy.updateMatrix();
      finInst.setMatrixAt(i, dummy.matrix);
    });
    dummy.scale.set(1, 1, 1);
    finInst.instanceMatrix.needsUpdate = true;
    g.add(finInst);
  }

  // Roof deck, raised white parapet rim, and stair/lift penthouse core
  const roofTopY = stiltH + upperH;
  const roofDeck = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 0.35, roofTopY, ox, oz, 0.35, 10),
    mats.roofMembrane
  );
  roofDeck.receiveShadow = true;
  g.add(roofDeck);

  // Lift & staircase core penthouse + rust-red crown band
  const coreW = Math.min(8.5, rec.bbox.widthM * 0.28);
  const coreD = Math.min(7.5, rec.bbox.depthM * 0.28);
  const penthouse = new THREE.Mesh(
    new THREE.BoxGeometry(coreW, 3.2, coreD),
    mats.gmpWhitePlaster
  );
  penthouse.position.set(0, roofTopY + 1.9, 0);
  penthouse.castShadow = true;
  penthouse.receiveShadow = true;
  g.add(penthouse);

  const crown = new THREE.Mesh(
    new THREE.BoxGeometry(coreW + 0.3, 0.48, coreD + 0.3),
    mats.gmpRedAccent
  );
  crown.position.set(0, roofTopY + 3.45, 0);
  g.add(crown);

  // Rooftop solar water heater racks (typical IITH hostels)
  const panelW = Math.min(5.2, rec.bbox.widthM * 0.18);
  for (const side of [-1, 1]) {
    const offX = rec.bbox.widthM > rec.bbox.depthM ? side * (rec.bbox.widthM * 0.26) : 0;
    const offZ = rec.bbox.widthM > rec.bbox.depthM ? 0 : side * (rec.bbox.depthM * 0.26);
    const solar = new THREE.Mesh(new THREE.BoxGeometry(panelW, 0.16, 2.8), mats.solarPanel);
    solar.position.set(offX, roofTopY + 1.05, offZ);
    solar.rotation.x = 0.28;
    solar.castShadow = true;
    g.add(solar);
  }

  tagSelectable(g, rec.id, 'building');
  return g;
}

/**
 * Classic 6-storey Old Hostel (Aryabhatta, Bhaskara, Blocks C–H incl. Kautilya & Varahamihira):
 * - Fair-faced board-formed warm grey concrete (NO GMP red louvers!)
 * - Deep horizontal sun-breaker slabs & recessed veranda corridors
 * - Ground-floor entrance porch & rooftop utility/solar deck
 */
function buildOldHostel(
  mats: Sector02MaterialSet,
  rec: Sector02BuildingRecord
): THREE.Group {
  const g = new THREE.Group();
  g.name = `${rec.id}_${rec.shortName.replace(/\s+/g, '_')}`;
  const ox = rec.position.x;
  const oz = rec.position.z;
  g.position.set(ox, 0, oz);

  const floors = rec.floors;
  const totalH = rec.heightM;
  const floorH = totalH / floors;

  // Plinth
  const plinth = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 0.45, 0, ox, oz, -0.35, 6),
    mats.courtyardStone
  );
  plinth.receiveShadow = true;
  plinth.castShadow = true;
  g.add(plinth);

  // Recessed glazed/shaded interior volume
  const core = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, totalH - 0.6, 0.45, ox, oz, 1.05, 8),
    mats.windowInteriorGlow
  );
  core.castShadow = true;
  core.receiveShadow = true;
  g.add(core);

  // Horizontal concrete chajja / veranda floor slabs
  const slabGeom = extrudeWorldPolygon(rec.polygon, 0.55, 0, ox, oz, 0.05, 10);
  const slabInst = new THREE.InstancedMesh(slabGeom, mats.oldSlabEdge, floors + 1);
  slabInst.castShadow = true;
  slabInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let f = 0; f <= floors; f++) {
    dummy.position.set(0, 0.45 + f * (floorH - 0.08), 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    slabInst.setMatrixAt(f, dummy.matrix);
  }
  slabInst.instanceMatrix.needsUpdate = true;
  g.add(slabInst);

  // Vertical concrete shear piers around perimeter
  const edges = getPolygonEdges(rec.polygon, ox, oz);
  const pierGeom = new THREE.BoxGeometry(0.65, totalH - 0.4, 0.9);
  const piers: { x: number; z: number; ry: number }[] = [];
  for (const e of edges) {
    if (e.len < 2.2) continue;
    const count = Math.max(1, Math.floor(e.len / 4.8));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      piers.push({
        x: e.ax + (e.bx - e.ax) * t - e.nx * 0.35,
        z: e.az + (e.bz - e.az) * t - e.nz * 0.35,
        ry: e.angleY,
      });
    }
  }
  if (piers.length > 0) {
    const pierInst = new THREE.InstancedMesh(pierGeom, mats.oldConcrete, piers.length);
    pierInst.castShadow = true;
    pierInst.receiveShadow = true;
    piers.forEach((p, i) => {
      dummy.position.set(p.x, 0.45 + (totalH - 0.4) / 2, p.z);
      dummy.rotation.set(0, p.ry, 0);
      dummy.updateMatrix();
      pierInst.setMatrixAt(i, dummy.matrix);
    });
    pierInst.instanceMatrix.needsUpdate = true;
    g.add(pierInst);
  }

  // Roof deck, stair tower & cylindrical overhead water tank
  const roofY = 0.45 + floors * (floorH - 0.08) + 0.4;
  const roof = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 0.3, roofY, ox, oz, 0.3, 10),
    mats.roofMembrane
  );
  roof.receiveShadow = true;
  g.add(roof);

  const stair = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.8, 5.2), mats.oldConcrete);
  stair.position.set(0, roofY + 1.6, 0);
  stair.castShadow = true;
  g.add(stair);

  const tank = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.4, 2.1, 14),
    mats.oldSlabEdge
  );
  tank.position.set(0, roofY + 3.9, 0);
  tank.castShadow = true;
  g.add(tank);

  // Subtle amber edge marker only on unnamed PARTIALLY_VERIFIED Blocks C, D, F, G
  if (rec.status === 'PARTIALLY_VERIFIED') {
    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(6.1, 0.28, 5.5),
      mats.kioskAccentAmber
    );
    trim.position.set(0, roofY + 3.05, 0);
    g.add(trim);
  }

  tagSelectable(g, rec.id, 'building');
  return g;
}

/**
 * Curved 6-storey Old Girls Hostels — Maitreyi (Block I) & Gargi (Block J).
 * Light warm plaster curved shells with shaded veranda bands (distinct from GMP red louvers).
 */
function buildOldGirlsHostel(
  mats: Sector02MaterialSet,
  rec: Sector02BuildingRecord
): THREE.Group {
  const g = new THREE.Group();
  g.name = `${rec.id}_${rec.shortName.replace(/\s+/g, '_')}`;
  const ox = rec.position.x;
  const oz = rec.position.z;
  g.position.set(ox, 0, oz);

  const floors = rec.floors;
  const totalH = rec.heightM;
  const floorH = totalH / floors;

  const plinth = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 0.4, 0, ox, oz, -0.35, 6),
    mats.courtyardStone
  );
  plinth.receiveShadow = true;
  g.add(plinth);

  const core = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, totalH - 0.5, 0.4, ox, oz, 1.0, 8),
    mats.windowInteriorGlow
  );
  core.castShadow = true;
  core.receiveShadow = true;
  g.add(core);

  // Smooth curved horizontal balcony rings
  const ringGeom = extrudeWorldPolygon(rec.polygon, 0.85, 0, ox, oz, 0.05, 10);
  const ringInst = new THREE.InstancedMesh(ringGeom, mats.oldGirlsPlaster, floors + 1);
  ringInst.castShadow = true;
  ringInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let f = 0; f <= floors; f++) {
    dummy.position.set(0, 0.4 + f * (floorH - 0.14), 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    ringInst.setMatrixAt(f, dummy.matrix);
  }
  ringInst.instanceMatrix.needsUpdate = true;
  g.add(ringInst);

  // Glass veranda railing ribbon around every level
  const glassRibbonGeom = extrudeWorldPolygon(rec.polygon, 0.9, 0, ox, oz, 0.12, 10);
  const railInst = new THREE.InstancedMesh(glassRibbonGeom, mats.glassBalcony, floors);
  for (let f = 0; f < floors; f++) {
    dummy.position.set(0, 0.4 + f * (floorH - 0.14) + 0.85, 0);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    railInst.setMatrixAt(f, dummy.matrix);
  }
  railInst.instanceMatrix.needsUpdate = true;
  g.add(railInst);

  // Roof deck & subtle penthouse
  const roofY = 0.4 + floors * (floorH - 0.14) + 0.65;
  const roof = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 0.3, roofY, ox, oz, 0.35, 10),
    mats.roofMembrane
  );
  roof.receiveShadow = true;
  g.add(roof);

  const ph = new THREE.Mesh(new THREE.BoxGeometry(6.4, 2.7, 5.2), mats.oldGirlsTrim);
  ph.position.set(0, roofY + 1.5, 0);
  ph.castShadow = true;
  g.add(ph);

  tagSelectable(g, rec.id, 'building');
  return g;
}

/**
 * Additional / Compound Blockouts (Kapila compound, duplicate Ramanuja east box)
 * Kept intentionally neutral and transparent where OSM tags are ambiguous.
 */
function buildAdditionalOrAmenity(
  mats: Sector02MaterialSet,
  rec: Sector02BuildingRecord
): THREE.Group {
  const g = new THREE.Group();
  g.name = `${rec.id}_${rec.shortName.replace(/\s+/g, '_')}`;
  const ox = rec.position.x;
  const oz = rec.position.z;
  g.position.set(ox, 0, oz);

  if (rec.id === 'IITH-RES-ADD-01') {
    // Kapila compound polygon (126x127m): render compound site pad + realistic L/courtyard wings inside
    const pad = new THREE.Mesh(
      extrudeWorldPolygon(rec.polygon, 0.3, 0, ox, oz, 0, 12),
      mats.courtyardStone
    );
    pad.receiveShadow = true;
    g.add(pad);

    const w = rec.bbox.widthM * 0.72;
    const d = rec.bbox.depthM * 0.72;
    const wingThickness = 15;
    const wingH = Math.min(28, rec.heightM * 0.8);
    const wingSpecs: [number, number, number, number][] = [
      [0, -d / 2 + wingThickness / 2, w, wingThickness],
      [0, d / 2 - wingThickness / 2, w, wingThickness],
      [-w / 2 + wingThickness / 2, 0, wingThickness, d - wingThickness * 2],
      [w / 2 - wingThickness / 2, 0, wingThickness, d - wingThickness * 2],
    ];
    for (const [wx, wz, bw, bd] of wingSpecs) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(bw, wingH, bd), mats.kapilaCompound);
      m.position.set(wx, 0.3 + wingH / 2, wz);
      m.castShadow = true;
      m.receiveShadow = true;
      g.add(m);
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(bw + 0.5, 0.65, bd + 0.5),
        mats.oldSlabEdge
      );
      band.position.set(wx, 0.3 + wingH, wz);
      g.add(band);
    }
    // Central lawn court
    const courtLawn = new THREE.Mesh(
      new THREE.PlaneGeometry(w - wingThickness * 2.2, d - wingThickness * 2.2),
      mats.lawn
    );
    courtLawn.rotation.x = -Math.PI / 2;
    courtLawn.position.y = 0.34;
    courtLawn.receiveShadow = true;
    g.add(courtLawn);

    tagSelectable(g, rec.id, 'building');
    return g;
  }

  if (rec.status === 'PENDING_VERIFICATION') {
    // Duplicate east Ramanuja footprint — translucent blockout with amber wireframe outline
    const geom = extrudeWorldPolygon(rec.polygon, rec.heightM * 0.85, 0, ox, oz, 0, 10);
    const mesh = new THREE.Mesh(geom, mats.pendingBlockout);
    mesh.receiveShadow = true;
    g.add(mesh);
    const edgesGeom = new THREE.EdgesGeometry(geom);
    const wire = new THREE.LineSegments(edgesGeom, mats.pendingWire);
    g.add(wire);
    tagSelectable(g, rec.id, 'building');
    return g;
  }

  // Verified amenities: Tinker's Lab (1F), Recreation Room (2F), Gym (2F)
  const plinth = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 0.3, 0, ox, oz, -0.25, 6),
    mats.courtyardStone
  );
  plinth.receiveShadow = true;
  g.add(plinth);

  const shell = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, rec.heightM - 0.3, 0.3, ox, oz, 0, 8),
    mats.hcuFacade
  );
  shell.castShadow = true;
  shell.receiveShadow = true;
  g.add(shell);

  const glazing = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, Math.max(1.8, rec.heightM * 0.35), 1.0, ox, oz, -0.06, 8),
    mats.glassWindow
  );
  g.add(glazing);

  const roof = new THREE.Mesh(
    extrudeWorldPolygon(rec.polygon, 0.45, rec.heightM, ox, oz, -0.35, 8),
    mats.messRoofMetal
  );
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  tagSelectable(g, rec.id, 'building');
  return g;
}

export function buildHostelBuilding(
  mats: Sector02MaterialSet,
  rec: Sector02BuildingRecord
): THREE.Group {
  if (rec.cluster === 'new_hostels') return buildGmpNewHostel(mats, rec);
  if (rec.cluster === 'old_hostels' && rec.category !== 'Amenity') {
    return buildOldHostel(mats, rec);
  }
  if (rec.cluster === 'old_girls_hostels') return buildOldGirlsHostel(mats, rec);
  return buildAdditionalOrAmenity(mats, rec);
}

export function HostelBuilding({
  record,
  materials,
}: {
  record: Sector02BuildingRecord;
  materials: Sector02MaterialSet;
}) {
  // Architectural geometry is mounted inside the pure Three.js Sector02Scene group.
  void buildHostelBuilding;
  void record;
  void materials;
  return null;
}
