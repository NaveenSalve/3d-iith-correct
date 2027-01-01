import * as THREE from 'three';
import type { Sector03Materials } from './sector03Materials';

export function buildSwimmingPool(mats: Sector03Materials): THREE.Group {
  const id = 'IITH-S03-POOL-01';
  const g = new THREE.Group();
  g.name = 'SNCC_Swimming_Pool_Complex';
  g.userData = { entityId: id, selectable: true };
  g.position.set(36, 0, -1134);

  // Raised tiled deck perimeter (52 × 27 m)
  const deck = new THREE.Mesh(new THREE.BoxGeometry(52, 0.42, 27), mats.poolDeck);
  deck.position.y = 0.21;
  deck.receiveShadow = true;
  deck.userData = { entityId: id, selectable: true };
  g.add(deck);

  // Sunken visual tile basin border (44 × 20 m competition pool)
  const basin = new THREE.Mesh(new THREE.BoxGeometry(44.8, 0.44, 20.8), mats.poolTile);
  basin.position.y = 0.23;
  basin.userData = { entityId: id, selectable: true };
  g.add(basin);

  // Water surface
  const water = new THREE.Mesh(new THREE.PlaneGeometry(43.2, 19.6), mats.poolWater);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.48;
  water.receiveShadow = true;
  water.userData = { entityId: id, selectable: true };
  g.add(water);

  // 8 dark lane lines + floating lane ropes
  for (let i = 0; i < 8; i++) {
    const lz = -8.4 + i * 2.4;
    const laneLine = new THREE.Mesh(
      new THREE.PlaneGeometry(40.2, 0.18),
      mats.darkSteel
    );
    laneLine.rotation.x = -Math.PI / 2;
    laneLine.position.set(0, 0.46, lz);
    g.add(laneLine);

    if (i < 7) {
      const rope = new THREE.Mesh(
        new THREE.CylinderGeometry(0.06, 0.06, 42.6, 6),
        i % 2 === 0 ? mats.tihanHazard : mats.courtLine
      );
      rope.rotation.z = Math.PI / 2;
      rope.position.set(0, 0.52, lz + 1.2);
      g.add(rope);
    }

    // Starting block at west end
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.52, 0.65),
      mats.brushedSteel
    );
    block.position.set(-22.2, 0.68, lz);
    block.castShadow = true;
    g.add(block);
  }

  // Shaded spectator canopy along north edge of deck
  const canopyRoof = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.3, 4.6),
    mats.snccRoofShadow
  );
  canopyRoof.position.set(0, 4.2, -12.4);
  canopyRoof.castShadow = true;
  g.add(canopyRoof);

  for (let i = 0; i < 6; i++) {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 4.0, 8),
      mats.darkSteel
    );
    post.position.set(-15 + i * 6, 2.2, -12.4);
    post.castShadow = true;
    g.add(post);
  }

  // Low glass/steel safety balustrade on south/east perimeter
  const railS = new THREE.Mesh(new THREE.BoxGeometry(51, 0.9, 0.12), mats.fenceMesh);
  railS.position.set(0, 0.85, 13.2);
  g.add(railS);
  const railE = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.9, 26), mats.fenceMesh);
  railE.position.set(25.7, 0.85, 0);
  g.add(railE);

  return g;
}
