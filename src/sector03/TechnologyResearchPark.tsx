import * as THREE from 'three';
import { SECTOR_03_BUILDINGS } from './sector03Data';
import type { Sector03Materials } from './sector03Materials';

/**
 * Technology Research Park (TRP) — OSM way/1110938615 (-391.78, 366.31).
 * Official profile: ~150,000 sq.ft, interconnected varying-height tower/lab
 * blocks, cantilevered floor slabs (0.6-1.5 m), exposed concrete + glazing,
 * covered connecting corridors, and tensile fabric courtyard canopies.
 */
export function buildTechnologyResearchPark(mats: Sector03Materials): THREE.Group {
  const trp = SECTOR_03_BUILDINGS.find((b) => b.id === 'IITH-OSM-1110938615')!;
  const g = new THREE.Group();
  g.name = 'Technology_Research_Park_TRP';
  g.userData = { entityId: trp.id, selectable: true };

  // Exact surveyed OSM podium slab (way/1110938615)
  const shape = new THREE.Shape();
  trp.footprint.forEach((p, i) => {
    if (i === 0) shape.moveTo(p.x, -p.z);
    else shape.lineTo(p.x, -p.z);
  });
  shape.closePath();
  const podGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.75, bevelEnabled: false });
  podGeo.rotateX(-Math.PI / 2);
  const pod = new THREE.Mesh(podGeo, mats.plazaStone);
  pod.position.y = 0.04;
  pod.receiveShadow = true;
  pod.userData = { entityId: trp.id, selectable: true };
  g.add(pod);

  const cx = trp.position.x; // -391.78
  const cz = trp.position.z; // 366.31

  // Modular cluster of interconnected varying-height lab/tower blocks around central courtyard
  const blocks: Array<{ dx: number; dz: number; w: number; d: number; floors: number }> = [
    { dx: -36, dz: -16, w: 28, d: 24, floors: 5 },
    { dx: -36, dz: 14, w: 26, d: 24, floors: 4 },
    { dx: -6, dz: -18, w: 24, d: 22, floors: 4 },
    { dx: 24, dz: -18, w: 26, d: 24, floors: 5 },
    { dx: 34, dz: 12, w: 24, d: 26, floors: 3 },
    { dx: -2, dz: 18, w: 30, d: 20, floors: 3 },
  ];

  const floorH = 3.85;
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const totalH = b.floors * floorH;
    const bg = new THREE.Group();
    bg.position.set(cx + b.dx, 0.75, cz + b.dz);
    bg.userData = { entityId: trp.id, selectable: true };

    // Inner glazed structural core
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(b.w - 1.6, totalH, b.d - 1.6),
      mats.trpGlass
    );
    core.position.y = totalH / 2;
    core.castShadow = true;
    core.receiveShadow = true;
    core.userData = { entityId: trp.id, selectable: true };
    bg.add(core);

    // Cantilevered exposed concrete floor slabs (0.6-1.5 m projection)
    for (let f = 1; f <= b.floors; f++) {
      const cant = f === b.floors ? 1.5 : 1.05;
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(b.w + cant * 2, 0.42, b.d + cant * 2),
        mats.trpConcrete
      );
      slab.position.y = f * floorH;
      slab.castShadow = true;
      slab.receiveShadow = true;
      slab.userData = { entityId: trp.id, selectable: true };
      bg.add(slab);
    }

    // Exterior graphite vertical fins / frame columns
    for (const sx of [-b.w / 2 + 0.5, 0, b.w / 2 - 0.5]) {
      for (const sz of [-b.d / 2 + 0.5, b.d / 2 - 0.5]) {
        const col = new THREE.Mesh(
          new THREE.BoxGeometry(0.95, totalH, 0.95),
          mats.trpAccent
        );
        col.position.set(sx, totalH / 2, sz);
        col.castShadow = true;
        bg.add(col);
      }
    }

    // Rooftop mechanical parapet box
    const mech = new THREE.Mesh(
      new THREE.BoxGeometry(b.w * 0.45, 1.9, b.d * 0.45),
      mats.trpAccent
    );
    mech.position.set(0, totalH + 1.15, 0);
    mech.castShadow = true;
    bg.add(mech);

    g.add(bg);
  }

  // Central courtyard white tensile fabric shade sails (documented TRP signature)
  for (const [tx, tz] of [[cx + 4, cz], [cx - 12, cz + 2]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 9.2, 8), mats.brushedSteel);
    pole.position.set(tx, 5.2, tz);
    pole.castShadow = true;
    g.add(pole);

    const canopy = new THREE.Mesh(new THREE.ConeGeometry(8.8, 2.2, 6, 1, true), mats.trpCanopy);
    canopy.position.set(tx, 8.6, tz);
    canopy.rotation.x = Math.PI; // inverted funnel tensile canopy
    canopy.castShadow = true;
    g.add(canopy);
  }

  // Glass-and-steel east research entrance canopy facing Main Road IITH (-320, 366)
  const entrance = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.42, 18), mats.trpGlass);
  entrance.position.set(cx + 54, 4.9, cz);
  entrance.castShadow = true;
  g.add(entrance);
  for (const sz of [-7.5, 7.5]) {
    const ec = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 4.6, 8), mats.darkSteel);
    ec.position.set(cx + 58.2, 2.5, cz + sz);
    g.add(ec);
  }

  return g;
}
