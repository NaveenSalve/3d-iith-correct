import * as THREE from 'three';
import { ComputedRoute } from '../types/campus';

export class RouteRenderer {
  public readonly group = new THREE.Group();
  private curve: THREE.CatmullRomCurve3 | null = null;
  private ribbonMesh: THREE.Mesh | null = null;
  private startMarker: THREE.Mesh;
  private endMarker: THREE.Mesh;
  private walkerGroup: THREE.Group;
  private walkerRing: THREE.Mesh;

  constructor() {
    this.group.name = 'Pedestrian_Route_Overlay';

    const pinGeo = new THREE.ConeGeometry(2.6, 7.2, 16);
    pinGeo.rotateX(Math.PI);

    this.startMarker = new THREE.Mesh(
      pinGeo,
      new THREE.MeshStandardMaterial({
        color: 0x10b981,
        roughness: 0.35,
        metalness: 0.2,
        emissive: 0x059669,
        emissiveIntensity: 0.4,
      })
    );
    this.startMarker.visible = false;

    this.endMarker = new THREE.Mesh(
      pinGeo,
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        roughness: 0.35,
        metalness: 0.2,
        emissive: 0xd97706,
        emissiveIntensity: 0.45,
      })
    );
    this.endMarker.visible = false;

    // Animated moving pedestrian beacon (composite capsule + directional ring)
    this.walkerGroup = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.35, 3.6, 12),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.65,
        roughness: 0.25,
      })
    );
    body.position.y = 2.1;
    const head = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 14, 14),
      new THREE.MeshStandardMaterial({
        color: 0xf8fafc,
        emissive: 0xbae6fd,
        emissiveIntensity: 0.45,
        roughness: 0.2,
      })
    );
    head.position.y = 4.6;
    this.walkerRing = new THREE.Mesh(
      new THREE.RingGeometry(2.2, 3.4, 28),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      })
    );
    this.walkerRing.rotation.x = -Math.PI / 2;
    this.walkerRing.position.y = 0.35;

    this.walkerGroup.add(body, head, this.walkerRing);
    this.walkerGroup.visible = false;

    this.group.add(this.startMarker, this.endMarker, this.walkerGroup);
  }

  public setRoute(route: ComputedRoute | null) {
    if (this.ribbonMesh) {
      this.group.remove(this.ribbonMesh);
      this.ribbonMesh.geometry.dispose();
      (this.ribbonMesh.material as THREE.Material).dispose();
      this.ribbonMesh = null;
    }
    this.curve = null;

    if (!route || route.points.length < 2) {
      this.startMarker.visible = false;
      this.endMarker.visible = false;
      this.walkerGroup.visible = false;
      return;
    }

    const pts = route.points.map((p) => new THREE.Vector3(p.x, p.y + 0.5, p.z));
    this.curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.12);

    const tubeGeo = new THREE.TubeGeometry(
      this.curve,
      Math.max(40, route.points.length * 10),
      1.15,
      8,
      false
    );
    const tubeMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.55,
      roughness: 0.35,
      metalness: 0.15,
      transparent: true,
      opacity: 0.92,
    });
    this.ribbonMesh = new THREE.Mesh(tubeGeo, tubeMat);
    this.group.add(this.ribbonMesh);

    const first = pts[0];
    const last = pts[pts.length - 1];
    this.startMarker.position.set(first.x, first.y + 5.2, first.z);
    this.endMarker.position.set(last.x, last.y + 5.2, last.z);
    this.startMarker.visible = true;
    this.endMarker.visible = true;
    this.walkerGroup.visible = true;
    this.updateProgress(0);
  }

  public updateProgress(t: number, elapsedSec = 0) {
    if (!this.curve || !this.walkerGroup.visible) return;
    const clamped = Math.min(1, Math.max(0, t));
    const pos = this.curve.getPointAt(clamped);
    this.walkerGroup.position.set(pos.x, pos.y - 0.1, pos.z);
    const pulse = 1 + Math.sin(elapsedSec * 4) * 0.12;
    this.walkerRing.scale.set(pulse, pulse, 1);
  }

  public dispose() {
    if (this.ribbonMesh) {
      this.ribbonMesh.geometry.dispose();
      (this.ribbonMesh.material as THREE.Material).dispose();
    }
    this.startMarker.geometry.dispose();
    (this.startMarker.material as THREE.Material).dispose();
    this.endMarker.geometry.dispose();
    (this.endMarker.material as THREE.Material).dispose();
  }
}
