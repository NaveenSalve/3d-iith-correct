import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { SECTOR_01_BUILDINGS, SECTOR_01_CONTEXT } from './sector01Data';
import { Sector01MaterialSet } from './sector01Materials';
import { extrudeWorldPolygon } from './geometryUtils';
import { AdminBlock } from './AdminBlock';
import { KnowledgeResourceCentre } from './KnowledgeResourceCentre';
import { LectureHallComplex } from './LectureHallComplex';
import { DepartmentOfDesign } from './DepartmentOfDesign';
import { ResearchCentre } from './ResearchCentre';

interface AcademicCoreBuildingsProps {
  rootGroup: THREE.Group | null;
  materials: Sector01MaterialSet | null;
  selectedId: string | null;
  hoveredId: string | null;
  showContext: boolean;
  onProxiesReady: (proxies: THREE.Object3D[]) => void;
}

export function AcademicCoreBuildings({
  rootGroup,
  materials,
  selectedId,
  hoveredId,
  showContext,
  onProxiesReady,
}: AcademicCoreBuildingsProps) {
  const buildingsHolderRef = useRef<THREE.Group | null>(null);
  const ringRef = useRef<THREE.Mesh | null>(null);
  const hoverRingRef = useRef<THREE.Mesh | null>(null);

  useEffect(() => {
    if (!rootGroup || !materials) return;

    const holder = new THREE.Group();
    holder.name = 'Sector01_AcademicCore_Buildings';
    rootGroup.add(holder);
    buildingsHolderRef.current = holder;

    // Layer-1 lightweight raycast proxy volumes matching exact OSM polygons
    const proxyGroup = new THREE.Group();
    proxyGroup.name = 'Sector01_RaycastProxies';
    const proxyMat = new THREE.MeshBasicMaterial({
      visible: false,
    });
    const proxies: THREE.Object3D[] = [];

    for (const b of SECTOR_01_BUILDINGS) {
      const geom = extrudeWorldPolygon(b.polygon, b.heightM + 2.8, 0, b.position.x, b.position.z, -1.5, 10);
      const mesh = new THREE.Mesh(geom, proxyMat);
      mesh.position.set(b.position.x, 0, b.position.z);
      mesh.userData = { buildingId: b.id };
      mesh.layers.set(1);
      proxyGroup.add(mesh);
      proxies.push(mesh);
    }
    rootGroup.add(proxyGroup);
    onProxiesReady(proxies);

    // Muted translucent surrounding OSM buildings for true geographical context
    const contextGroup = new THREE.Group();
    contextGroup.name = 'Sector01_ContextBuildings';
    contextGroup.visible = showContext;
    for (const cb of SECTOR_01_CONTEXT.contextBuildings) {
      const g = extrudeWorldPolygon(cb.polygon, cb.height, 0, cb.position.x, cb.position.z, 0, 12);
      const m = new THREE.Mesh(g, materials.contextGhost);
      m.position.set(cb.position.x, 0, cb.position.z);
      m.name = `Context_${cb.id}`;
      contextGroup.add(m);
    }
    rootGroup.add(contextGroup);

    // Ground selection & hover highlight rings
    const selRingGeom = new THREE.RingGeometry(0.92, 1.0, 48);
    selRingGeom.rotateX(-Math.PI / 2);
    const selRingMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const selRing = new THREE.Mesh(selRingGeom, selRingMat);
    selRing.position.y = 0.28;
    selRing.visible = false;
    rootGroup.add(selRing);
    ringRef.current = selRing;

    const hovRingGeom = new THREE.RingGeometry(0.94, 1.0, 48);
    hovRingGeom.rotateX(-Math.PI / 2);
    const hovRingMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const hovRing = new THREE.Mesh(hovRingGeom, hovRingMat);
    hovRing.position.y = 0.24;
    hovRing.visible = false;
    rootGroup.add(hovRing);
    hoverRingRef.current = hovRing;

    return () => {
      rootGroup.remove(holder);
      rootGroup.remove(proxyGroup);
      rootGroup.remove(contextGroup);
      rootGroup.remove(selRing);
      rootGroup.remove(hovRing);
      proxyMat.dispose();
      selRingGeom.dispose();
      selRingMat.dispose();
      hovRingGeom.dispose();
      hovRingMat.dispose();
      proxies.forEach((p) => (p as THREE.Mesh).geometry?.dispose());
      contextGroup.traverse((c) => {
        if ((c as THREE.Mesh).isMesh) (c as THREE.Mesh).geometry?.dispose();
      });
      buildingsHolderRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rootGroup, materials]);

  // Toggle context buildings visibility cleanly without rebuilding meshes
  useEffect(() => {
    if (!rootGroup) return;
    const ctx = rootGroup.getObjectByName('Sector01_ContextBuildings');
    if (ctx) ctx.visible = showContext;
  }, [rootGroup, showContext]);

  // Update selection ring
  useEffect(() => {
    const ring = ringRef.current;
    if (!ring) return;
    if (!selectedId) {
      ring.visible = false;
      return;
    }
    const b = SECTOR_01_BUILDINGS.find((item) => item.id === selectedId);
    if (!b) {
      ring.visible = false;
      return;
    }
    const rad = Math.max(b.bbox.widthM, b.bbox.depthM) * 0.56 + 6;
    ring.position.set(b.position.x, 0.28, b.position.z);
    ring.scale.set(rad, 1, rad);
    ring.visible = true;
  }, [selectedId]);

  // Update hover ring
  useEffect(() => {
    const ring = hoverRingRef.current;
    if (!ring) return;
    if (!hoveredId || hoveredId === selectedId) {
      ring.visible = false;
      return;
    }
    const b = SECTOR_01_BUILDINGS.find((item) => item.id === hoveredId);
    if (!b) {
      ring.visible = false;
      return;
    }
    const rad = Math.max(b.bbox.widthM, b.bbox.depthM) * 0.56 + 4;
    ring.position.set(b.position.x, 0.24, b.position.z);
    ring.scale.set(rad, 1, rad);
    ring.visible = true;
  }, [hoveredId, selectedId]);

  const holder = buildingsHolderRef.current;
  const adminRec = SECTOR_01_BUILDINGS[0];
  const krcRec = SECTOR_01_BUILDINGS[1];
  const lhcRec = SECTOR_01_BUILDINGS[2];
  const dodRec = SECTOR_01_BUILDINGS[3];
  const resRec = SECTOR_01_BUILDINGS[4];

  return (
    <>
      <AdminBlock parent={holder} materials={materials} record={adminRec} />
      <KnowledgeResourceCentre parent={holder} materials={materials} record={krcRec} />
      <LectureHallComplex parent={holder} materials={materials} record={lhcRec} />
      <DepartmentOfDesign parent={holder} materials={materials} record={dodRec} />
      <ResearchCentre parent={holder} materials={materials} record={resRec} />
    </>
  );
}
