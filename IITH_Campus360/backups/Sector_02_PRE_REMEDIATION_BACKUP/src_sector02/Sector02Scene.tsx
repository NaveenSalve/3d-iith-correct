import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { X, Navigation } from 'lucide-react';
import { createSector02Materials } from './sector02Materials';
import { buildResidentialZone } from './ResidentialZone';
import { buildHostelRoadNetwork } from './HostelRoadNetwork';
import { buildHostelPathways } from './HostelPathways';
import { buildHostelLandscaping } from './HostelLandscaping';
import { buildHostelInfrastructure } from './HostelInfrastructure';
import { findSector02Route } from './pathfinder';
import { buildRouteVisual, type RouteVisual } from './routeRenderer';
import {
  findEntitySummary,
  resolveWalkNodeId,
  SECTOR_02_CAMERA_PRESETS,
  SECTOR_02_META,
  type SelectableEntitySummary,
} from './sector02Data';
import {
  getSector02LabelAnchors,
  HostelLabels,
  type ProjectedLabel,
} from './HostelLabels';
import { HostelSearch } from './HostelSearch';
import { HostelNavigation } from './HostelNavigation';
import { Sector02AuditModal } from './Sector02AuditModal';
import type { RouteResult, Sector02LayerState, TimeOfDay } from './types';

function detectSoftwareGl(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /swiftshader|llvmpipe|software/i.test(renderer);
  } catch {
    return false;
  }
}

export function Sector02Scene({
  onSwitchToSector01,
  onSwitchToFullCampus,
}: {
  onSwitchToSector01: () => void;
  onSwitchToFullCampus: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activePreset, setActivePreset] = useState('aerial');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [exportingGlb, setExportingGlb] = useState(false);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [routeFrom, setRouteFrom] = useState('S02-NODE-IITH-RES-NEW-01');
  const [routeTo, setRouteTo] = useState('S02-NODE-IITH-DIN-MESS-B');
  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);

  const [layers, setLayers] = useState<Sector02LayerState>({
    newHostels: true,
    oldHostels: true,
    oldGirlsHostels: true,
    additionalHostels: true,
    messAndHcu: true,
    hostelCircle: true,
    foodFacilities: true,
    roads: true,
    pathways: true,
    landscaping: true,
    infrastructure: true,
    labels: true,
  });

  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    renderer: THREE.WebGLRenderer;
    exportRoot: THREE.Group;
    groups: {
      newHostels: THREE.Group;
      oldHostels: THREE.Group;
      oldGirlsHostels: THREE.Group;
      additionalHostels: THREE.Group;
      messAndHcu: THREE.Group;
      hostelCircle: THREE.Group;
      foodFacilities: THREE.Group;
      roads: THREE.Group;
      pathways: THREE.Group;
      landscaping: THREE.Group;
      infrastructure: THREE.Group;
    };
    hemiLight: THREE.HemisphereLight;
    sunLight: THREE.DirectionalLight;
    mats: ReturnType<typeof createSector02Materials>;
    targetPos: THREE.Vector3 | null;
    targetLook: THREE.Vector3 | null;
    routeVisual: RouteVisual | null;
    requestRender: () => void;
    updateLabels: () => void;
  } | null>(null);

  const layersRef = useRef(layers);
  layersRef.current = layers;

  // Mount pure Three.js scene
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc8dcf0);
    scene.fog = new THREE.FogExp2(0xd5e2ec, 0.00072);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.8, 3200);
    const initialPreset = SECTOR_02_CAMERA_PRESETS[0];
    camera.position.set(...initialPreset.pos);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    const isSoftware = detectSoftwareGl(renderer.getContext());
    renderer.setPixelRatio(isSoftware ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftware;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = roomEnv;
    pmrem.dispose();

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initialPreset.target);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 18;
    controls.maxDistance = 1250;
    controls.update();

    // Lighting rig
    const hemiLight = new THREE.HemisphereLight(0xeef6ff, 0x7a6f59, 0.78);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4df, 2.25);
    sunLight.position.set(290, 420, -280);
    sunLight.castShadow = !isSoftware;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.left = -460;
    sunLight.shadow.camera.right = 460;
    sunLight.shadow.camera.top = 460;
    sunLight.shadow.camera.bottom = -460;
    sunLight.shadow.camera.near = 60;
    sunLight.shadow.camera.far = 1400;
    sunLight.shadow.bias = -0.0005;
    sunLight.target.position.set(100, 0, -640);
    scene.add(sunLight, sunLight.target);

    // Materials & modular Sector 02 geometry
    const mats = createSector02Materials();
    const exportRoot = new THREE.Group();
    exportRoot.name = 'IITH_Sector_02_Residential_Hostel_Zone';

    const resGroups = buildResidentialZone(mats);
    const roads = buildHostelRoadNetwork(mats);
    const pathways = buildHostelPathways(mats);
    const landscaping = buildHostelLandscaping(mats);
    const infrastructure = buildHostelInfrastructure(mats);

    exportRoot.add(
      resGroups.root,
      roads,
      pathways,
      landscaping,
      infrastructure
    );
    scene.add(exportRoot);

    const anchors = getSector02LabelAnchors();
    const projVec = new THREE.Vector3();
    let rafId = 0;
    let dirty = true;
    const clock = new THREE.Clock();

    const updateLabels = () => {
      if (!layersRef.current.labels) {
        setLabels([]);
        return;
      }
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const camPos = camera.position;
      const next: ProjectedLabel[] = [];
      for (const a of anchors) {
        const dist = Math.hypot(camPos.x - a.x, camPos.y - a.y, camPos.z - a.z);
        if (dist > 950) continue;
        projVec.set(a.x, a.y, a.z).project(camera);
        if (projVec.z < -1 || projVec.z > 1) continue;
        const sx = (projVec.x * 0.5 + 0.5) * w;
        const sy = (-projVec.y * 0.5 + 0.5) * h;
        if (sx < -40 || sx > w + 40 || sy < -40 || sy > h + 40) continue;
        next.push({ id: a.id, text: a.text, x: sx, y: sy, kind: a.kind, status: a.status });
      }
      setLabels(next);
    };

    const requestRender = () => {
      dirty = true;
    };

    const refObj = {
      scene,
      camera,
      controls,
      renderer,
      exportRoot,
      groups: {
        newHostels: resGroups.newHostels,
        oldHostels: resGroups.oldHostels,
        oldGirlsHostels: resGroups.oldGirlsHostels,
        additionalHostels: resGroups.additionalHostels,
        messAndHcu: resGroups.messAndHcu,
        hostelCircle: resGroups.hostelCircle,
        foodFacilities: resGroups.foodFacilities,
        roads,
        pathways,
        landscaping,
        infrastructure,
      },
      hemiLight,
      sunLight,
      mats,
      targetPos: null as THREE.Vector3 | null,
      targetLook: null as THREE.Vector3 | null,
      routeVisual: null as RouteVisual | null,
      requestRender,
      updateLabels,
    };
    sceneRef.current = refObj;

    // Layer-1 raycasting for hover cursor + click selection
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;

    const onPointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };
    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(exportRoot.children, true);
      const found = hits.find((h) => h.object.userData?.entityId);
      if (found) {
        setSelectedId(String(found.object.userData.entityId));
      } else {
        setSelectedId(null);
      }
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(exportRoot.children, true);
      renderer.domElement.style.cursor = hits.some((h) => h.object.userData?.entityId)
        ? 'pointer'
        : 'grab';
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onControlChange = () => {
      dirty = true;
    };
    const onControlStart = () => {
      refObj.targetPos = null;
      refObj.targetLook = null;
    };
    controls.addEventListener('change', onControlChange);
    controls.addEventListener('start', onControlStart);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      dirty = true;
    };
    window.addEventListener('resize', onResize);

    let lastLabelSync = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      if (refObj.targetPos && refObj.targetLook) {
        camera.position.lerp(refObj.targetPos, 0.085);
        controls.target.lerp(refObj.targetLook, 0.085);
        dirty = true;
        if (
          camera.position.distanceTo(refObj.targetPos) < 0.6 &&
          controls.target.distanceTo(refObj.targetLook) < 0.6
        ) {
          refObj.targetPos = null;
          refObj.targetLook = null;
        }
      }

      if (refObj.routeVisual) {
        refObj.routeVisual.update(elapsed);
        dirty = true;
      }

      controls.update();
      if (dirty) {
        renderer.render(scene, camera);
        dirty = false;
        if (elapsed - lastLabelSync > 0.05) {
          updateLabels();
          lastLabelSync = elapsed;
        }
      }
    };
    animate();
    updateLabels();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      controls.removeEventListener('change', onControlChange);
      controls.removeEventListener('start', onControlStart);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      if (refObj.routeVisual) refObj.routeVisual.dispose();
      controls.dispose();
      mats.dispose();
      roomEnv.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRef.current = null;
    };
  }, []);

  // Sync lighting mood
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    if (timeOfDay === 'day') {
      ctx.scene.background = new THREE.Color(0xc8dcf0);
      ctx.scene.fog = new THREE.FogExp2(0xd5e2ec, 0.00072);
      ctx.hemiLight.intensity = 0.78;
      ctx.sunLight.color.setHex(0xfff4df);
      ctx.sunLight.intensity = 2.25;
      ctx.sunLight.position.set(290, 420, -280);
      ctx.mats.windowInteriorGlow.emissiveIntensity = 0.0;
      ctx.mats.lampBulb.emissiveIntensity = 0.12;
      ctx.renderer.toneMappingExposure = 1.08;
    } else if (timeOfDay === 'golden') {
      ctx.scene.background = new THREE.Color(0xe6b98b);
      ctx.scene.fog = new THREE.FogExp2(0xd8ac84, 0.00095);
      ctx.hemiLight.intensity = 0.56;
      ctx.sunLight.color.setHex(0xffb46a);
      ctx.sunLight.intensity = 2.4;
      ctx.sunLight.position.set(-340, 145, -420);
      ctx.mats.windowInteriorGlow.emissiveIntensity = 0.25;
      ctx.mats.lampBulb.emissiveIntensity = 0.85;
      ctx.renderer.toneMappingExposure = 1.0;
    } else {
      ctx.scene.background = new THREE.Color(0x0b1220);
      ctx.scene.fog = new THREE.FogExp2(0x0b1220, 0.0012);
      ctx.hemiLight.intensity = 0.34;
      ctx.sunLight.color.setHex(0x8fa9d6);
      ctx.sunLight.intensity = 0.65;
      ctx.sunLight.position.set(220, 320, -340);
      ctx.mats.windowInteriorGlow.emissiveIntensity = 0.65;
      ctx.mats.lampBulb.emissiveIntensity = 1.9;
      ctx.renderer.toneMappingExposure = 0.96;
    }
    ctx.requestRender();
  }, [timeOfDay]);

  // Sync layer visibility
  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    ctx.groups.newHostels.visible = layers.newHostels;
    ctx.groups.oldHostels.visible = layers.oldHostels;
    ctx.groups.oldGirlsHostels.visible = layers.oldGirlsHostels;
    ctx.groups.additionalHostels.visible = layers.additionalHostels;
    ctx.groups.messAndHcu.visible = layers.messAndHcu;
    ctx.groups.hostelCircle.visible = layers.hostelCircle;
    ctx.groups.foodFacilities.visible = layers.foodFacilities;
    ctx.groups.roads.visible = layers.roads;
    ctx.groups.pathways.visible = layers.pathways;
    ctx.groups.landscaping.visible = layers.landscaping;
    ctx.groups.infrastructure.visible = layers.infrastructure;
    ctx.updateLabels();
    ctx.requestRender();
  }, [layers]);

  const handleSelectPreset = useCallback((id: string) => {
    const p = SECTOR_02_CAMERA_PRESETS.find((x) => x.id === id);
    const ctx = sceneRef.current;
    if (!p || !ctx) return;
    setActivePreset(id);
    ctx.targetPos = new THREE.Vector3(...p.pos);
    ctx.targetLook = new THREE.Vector3(...p.target);
    ctx.requestRender();
  }, []);

  const focusEntity = useCallback((id: string) => {
    setSelectedId(id);
    const summary = findEntitySummary(id);
    const ctx = sceneRef.current;
    if (!summary || !ctx) return;
    const h = summary.heightM ?? 10;
    const dist = Math.max(58, h * 2.8);
    ctx.targetLook = new THREE.Vector3(summary.x, h * 0.45, summary.z);
    ctx.targetPos = new THREE.Vector3(summary.x - dist * 0.72, h * 1.15 + 32, summary.z + dist * 0.85);
    ctx.requestRender();
  }, []);

  const runRoute = useCallback((fromId: string, toId: string) => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    if (ctx.routeVisual) {
      ctx.scene.remove(ctx.routeVisual.group);
      ctx.routeVisual.dispose();
      ctx.routeVisual = null;
    }
    const res = findSector02Route(fromId, toId);
    setActiveRoute(res);
    if (res) {
      const rv = buildRouteVisual(res);
      ctx.scene.add(rv.group);
      ctx.routeVisual = rv;
      // Gently frame the midpoint of the computed route
      const mid = res.nodes[Math.floor(res.nodes.length / 2)];
      ctx.targetLook = new THREE.Vector3(mid.x, 4, mid.z);
      ctx.targetPos = new THREE.Vector3(
        mid.x - 110,
        Math.max(115, res.distanceM * 0.6),
        mid.z + 150
      );
      ctx.requestRender();
    }
  }, []);

  const clearRoute = useCallback(() => {
    const ctx = sceneRef.current;
    if (ctx?.routeVisual) {
      ctx.scene.remove(ctx.routeVisual.group);
      ctx.routeVisual.dispose();
      ctx.routeVisual = null;
      ctx.requestRender();
    }
    setActiveRoute(null);
  }, []);

  const capturePng = useCallback(() => {
    const ctx = sceneRef.current;
    if (!ctx) return;
    ctx.renderer.render(ctx.scene, ctx.camera);
    const dataUrl = ctx.renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `IITH_Sector_02_${activePreset}.png`;
    a.click();
  }, [activePreset]);

  const exportGlb = useCallback(() => {
    const ctx = sceneRef.current;
    if (!ctx || exportingGlb) return;
    setExportingGlb(true);
    const exporter = new GLTFExporter();
    exporter.parse(
      ctx.exportRoot,
      (res) => {
        if (res instanceof ArrayBuffer) {
          const blob = new Blob([res], { type: 'model/gltf-binary' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'IITH_Sector_02_Final.glb';
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 4000);
        }
        setExportingGlb(false);
      },
      () => setExportingGlb(false),
      { binary: true }
    );
  }, [exportingGlb]);

  const selectedSummary: SelectableEntitySummary | null = selectedId
    ? findEntitySummary(selectedId)
    : null;

  return (
    <main className="relative w-full h-screen overflow-hidden bg-[#0e151e]">
      <div ref={containerRef} className="w-full h-full" />

      {/* Top-Left Brand Header + Sector Switcher */}
      <header className="fixed top-4 left-4 z-20 flex flex-wrap items-start gap-2 select-none max-w-[calc(100vw-2rem)]">
        <div className="px-3.5 py-2 rounded-lg border border-white/14 bg-[#0e151e]/92 text-white">
          <h1
            className="text-sm sm:text-base font-semibold tracking-tight leading-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Sector 02 — Residential &amp; Hostel Zone
          </h1>
          <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
            IIT Hyderabad · 25 OSM buildings · {SECTOR_02_META.verificationCounts.VERIFIED} verified
          </div>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-white/14 bg-[#0e151e]/92 p-1">
          <button
            type="button"
            onClick={onSwitchToSector01}
            className="px-2 py-1 rounded text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            Sector 01
          </button>
          <span className="px-2 py-1 rounded text-[11px] font-medium bg-amber-400/20 text-amber-200 border border-amber-400/45">
            Sector 02
          </span>
          <button
            type="button"
            onClick={onSwitchToFullCampus}
            className="px-2 py-1 rounded text-[11px] font-medium text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
          >
            Full Campus
          </button>
        </div>

        <HostelSearch onSelect={focusEntity} />
      </header>

      {/* Projected Semantic Labels */}
      {layers.labels && (
        <HostelLabels
          labels={labels}
          selectedId={selectedId}
          onSelect={focusEntity}
        />
      )}

      {/* Contextual Inspector Drawer (only visible when an entity is selected) */}
      {selectedSummary && (
        <aside className="fixed top-4 right-4 z-20 w-[290px] max-w-[calc(100vw-2rem)] rounded-lg border border-white/15 bg-[#0e151e]/95 text-slate-100 shadow-2xl overflow-hidden">
          <div className="flex items-start justify-between gap-2 px-3.5 py-2.5 border-b border-white/10">
            <div className="min-w-0">
              <div className="text-[10px] uppercase tracking-wider text-amber-300 font-medium">
                {selectedSummary.clusterLabel}
              </div>
              <h2 className="text-sm font-semibold leading-snug mt-0.5">
                {selectedSummary.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="p-1 text-slate-400 hover:text-white"
              aria-label="Close inspector"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-3.5 space-y-2.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Verification</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                  selectedSummary.status === 'VERIFIED'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-400/35'
                    : selectedSummary.status === 'PARTIALLY_VERIFIED'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-400/35'
                    : 'bg-rose-500/15 text-rose-300 border-rose-400/35'
                }`}
              >
                {selectedSummary.status}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[10px] tabular-nums bg-white/4 rounded p-2">
              <div>
                <div className="text-slate-400">Coords</div>
                <div>
                  {selectedSummary.lat.toFixed(5)}°N, {selectedSummary.lon.toFixed(5)}°E
                </div>
              </div>
              <div>
                <div className="text-slate-400">Height / Floors</div>
                <div>
                  {selectedSummary.heightM ? `${selectedSummary.heightM}m` : '—'}
                  {selectedSummary.floors ? ` (${selectedSummary.floors}F)` : ''}
                </div>
              </div>
              <div>
                <div className="text-slate-400">Footprint</div>
                <div>
                  {selectedSummary.areaSqM ? `${Math.round(selectedSummary.areaSqM)} m²` : 'Node/POI'}
                </div>
              </div>
              <div>
                <div className="text-slate-400">OSM ID</div>
                <div className="font-mono">{selectedSummary.osmId ?? 'Pending'}</div>
              </div>
            </div>
            <p className="text-slate-300 leading-relaxed">{selectedSummary.note}</p>
            <div className="flex gap-1.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  const dest = resolveWalkNodeId(
                    selectedSummary.entranceNodeId ?? selectedSummary.id
                  );
                  setRouteTo(dest);
                  runRoute(routeFrom, dest);
                }}
                className="flex-1 flex items-center justify-center gap-1 px-2.5 py-1.5 rounded bg-amber-500 hover:bg-amber-400 text-[#0e151e] font-semibold text-[11px] transition-colors"
              >
                <Navigation className="w-3 h-3" />
                Route Here
              </button>
              <button
                type="button"
                onClick={() => {
                  const src = resolveWalkNodeId(
                    selectedSummary.entranceNodeId ?? selectedSummary.id
                  );
                  setRouteFrom(src);
                  runRoute(src, routeTo);
                }}
                className="px-2.5 py-1.5 rounded border border-white/15 hover:bg-white/10 text-[11px] text-slate-200 transition-colors"
              >
                Start Here
              </button>
            </div>
          </div>
        </aside>
      )}

      {/* Unified Collapsible Bottom Navigation Dock */}
      <HostelNavigation
        activePreset={activePreset}
        onSelectPreset={handleSelectPreset}
        timeOfDay={timeOfDay}
        onSetTimeOfDay={setTimeOfDay}
        layers={layers}
        onToggleLayer={(k) => setLayers((prev) => ({ ...prev, [k]: !prev[k] }))}
        routeFrom={routeFrom}
        routeTo={routeTo}
        onSetRouteFrom={setRouteFrom}
        onSetRouteTo={setRouteTo}
        onRunRoute={runRoute}
        onClearRoute={clearRoute}
        activeRoute={activeRoute}
        onCapturePng={capturePng}
        onExportGlb={exportGlb}
        exportingGlb={exportingGlb}
        onOpenAudit={() => setAuditOpen(true)}
      />

      {/* GIS / HCU Inventory Audit Modal */}
      <Sector02AuditModal open={auditOpen} onClose={() => setAuditOpen(false)} />
    </main>
  );
}
