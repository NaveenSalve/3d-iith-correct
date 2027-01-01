import * as THREE from 'three';
import { SECTOR_03_BUILDINGS } from './sector03Data';
import { buildIndoorGymnasium } from './IndoorGymnasium';
import { buildCulturalActivityBuilding } from './CulturalActivityBuilding';
import type { Sector03Materials } from './sector03Materials';

export function buildSportsCulturalComplex(mats: Sector03Materials): THREE.Group {
  const sncc = SECTOR_03_BUILDINGS.find((b) => b.id === 'IITH-OSM-1242150847')!;
  const group = new THREE.Group();
  group.name = 'SNCC_Sports_and_Cultural_Complex';
  group.userData = { entityId: sncc.id, selectable: true };

  // Exact surveyed OSM footprint plaza slab (way/1242150847)
  const shape = new THREE.Shape();
  sncc.footprint.forEach((p, idx) => {
    if (idx === 0) shape.moveTo(p.x, -p.z);
    else shape.lineTo(p.x, -p.z);
  });
  shape.closePath();

  const padGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.32, bevelEnabled: false });
  padGeo.rotateX(-Math.PI / 2);
  const pad = new THREE.Mesh(padGeo, mats.plazaStone);
  pad.position.y = 0.04;
  pad.receiveShadow = true;
  pad.userData = { entityId: sncc.id, selectable: true };
  group.add(pad);

  // Three distinctive folded-plate indoor gymnasium halls
  group.add(
    buildIndoorGymnasium(
      {
        id: 'IITH-S03-SNCC-GYM-1',
        name: 'SNCC_Gymnasium_1_West',
        x: -41,
        z: -1126,
        width: 58,
        depth: 46,
        wallHeight: 9.2,
        ridgeRise: 5.2,
        foldCount: 7,
      },
      mats
    )
  );
  group.add(
    buildIndoorGymnasium(
      {
        id: 'IITH-S03-SNCC-GYM-2',
        name: 'SNCC_Gymnasium_2_Central',
        x: -41,
        z: -1064,
        width: 58,
        depth: 46,
        wallHeight: 9.8,
        ridgeRise: 5.8,
        foldCount: 7,
      },
      mats
    )
  );
  group.add(
    buildIndoorGymnasium(
      {
        id: 'IITH-S03-SNCC-GYM-3',
        name: 'SNCC_Gymnasium_3_East',
        x: 35,
        z: -1068,
        width: 52,
        depth: 48,
        wallHeight: 9.0,
        ridgeRise: 5.0,
        foldCount: 6,
      },
      mats
    )
  );

  // Cultural Club Activity Building
  group.add(buildCulturalActivityBuilding(mats));

  // Covered connecting walkways / concrete arcades linking all 4 SNCC buildings
  const walkwayConfigs: Array<[number, number, number, number]> = [
    [-41, -1095, 10, 18], // Gym 1 <-> Gym 2
    [-4, -1066, 20, 12],  // Gym 2 <-> Gym 3
    [-41, -1036, 12, 16], // Gym 2 <-> Cultural
    [22, -1038, 12, 18],  // Gym 3 <-> Cultural
  ];
  for (let i = 0; i < walkwayConfigs.length; i++) {
    const [wx, wz, ww, wd] = walkwayConfigs[i];
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(ww, 0.55, wd),
      mats.snccRoofShadow
    );
    roof.position.set(wx, 5.2, wz);
    roof.castShadow = true;
    roof.receiveShadow = true;
    group.add(roof);

    for (const sx of [-ww * 0.42, ww * 0.42]) {
      for (const sz of [-wd * 0.4, wd * 0.4]) {
        const col = new THREE.Mesh(
          new THREE.CylinderGeometry(0.24, 0.28, 4.9, 8),
          mats.snccConcrete
        );
        col.position.set(wx + sx, 2.75, wz + sz);
        col.castShadow = true;
        group.add(col);
      }
    }
  }

  return group;
}
