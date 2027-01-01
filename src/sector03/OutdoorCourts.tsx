import * as THREE from 'three';
import { SECTOR_03_SPORTS } from './sector03Data';
import type { Sector03Materials } from './sector03Materials';

export function buildOutdoorCourts(mats: Sector03Materials): THREE.Group {
  const g = new THREE.Group();
  g.name = 'Old_Sports_Outdoor_Courts';

  const courtIds = [
    'IITH-OSM-1214028279', // Badminton, TT, Squash
    'IITH-OSM-1214028280', // Lawn Tennis
    'IITH-OSM-1214028281', // Volleyball
    'IITH-OSM-1214028282', // Basketball
  ];

  for (const id of courtIds) {
    const c = SECTOR_03_SPORTS.find((s) => s.id === id);
    if (!c) continue;
    const cg = new THREE.Group();
    cg.name = `Court_${c.sport}`;
    cg.userData = { entityId: c.id, selectable: true };

    const shape = new THREE.Shape();
    c.footprint.forEach((p, idx) => {
      if (idx === 0) shape.moveTo(p.x, -p.z);
      else shape.lineTo(p.x, -p.z);
    });
    shape.closePath();

    const surfaceMat =
      c.sport === 'tennis'
        ? mats.courtGreen
        : c.sport === 'basketball'
        ? mats.courtBlue
        : c.sport === 'volleyball'
        ? mats.courtClay
        : mats.courtGreen;

    const padGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.18, bevelEnabled: false });
    padGeo.rotateX(-Math.PI / 2);
    const pad = new THREE.Mesh(padGeo, surfaceMat);
    pad.position.y = 0.03;
    pad.receiveShadow = true;
    pad.userData = { entityId: c.id, selectable: true };
    cg.add(pad);

    // Inner painted play rectangle
    const iw = Math.max(8, c.dimensions.width - 4.5);
    const idp = Math.max(12, c.dimensions.depth - 5.0);
    const cx = c.position.x;
    const cz = c.position.z;
    const rectPts = [
      new THREE.Vector3(cx - iw / 2, 0.24, cz - idp / 2),
      new THREE.Vector3(cx + iw / 2, 0.24, cz - idp / 2),
      new THREE.Vector3(cx + iw / 2, 0.24, cz + idp / 2),
      new THREE.Vector3(cx - iw / 2, 0.24, cz + idp / 2),
      new THREE.Vector3(cx - iw / 2, 0.24, cz - idp / 2),
    ];
    const lm = new THREE.LineBasicMaterial({ color: 0xffffff });
    lm.name = `Court_Line_${c.sport}`;
    cg.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(rectPts), lm));

    // Sport-specific vertical fixtures
    if (c.sport === 'basketball') {
      for (const s of [-1, 1]) {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 3.6, 8), mats.darkSteel);
        pole.position.set(cx, 1.9, cz + s * (idp / 2 + 0.5));
        pole.castShadow = true;
        cg.add(pole);
        const board = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.1, 0.12), mats.courtLine);
        board.position.set(cx, 3.3, cz + s * (idp / 2 + 0.15));
        cg.add(board);
      }
    } else if (c.sport === 'tennis' || c.sport === 'volleyball') {
      const netH = c.sport === 'volleyball' ? 2.43 : 1.07;
      for (const s of [-1, 1]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, netH + 0.3, 6), mats.darkSteel);
        post.position.set(cx + s * (iw / 2 - 0.3), netH / 2 + 0.15, cz);
        cg.add(post);
      }
      const net = new THREE.Mesh(new THREE.PlaneGeometry(iw - 0.6, netH * 0.45), mats.fenceMesh);
      net.position.set(cx, netH - netH * 0.2, cz);
      cg.add(net);
    }

    // Corner perimeter chain-link fence panels (lightweight open silhouette)
    if (c.sport === 'tennis' || c.sport === 'basketball') {
      for (const s of [-1, 1]) {
        const fPanel = new THREE.Mesh(new THREE.BoxGeometry(c.dimensions.width, 3.2, 0.08), mats.fenceMesh);
        fPanel.position.set(cx, 1.6, cz + s * (c.dimensions.depth / 2));
        cg.add(fPanel);
      }
    }

    g.add(cg);
  }

  return g;
}
