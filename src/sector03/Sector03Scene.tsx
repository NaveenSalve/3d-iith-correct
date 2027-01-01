import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ChevronDown, ChevronUp, X, Navigation, ShieldAlert } from 'lucide-react';
import { createSector03Materials } from './sector03Materials';
import { buildSportsZone } from './SportsZone';
import { buildResearchZone } from './ResearchZone';
import { buildSector03RoadNetwork } from './Sector03RoadNetwork';
import { buildSector03Pathways } from './Sector03Pathways';
import { buildSector03Landscaping } from './Sector03Landscaping';
import { buildSector03Infrastructure } from './Sector03Infrastructure';
import { findSector03RouteAttempt } from './pathfinder';
import { buildSector03RouteVisual, type RouteVisual } from './routeRenderer';
import {
  findSector03Entity,
  SECTOR_03_CAMERA_PRESETS,
  SECTOR_03_META,
} from './sector03Data';
import {
  getSector03LabelAnchors,
  Sector03Labels,
  type ProjectedLabel,
} from './Sector03Labels';
import { Sector03Search } from './Sector03Search';
import { Sector03Navigation } from './Sector03Navigation';
import type { RouteResult, Sector03LayerState, TimeOfDay } from './types';

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function Sector03Scene({
  onSwitchToSector01,
  onSwitchToSector02,
  onSwitchToFullCampus,
}: {
  onSwitchToSector01: () => void;
  onSwitchToSector02: () => void;
  onSwitchToFullCampus: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [activePreset, setActivePreset] = useState('sncc');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [dockOpen, setDockOpen] = useState(true);
  const [dockTab, setDockTab] = useState<'views' | 'layers' | 'route'>('views');
  const [routeFrom, setRouteFrom] = useState('S03-ENT-SNCC-SOUTH');
  const [routeTo, setRouteTo] = useState('S03-ENT-OAT');
  const [activeRoute, setActiveRoute] = useState<RouteResult | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  const [layers, setLayers] = useState<Sector03LayerState>({
    sportsComplex: true,
    sportsGrounds: true,
    tihan: true,
    trp: true,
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
    selectionRing: THREE.Mesh;
    groups: {
      sportsComplex: THREE.Group;
      sportsGrounds: THREE.Group;
      tihan: THREE.Group;
      trp: THREE.Group;
      roads: THREE.Group;
      pathways: THREE.Group;
      landscaping: THREE.Group;
      infrastructure: THREE.Group;
    };
    hemiLight: THREE.HemisphereLight;
    sunLight: THREE.DirectionalLight;
    targetPos: THREE.Vector3 | null;
    targetLook: THREE.Vector3 | null;
    routeVisual: RouteVisual | null;
    requestRender: () => void;
    updateLabels: () => void;
  } | null>(null);

  const layersRef = useRef(layers);
  layersRef.current = layers;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xc8dcf0);
    scene.fog = new THREE.FogExp2(0xd5e2ec, 0.00048);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const camera = new THREE.PerspectiveCamera(46, width / height, 0.5, 5000);
    const initial = SECTOR_03_CAMERA_PRESETS.find((p) => p.id === 'sncc')!;
    camera.position.set(...initial.position);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    // Warm/cool lighting rig (<= 3 lights, 1 shadow caster)
    const hemiLight = new THREE.HemisphereLight(0xd9ecff, 0x7b715f, 0.85);
    const sunLight = new THREE.DirectionalLight(0xfff1d6, 1.9);
    sunLight.position.set(340, 480, 260);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 60;
    sunLight.shadow.camera.far = 1600;
    sunLight.shadow.camera.left = -680;
    sunLight.shadow.camera.right = 680;
    sunLight.shadow.camera.top = 720;
    sunLight.shadow.camera.bottom = -720;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.04;
    const fillLight = new THREE.DirectionalLight(0xaec8e8, 0.48);
    fillLight.position.set(-280, 220, -320);
    scene.add(hemiLight, sunLight, fillLight);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minDistance = 18;
    controls.maxDistance = 1600;
    controls.target.set(...initial.target);
    controls.update();

    // Build Sector 03 modular scene graph
    const mats = createSector03Materials();
    const sports = buildSportsZone(mats);
    const research = buildResearchZone(mats);
    const roads = buildSector03RoadNetwork(mats);
    const pathways = buildSector03Pathways(mats);
    const landscaping = buildSector03Landscaping(mats);
    const infrastructure = buildSector03Infrastructure(mats);

    const groups = {
      sportsComplex: sports.sportsComplex,
      sportsGrounds: sports.sportsGrounds,
      tihan: research.tihan,
      trp: research.trp,
      roads,
      pathways,
      landscaping,
      infrastructure,
    };

    Object.values(groups).forEach((grp) => scene.add(grp));

    // 3D amber selection highlight ring
    const ringGeo = new THREE.RingGeometry(14, 16.5, 40);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    const selectionRing = new THREE.Mesh(ringGeo, ringMat);
    selectionRing.rotation.x = -Math.PI / 2;
    selectionRing.position.y = 0.55;
    selectionRing.visible = false;
    scene.add(selectionRing);

    const anchors = getSector03LabelAnchors();
    const _proj = new THREE.Vector3();
    const updateLabels = () => {
      if (!layersRef.current.labels) {
        setLabels([]);
        return;
      }
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const placed: ProjectedLabel[] = [];
      const sorted = [...anchors].sort((a, b) => b.priority - a.priority);
      for (const a of sorted) {
        if (!layersRef.current[a.layerKey]) continue;
        _proj.set(a.x, a.y, a.z).project(camera);
        if (_proj.z < -1 || _proj.z > 1) continue;
        const sx = (_proj.x * 0.5 + 0.5) * w;
        const sy = (-_proj.y * 0.5 + 0.5) * h;
        if (sx < 40 || sx > w - 40 || sy < 68 || sy > h - 90) continue;
        // Screen-space overlap decluttering
        const collides = placed.some((p) => Math.abs(p.sx - sx) < 92 && Math.abs(p.sy - sy) < 22);
        if (collides) continue;
        placed.push({ id: a.id, label: a.label, sx, sy, restricted: a.restricted });
      }
      setLabels(placed);
    };

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const st = sync && gl.getSyncParameter?.(sync, gl.SYNC_STATUS);
        if (sync && st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync?.(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame((now) => {
        renderDirty = false;
        const dt = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        const api = sceneRef.current;
        let transitioning = false;
        if (api && api.targetPos && api.targetLook) {
          const k = 1 - Math.exp(-5.5 * dt);
          camera.position.lerp(api.targetPos, k);
          controls.target.lerp(api.targetLook, k);
          if (
            camera.position.distanceTo(api.targetPos) < 0.8 &&
            controls.target.distanceTo(api.targetLook) < 0.8
          ) {
            camera.position.copy(api.targetPos);
            controls.target.copy(api.targetLook);
            api.targetPos = null;
            api.targetLook = null;
          } else {
            transitioning = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);
        updateLabels();

        const done = () => {
          renderBusy = false;
          if (renderDirty || transitioning) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    controls.addEventListener('change', requestRender);
    controls.addEventListener('start', () => {
      if (sceneRef.current) {
        sceneRef.current.targetPos = null;
        sceneRef.current.targetLook = null;
      }
    });

    // Raycast selection
    const raycaster = new THREE.Raycaster();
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
      const hits = raycaster.intersectObjects(
        [groups.sportsComplex, groups.sportsGrounds, groups.tihan, groups.trp],
        true
      );
      for (const hit of hits) {
        let cur: THREE.Object3D | null = hit.object;
        while (cur) {
          if (cur.userData?.selectable && cur.userData?.entityId) {
            setSelectedId(String(cur.userData.entityId));
            return;
          }
          cur = cur.parent;
        }
      }
      setSelectedId(null);
    };
    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    };
    window.addEventListener('resize', onResize);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    sceneRef.current = {
      scene,
      camera,
      controls,
      renderer,
      selectionRing,
      groups,
      hemiLight,
      sunLight,
      targetPos: null,
      targetLook: null,
      routeVisual: null,
      requestRender,
      updateLabels,
    };

    requestRender();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      controls.dispose();
      sceneRef.current?.routeVisual?.dispose();
      scene.traverse((obj) => {
        if ((obj as THREE.Mesh).geometry) {
          (obj as THREE.Mesh).geometry.dispose();
        }
        const m = (obj as THREE.Mesh).material;
        if (Array.isArray(m)) m.forEach((mm) => mm.dispose());
        else if (m) m.dispose();
      });
      envTex.dispose();
      renderer.dispose();
      sceneRef.current = null;
    };
  }, []);

  // Sync layers visibility
  useEffect(() => {
    const api = sceneRef.current;
    if (!api) return;
    api.groups.sportsComplex.visible = layers.sportsComplex;
    api.groups.sportsGrounds.visible = layers.sportsGrounds;
    api.groups.tihan.visible = layers.tihan;
    api.groups.trp.visible = layers.trp;
    api.groups.roads.visible = layers.roads;
    api.groups.pathways.visible = layers.pathways;
    api.groups.landscaping.visible = layers.landscaping;
    api.groups.infrastructure.visible = layers.infrastructure;
    api.requestRender();
  }, [layers]);

  // Sync lighting time-of-day
  useEffect(() => {
    const api = sceneRef.current;
    if (!api) return;
    if (timeOfDay === 'day') {
      api.scene.background = new THREE.Color(0xc8dcf0);
      api.scene.fog = new THREE.FogExp2(0xd5e2ec, 0.00048);
      api.hemiLight.intensity = 0.85;
      api.sunLight.color.setHex(0xfff1d6);
      api.sunLight.intensity = 1.9;
      api.sunLight.position.set(340, 480, 260);
    } else if (timeOfDay === 'golden') {
      api.scene.background = new THREE.Color(0xe6b68a);
      api.scene.fog = new THREE.FogExp2(0xdfa878, 0.00056);
      api.hemiLight.intensity = 0.6;
      api.sunLight.color.setHex(0xffb46b);
      api.sunLight.intensity = 2.1;
      api.sunLight.position.set(-480, 150, 220);
    } else {
      api.scene.background = new THREE.Color(0x142033);
      api.scene.fog = new THREE.FogExp2(0x172438, 0.00062);
      api.hemiLight.intensity = 0.35;
      api.sunLight.color.setHex(0x7ca2d6);
      api.sunLight.intensity = 0.75;
      api.sunLight.position.set(220, 280, -180);
    }
    api.requestRender();
  }, [timeOfDay]);

  // Update 3D selection highlight ring
  useEffect(() => {
    const api = sceneRef.current;
    if (!api) return;
    const entity = findSector03Entity(selectedId);
    if (entity) {
      api.selectionRing.position.set(entity.position.x, 0.65, entity.position.z);
      const rScale = entity.areaM2 ? Math.max(0.85, Math.min(3.8, Math.sqrt(entity.areaM2) / 28)) : 1.0;
      api.selectionRing.scale.set(rScale, rScale, 1);
      api.selectionRing.visible = true;
    } else {
      api.selectionRing.visible = false;
    }
    api.requestRender();
  }, [selectedId]);

  const flyToPreset = useCallback((id: string) => {
    const p = SECTOR_03_CAMERA_PRESETS.find((x) => x.id === id);
    const api = sceneRef.current;
    if (!p || !api) return;
    setActivePreset(id);
    api.targetPos = new THREE.Vector3(...p.position);
    api.targetLook = new THREE.Vector3(...p.target);
    api.requestRender();
  }, []);

  const focusEntity = useCallback((id: string) => {
    setSelectedId(id);
    const e = findSector03Entity(id);
    const api = sceneRef.current;
    if (!e || !api) return;
    const dist = e.areaM2 && e.areaM2 > 6000 ? 185 : 105;
    api.targetPos = new THREE.Vector3(e.position.x + dist * 0.72, dist * 0.62, e.position.z + dist * 0.78);
    api.targetLook = new THREE.Vector3(e.position.x, e.position.y + 4, e.position.z);
    api.requestRender();
  }, []);

  const handleComputeRoute = useCallback(() => {
    const api = sceneRef.current;
    if (!api) return;
    if (api.routeVisual) {
      api.scene.remove(api.routeVisual.group);
      api.routeVisual.dispose();
      api.routeVisual = null;
    }
    const res = findSector03RouteAttempt(routeFrom, routeTo);
    if (res.status === 'RESOLVED' && res.route) {
      setActiveRoute(res.route);
      setRouteError(null);
      const vis = buildSector03RouteVisual(res.route);
      api.scene.add(vis.group);
      api.routeVisual = vis;
      // Frame midpoint
      const mid = res.route.points[Math.floor(res.route.points.length / 2)];
      api.targetLook = new THREE.Vector3(mid.x, 0, mid.z);
      const span = Math.max(120, Math.min(720, res.route.distanceM * 0.85));
      api.targetPos = new THREE.Vector3(mid.x + span * 0.55, span * 0.72, mid.z + span * 0.75);
    } else {
      setActiveRoute(null);
      setRouteError(`${res.status}: ${res.message}`);
    }
    api.requestRender();
  }, [routeFrom, routeTo]);

  const handleClearRoute = useCallback(() => {
    const api = sceneRef.current;
    if (api?.routeVisual) {
      api.scene.remove(api.routeVisual.group);
      api.routeVisual.dispose();
      api.routeVisual = null;
      api.requestRender();
    }
    setActiveRoute(null);
    setRouteError(null);
  }, []);

  const selectedEntity = findSector03Entity(selectedId);

  return (
    <main className="relative w-full h-screen overflow-hidden bg-[#0f1419]">
      <div ref={containerRef} className="w-full h-full" />

      <Sector03Labels labels={labels} selectedId={selectedId} onSelect={focusEntity} />

      {/* Minimal Top-Left Title & Sector Switcher */}
      <header className="fixed top-3 left-3 right-3 z-20 flex flex-wrap items-start justify-between gap-2 pointer-events-none select-none">
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          <div className="px-3 py-1.5 rounded-lg bg-[#0e151e]/92 border border-white/15 text-white">
            <h1 className="text-xs sm:text-sm font-semibold tracking-tight leading-tight">
              {SECTOR_03_META.title}
            </h1>
            <div className="text-[10px] text-slate-300 tabular-nums">
              {SECTOR_03_META.originText}
            </div>
          </div>
          <div className="flex items-center rounded-lg overflow-hidden border border-white/20 bg-[#0e151e]/92 text-[11px] font-medium">
            <button type="button" onClick={onSwitchToSector01} className="px-2.5 py-1.5 text-slate-300 hover:bg-white/10">S01</button>
            <button type="button" onClick={onSwitchToSector02} className="px-2.5 py-1.5 text-slate-300 hover:bg-white/10 border-l border-white/10">S02</button>
            <span className="px-2.5 py-1.5 bg-amber-400 text-slate-950 font-semibold border-l border-white/10">S03</span>
            <button type="button" onClick={onSwitchToFullCampus} className="px-2.5 py-1.5 text-slate-300 hover:bg-white/10 border-l border-white/10">Full</button>
          </div>
        </div>
        <div className="pointer-events-auto">
          <Sector03Search onSelect={focusEntity} />
        </div>
      </header>

      {/* Compact Entity Inspector Drawer (only visible on selection) */}
      {selectedEntity && (
        <aside className="fixed top-20 left-3 z-20 w-72 max-w-[90vw] rounded-xl bg-[#0e151e]/95 border border-white/15 p-3 text-white shadow-2xl">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold leading-snug">{selectedEntity.name}</div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {selectedEntity.id} {selectedEntity.osmId ? `· OSM ${selectedEntity.osmId}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSelectedId(null)}
              className="p-1 rounded hover:bg-white/10 text-slate-400"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px]">
            <span className="px-1.5 py-0.5 rounded bg-white/10 text-slate-200">
              {selectedEntity.verificationStatus}
            </span>
            {selectedEntity.restricted && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-200 border border-amber-400/40">
                <ShieldAlert className="w-3 h-3" /> Restricted Testbed
              </span>
            )}
            {selectedEntity.areaM2 && (
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-slate-200 tabular-nums">
                {Math.round(selectedEntity.areaM2).toLocaleString()} m²
              </span>
            )}
          </div>
          <p className="mt-2 text-[11px] text-slate-300 leading-relaxed">{selectedEntity.notes}</p>
          <div className="mt-2 text-[10px] text-slate-400">Source: {selectedEntity.source}</div>
        </aside>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Side-Panel Occlusion) */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center w-[min(920px,95vw)]">
        <button
          type="button"
          onClick={() => setDockOpen((v) => !v)}
          className="inline-flex items-center gap-1 px-3 py-1 rounded-t-lg bg-[#0e151e]/94 border border-b-0 border-white/15 text-[10px] font-medium text-slate-200 hover:bg-[#1a2431]"
        >
          {dockOpen ? <ChevronDown className="w-3 h-3" /> : <ChevronUp className="w-3 h-3" />}
          {dockOpen ? 'Hide Controls' : 'Show Controls'}
        </button>

        {dockOpen && (
          <div className="w-full rounded-xl rounded-t-none sm:rounded-t-xl bg-[#0e151e]/95 border border-white/15 px-3 py-2.5 text-white shadow-2xl">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2 border-b border-white/10">
              <div className="flex items-center gap-1 text-[11px]">
                {(['views', 'layers', 'route'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setDockTab(t)}
                    className={`px-2.5 py-1 rounded capitalize transition-colors ${
                      dockTab === t
                        ? 'bg-amber-400 text-slate-950 font-semibold'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {t === 'route' ? (
                      <span className="inline-flex items-center gap-1">
                        <Navigation className="w-3 h-3" /> Walk Route
                      </span>
                    ) : (
                      t
                    )}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 text-[10px]">
                {(['day', 'golden', 'dusk'] as const).map((tod) => (
                  <button
                    key={tod}
                    type="button"
                    onClick={() => setTimeOfDay(tod)}
                    className={`px-2 py-0.5 rounded capitalize ${
                      timeOfDay === tod ? 'bg-white/20 text-white font-semibold' : 'text-slate-400 hover:bg-white/10'
                    }`}
                  >
                    {tod}
                  </button>
                ))}
              </div>
            </div>

            {dockTab === 'views' && (
              <div className="flex flex-wrap gap-1.5">
                {SECTOR_03_CAMERA_PRESETS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => flyToPreset(p.id)}
                    className={`px-2.5 py-1 rounded-md text-[11px] transition-colors ${
                      activePreset === p.id
                        ? 'bg-amber-400/20 text-amber-200 border border-amber-400/50'
                        : 'bg-white/5 text-slate-200 hover:bg-white/12 border border-white/10'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            )}

            {dockTab === 'layers' && (
              <div className="flex flex-wrap gap-2 text-[11px]">
                {(
                  [
                    ['sportsComplex', 'SNCC / Pool / OAT'],
                    ['sportsGrounds', 'Track / Grounds / Courts'],
                    ['tihan', 'TiHAN Testbed'],
                    ['trp', 'TRP Research Park'],
                    ['roads', 'Public Roads'],
                    ['pathways', 'Walkways'],
                    ['landscaping', 'Landscaping'],
                    ['infrastructure', 'Lighting & Parking'],
                    ['labels', 'Labels'],
                  ] as Array<[keyof Sector03LayerState, string]>
                ).map(([key, label]) => (
                  <label key={key} className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white/5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={layers[key]}
                      onChange={(e) => setLayers((prev) => ({ ...prev, [key]: e.target.checked }))}
                      className="accent-amber-400"
                    />
                    <span className="text-slate-200">{label}</span>
                  </label>
                ))}
              </div>
            )}

            {dockTab === 'route' && (
              <Sector03Navigation
                routeFrom={routeFrom}
                routeTo={routeTo}
                onChangeFrom={setRouteFrom}
                onChangeTo={setRouteTo}
                onRoute={handleComputeRoute}
                onClear={handleClearRoute}
                activeRoute={activeRoute}
                routeError={routeError}
              />
            )}
          </div>
        )}
      </div>
    </main>
  );
}
