import * as THREE from 'three';
import { buildDiningHall } from './MessA';
import { MESS_B } from './sector02Data';
import type { Sector02MaterialSet } from './sector02Materials';

export function buildMessB(mats: Sector02MaterialSet): THREE.Group {
  return buildDiningHall(mats, MESS_B, mats.gmpRedAccent);
}

export function MessB() {
  return null;
}
