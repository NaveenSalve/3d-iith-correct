import * as THREE from 'three';
import { SECTOR_03_SPORTS } from './sector03Data';
import type { Sector03Materials } from './sector03Materials';

export function buildAthleticsTrack(mats: Sector03Materials): THREE.Group {
  const track = SECTOR_03_SPORTS.find((s) => s.id === 'IITH-OSM-1242150845')!;
  const g = new THREE.Group();
  g.name = 'Athletics_Track_400m_SNCC';
  g.userData = { entityId: track.id, selectable: true };
  g.position.set(track.position.x, 0, track.position.z);

  // Standard 400m stadium oval fit cleanly inside OSM way/1242150845 (111.57 x 192.42 m)
  const straightHalf = 42.2;
  const outerR = 46.5;
  const innerR = 36.2;

  const stadiumPath = (r: number) => {
    const s = new THREE.Shape();
    s.moveTo(-r, -straightHalf);
    s.lineTo(-r, straightHalf);
    s.absarc(0, straightHalf, r, Math.PI, 0, true);
    s.lineTo(r, -straightHalf);
    s.absarc(0, -straightHalf, r, 0, Math.PI, true);
    s.closePath();
    return s;
  };

  // Perimeter curb apron
  const apronGeo = new THREE.ExtrudeGeometry(stadiumPath(outerR + 3.2), { depth: 0.14, bevelEnabled: false, curveSegments: 28 });
  apronGeo.rotateX(-Math.PI / 2);
  const apron = new THREE.Mesh(apronGeo, mats.plazaStone);
  apron.position.y = 0.02;
  apron.receiveShadow = true;
  apron.userData = { entityId: track.id, selectable: true };
  g.add(apron);

  // Synthetic terracotta running track ring
  const ringShape = stadiumPath(outerR);
  const hole = stadiumPath(innerR);
  ringShape.holes.push(hole);
  const ringGeo = new THREE.ExtrudeGeometry(ringShape, { depth: 0.18, bevelEnabled: false, curveSegments: 28 });
  ringGeo.rotateX(-Math.PI / 2);
  const ring = new THREE.Mesh(ringGeo, mats.trackSynthetic);
  ring.position.y = 0.05;
  ring.receiveShadow = true;
  ring.userData = { entityId: track.id, selectable: true };
  g.add(ring);

  // Painted white lane lines (8 lanes)
  for (let l = 1; l < 8; l++) {
    const lr = innerR + (l / 8) * (outerR - innerR);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI - (i / 24) * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(a) * lr, 0.25, -straightHalf - Math.sin(a) * lr));
    }
    for (let i = 0; i <= 24; i++) {
      const a = (i / 24) * Math.PI;
      pts.push(new THREE.Vector3(Math.cos(a) * lr, 0.25, straightHalf + Math.sin(a) * lr));
    }
    pts.push(pts[0].clone());
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    const laneMat = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.78 });
    laneMat.name = 'Track_Lane_Line_White';
    g.add(new THREE.Line(lineGeo, laneMat));
  }

  // Interior natural turf infield
  const infieldGeo = new THREE.ExtrudeGeometry(stadiumPath(innerR - 0.1), { depth: 0.15, bevelEnabled: false, curveSegments: 28 });
  infieldGeo.rotateX(-Math.PI / 2);
  const infield = new THREE.Mesh(infieldGeo, mats.turfNatural);
  infield.position.y = 0.06;
  infield.receiveShadow = true;
  infield.userData = { entityId: track.id, selectable: true };
  g.add(infield);

  // Start / finish white bar on west straightaway
  const finishBar = new THREE.Mesh(new THREE.PlaneGeometry(outerR - innerR, 0.8), mats.courtLine);
  finishBar.rotation.x = -Math.PI / 2;
  finishBar.position.set(-(innerR + outerR) / 2, 0.26, 0);
  g.add(finishBar);

  // Long jump runway + sand pit inside infield
  const runway = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 38), mats.trackSynthetic);
  runway.rotation.x = -Math.PI / 2;
  runway.position.set(22, 0.23, 0);
  g.add(runway);
  const pit = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 9.0), mats.cricketPitch);
  pit.rotation.x = -Math.PI / 2;
  pit.position.set(22, 0.23, -24);
  g.add(pit);

  return g;
}
