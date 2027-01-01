import * as THREE from 'three';
import { SECTOR_03_SPORTS } from './sector03Data';
import type { Sector03Materials } from './sector03Materials';

/**
 * Cricket pitch overlay representing shared-use cricket activity documented by
 * sports.iith.ac.in inside the Old Sports Ground area (no separate OSM cricket
 * polygon exists — avoids fabricating a fictional second stadium).
 */
export function buildCricketGround(mats: Sector03Materials): THREE.Group {
  const fb = SECTOR_03_SPORTS.find((s) => s.id === 'IITH-OSM-742763408')!;
  const g = new THREE.Group();
  g.name = 'Cricket_Shared_Pitch_Overlay';
  g.userData = { entityId: fb.id, selectable: true };

  // Subtle clay 22-yard cricket strip centered east of football midfield line
  const pitch = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 22.0),
    mats.cricketPitch
  );
  pitch.rotation.x = -Math.PI / 2;
  pitch.position.set(fb.position.x + 14, 0.19, fb.position.z);
  pitch.receiveShadow = true;
  g.add(pitch);

  // Inner 30-yard oval hint
  const ovalPts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    ovalPts.push(
      new THREE.Vector3(
        fb.position.x + 14 + Math.cos(a) * 26,
        0.2,
        fb.position.z + Math.sin(a) * 32
      )
    );
  }
  const lm = new THREE.LineBasicMaterial({ color: 0xf0e6c8, transparent: true, opacity: 0.45 });
  lm.name = 'Cricket_30Yard_Circle';
  g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(ovalPts), lm));

  return g;
}
