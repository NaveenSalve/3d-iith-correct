import { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { TimeOfDay } from '../types/campus';
import { createSector01Materials, Sector01MaterialSet } from './sector01Materials';
import { SECTOR_01_BUILDINGS, SECTOR_01_CAMERA_PRESETS } from './sector01Data';
import { ProjectedLabel } from './types';
import { AcademicCoreBuildings } from './AcademicCoreBuildings';
import { Sector01RoadNetwork } from './Sector01RoadNetwork';
import { Sector01Landscape } from './Sector01Landscape';
import { Sector01Labels } from './Sector01Labels';
import { Sector01Navigation, Sector01LayerToggles } from './Sector01Navigation';
import { Sector01SpatialAuditModal } from './Sector01SpatialAuditModal';

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const SKY_CONFIG: Record<
  TimeOfDay,
  {
    bg: number;
    fog: number;
    fogDensity: number;
    sunColor: number;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    exposure: number;
    glassEmissive: number;
    lampEmissive: number;
  }
> = {
  day: {
    bg: 0xcfe2f2,
    fog: 0xd9e6f0,
    fogDensity: 0.00085,
    sunColor: 0xfff5e0,
    sunIntensity: 2.55,
    sunPos: [210, 220, 140],
    hemiSky: 0xddeeff,
    hemiGround: 0x8f836a,
    hemiIntensity: 1.05,
    exposure: 1.06,
    glassEmissive: 0.04,
    lampEmissive: 0.12,
  },
  golden: {
    bg: 0xefc39c,
    fog: 0xe6be9e,
    fogDensity: 0.00105,
    sunColor: 0xffb36c,
    sunIntensity: 2.75,
    sunPos: [-260, 72, 130],
    hemiSky: 0xf4c9a2,
    hemiGround: 0x624f42,
    hemiIntensity: 0.88,
    exposure: 1.12,
    glassEmissive: 0.34,
    lampEmissive: 0.95,
  },
  night: {
    bg: 0x0e1624,
    fog: 0x101928,
    fogDensity: 0.00135,
    sunColor: 0x8db0e6,
    sunIntensity: 0.72,
    sunPos: [-120, 190, -140],
    hemiSky: 0x2a3f66,
    hemiGround: 0x1b1e24,
    hemiIntensity: 0.55,
    exposure: 0.98,
    glassEmissive: 0.65,
    lampEmissive: 2.1,
  },
};

export function Sector01Scene({
  onSwitchToFullCampus,
}: {
  onSwitchToFullCampus: () => void;
}) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [rootGroup, setRootGroup] = useState<THREE.Group | null>(null);
  const [materials, setMaterials] = useState<Sector01MaterialSet | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('day');
  const [layers, setLayers] = useState<Sector01LayerToggles>({
    roads: true,
    pathways: true,
    landscaping: true,
    infrastructure: true,
    context: true,
  });
  const [showAuditModal, setShowAuditModal] = useState(false);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const toggleLayer = useCallback((key: keyof Sector01LayerToggles) => {
    setLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  }, []);

  const proxiesRef = useRef<THREE.Object3D[]>([]);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const requestRenderRef = useRef<() => void>(() => {});
  const tweenRef = useRef<{
    active: boolean;
    fromPos: THREE.Vector3;
    toPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toTarget: THREE.Vector3;
    startTime: number;
    duration: number;
  }>({
    active: false,
    fromPos: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
    startTime: 0,
    duration: 750,
  });

  const animateCameraTo = useCallback((pos: [number, number, number], target: [number, number, number]) => {
    const cam = cameraRef.current;
    const ctrl = controlsRef.current;
    if (!cam || !ctrl) return;
    tweenRef.current = {
      active: true,
      fromPos: cam.position.clone(),
      toPos: new THREE.Vector3(pos[0], pos[1], pos[2]),
      fromTarget: ctrl.target.clone(),
      toTarget: new THREE.Vector3(target[0], target[1], target[2]),
      startTime: performance.now(),
      duration: 820,
    };
    requestRenderRef.current();
  }, []);

  const handleSelectBuilding = useCallback(
    (id: string | null) => {
      setSelectedId(id);
      if (!id) return;
      const b = SECTOR_01_BUILDINGS.find((item) => item.id === id);
      if (!b) return;
      const span = Math.max(b.bbox.widthM, b.bbox.depthM);
      const dist = Math.max(82, span * 1.15);
      const offsetX = id === 'IITH-AC-003' ? dist * 0.48 : dist * 0.68;
      const offsetZ = id === 'IITH-AC-001' ? -dist * 0.68 : dist * 0.72;
      animateCameraTo(
        [b.position.x + offsetX, Math.max(36, b.heightM * 2.6), b.position.z + offsetZ],
        [b.position.x, b.heightM * 0.42, b.position.z]
      );
      requestRenderRef.current();
    },
    [animateCameraTo]
  );

  const handleCameraPreset = useCallback(
    (presetKey: string) => {
      const p = SECTOR_01_CAMERA_PRESETS[presetKey];
      if (!p) return;
      animateCameraTo(p.pos, p.target);
    },
    [animateCameraTo]
  );

  const handleReset = useCallback(() => {
    setSelectedId(null);
    const p = SECTOR_01_CAMERA_PRESETS.aerial;
    animateCameraTo(p.pos, p.target);
  }, [animateCameraTo]);

  const handleCaptureScreenshot = useCallback(() => {
    const renderer = rendererRef.current;
    const scene = sceneRef.current;
    const camera = cameraRef.current;
    if (!renderer || !scene || !camera) return;
    renderer.render(scene, camera);
    const dataUrl = renderer.domElement.toDataURL('image/png');
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = `IITH_Sector01_${selectedId || 'view'}_${timeOfDay}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setExportNotice(`Saved PNG screenshot`);
    setTimeout(() => setExportNotice(null), 2200);
  }, [selectedId, timeOfDay]);

  const exportNodeAsGlb = useCallback((obj: THREE.Object3D | undefined, filename: string) => {
    if (!obj) return;
    const exporter = new GLTFExporter();
    exporter.parse(
      obj,
      (result) => {
        if (result instanceof ArrayBuffer) {
          downloadBlob(new Blob([result], { type: 'model/gltf-binary' }), filename);
          setExportNotice(`Exported ${filename}`);
          setTimeout(() => setExportNotice(null), 2600);
        }
      },
      (err) => {
        console.error('GLB export error:', err);
        setExportNotice('Export failed — check console.');
        setTimeout(() => setExportNotice(null), 2600);
      },
      { binary: true }
    );
  }, []);

  const handleExportCombinedGlb = useCallback(() => {
    exportNodeAsGlb(rootGroup ?? undefined, 'IITH_Sector_01_Academic_Core_Updated.glb');
  }, [rootGroup, exportNodeAsGlb]);

  const handleExportBuildingGlb = useCallback(
    (id: string) => {
      const b = SECTOR_01_BUILDINGS.find((item) => item.id === id);
      if (!b || !rootGroup) return;
      let target: THREE.Object3D | undefined;
      rootGroup.traverse((child) => {
        if (child.userData?.buildingId === id && child.type === 'Group') {
          target = child;
        }
      });
      exportNodeAsGlb(target, b.glbFile);
    },
    [rootGroup, exportNodeAsGlb]
  );

  // Initialize Three.js WebGL Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const scene = new THREE.Scene();
    const sky = SKY_CONFIG.day;
    scene.background = new THREE.Color(sky.bg);
    scene.fog = new THREE.FogExp2(sky.fog, sky.fogDensity);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 2400);
    const hero = SECTOR_01_CAMERA_PRESETS.aerial;
    camera.position.set(...hero.pos);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });

    // Software WebGL guard (only used for rendering cost, never identity/camera)
    const gl = renderer.getContext();
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = debugInfo ? String(gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL)) : '';
    const isSoftwareGl = /swiftshader|llvmpipe|software/i.test(rendererStr);

    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = sky.exposure;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Procedural IBL via RoomEnvironment
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    pmrem.dispose();

    // Lighting rig
    const hemi = new THREE.HemisphereLight(sky.hemiSky, sky.hemiGround, sky.hemiIntensity);
    scene.add(hemi);
    hemiLightRef.current = hemi;

    const sun = new THREE.DirectionalLight(sky.sunColor, sky.sunIntensity);
    sun.position.set(...sky.sunPos);
    sun.castShadow = !isSoftwareGl;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 20;
    sun.shadow.camera.far = 900;
    const d = 280;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.04;
    scene.add(sun);
    sunLightRef.current = sun;

    const fill = new THREE.DirectionalLight(0xaec8e8, 0.45);
    fill.position.set(-180, 120, -160);
    scene.add(fill);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...hero.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.maxPolarAngle = Math.PI * 0.488;
    controls.minDistance = 24;
    controls.maxDistance = 880;
    controls.update();
    controlsRef.current = controls;

    const root = new THREE.Group();
    root.name = 'Sector01_Root';
    scene.add(root);

    const matSet = createSector01Materials();
    setMaterials(matSet);
    setRootGroup(root);

    // Reusable scratch vectors for label projection and raycasting
    const projVec = new THREE.Vector3();
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    let rafId: number | null = null;
    let alive = true;

    const projectLabels = () => {
      const rect = renderer.domElement.getBoundingClientRect();
      const next: ProjectedLabel[] = SECTOR_01_BUILDINGS.map((b) => {
        projVec.set(b.position.x, b.heightM + 5.5, b.position.z);
        projVec.project(camera);
        const visible = projVec.z >= -1 && projVec.z <= 1;
        return {
          id: b.id,
          code: b.id,
          name: b.shortName,
          status: b.status,
          x: (projVec.x * 0.5 + 0.5) * rect.width,
          y: (-projVec.y * 0.5 + 0.5) * rect.height,
          visible,
        };
      });
      setLabels(next);
    };

    const drawFrame = () => {
      rafId = null;
      if (!alive) return;

      let keepRunning = false;

      if (tweenRef.current.active) {
        const tw = tweenRef.current;
        const t = Math.min(1, (performance.now() - tw.startTime) / tw.duration);
        const ease = 1 - Math.pow(1 - t, 3);
        camera.position.lerpVectors(tw.fromPos, tw.toPos, ease);
        controls.target.lerpVectors(tw.fromTarget, tw.toTarget, ease);
        if (t >= 1) tw.active = false;
        else keepRunning = true;
      }

      if (controls.update()) {
        keepRunning = true;
      }

      renderer.render(scene, camera);
      projectLabels();

      if (keepRunning) {
        scheduleRender();
      }
    };

    const scheduleRender = () => {
      if (rafId !== null || !alive) return;
      rafId = requestAnimationFrame(drawFrame);
    };
    requestRenderRef.current = scheduleRender;

    controls.addEventListener('change', scheduleRender);

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(proxiesRef.current, false);
      const hitId = hits.length > 0 ? String(hits[0].object.userData.buildingId) : null;
      setHoveredId((prev) => {
        if (prev !== hitId) scheduleRender();
        return hitId;
      });
      renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(proxiesRef.current, false);
      if (hits.length > 0) {
        handleSelectBuilding(String(hits[0].object.userData.buildingId));
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      scheduleRender();
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    window.addEventListener('resize', onResize);

    // Trigger initial frames after React children mount
    const t0 = setTimeout(scheduleRender, 60);

    return () => {
      alive = false;
      clearTimeout(t0);
      if (rafId !== null) cancelAnimationFrame(rafId);
      controls.removeEventListener('change', scheduleRender);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', onResize);
      controls.dispose();
      envRT.dispose();
      matSet.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-render whenever selection, hover, context toggle, or timeOfDay updates
  useEffect(() => {
    const scene = sceneRef.current;
    const renderer = rendererRef.current;
    const sun = sunLightRef.current;
    const hemi = hemiLightRef.current;
    const cfg = SKY_CONFIG[timeOfDay];
    if (scene && renderer && sun && hemi) {
      scene.background = new THREE.Color(cfg.bg);
      scene.fog = new THREE.FogExp2(cfg.fog, cfg.fogDensity);
      sun.color.setHex(cfg.sunColor);
      sun.intensity = cfg.sunIntensity;
      sun.position.set(...cfg.sunPos);
      hemi.color.setHex(cfg.hemiSky);
      hemi.groundColor.setHex(cfg.hemiGround);
      hemi.intensity = cfg.hemiIntensity;
      renderer.toneMappingExposure = cfg.exposure;
    }
    if (materials) {
      materials.glassInteriorGlow.emissiveIntensity = cfg.glassEmissive;
      materials.glassCurtain.emissiveIntensity = cfg.glassEmissive * 0.45;
      materials.glassSkylight.emissiveIntensity = cfg.glassEmissive * 0.7;
      materials.windowNeutral.emissiveIntensity = cfg.glassEmissive * 0.3;
      materials.lampBulb.emissiveIntensity = cfg.lampEmissive;
    }
    requestRenderRef.current();
  }, [timeOfDay, selectedId, hoveredId, layers, materials]);

  const handleProxiesReady = useCallback((proxies: THREE.Object3D[]) => {
    proxiesRef.current = proxies;
    setTimeout(() => requestRenderRef.current(), 40);
  }, []);

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#cfe2f2]">
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="absolute inset-0 w-full h-full" />

      {/* Three.js logical sub-modules mounting into rootGroup */}
      <Sector01Landscape
        parent={rootGroup}
        materials={materials}
        showLandscaping={layers.landscaping}
        showInfrastructure={layers.infrastructure}
      />
      <Sector01RoadNetwork
        parent={rootGroup}
        materials={materials}
        showRoads={layers.roads}
        showPathways={layers.pathways}
      />
      <AcademicCoreBuildings
        rootGroup={rootGroup}
        materials={materials}
        selectedId={selectedId}
        hoveredId={hoveredId}
        showContext={layers.context}
        onProxiesReady={handleProxiesReady}
      />

      {/* Minimal Top-Left Brand Header */}
      <header className="fixed top-4 left-4 z-20 pointer-events-none select-none">
        <div className="px-3.5 py-2 rounded-lg border bg-[#0e151d]/90 border-white/14 text-white">
          <h1
            className="text-sm sm:text-base font-semibold tracking-tight leading-tight"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            IITH Campus360 · Sector 01
          </h1>
          <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
            Central Academic Core · 5 OSM Sites · Kandi, Sangareddy
          </div>
        </div>
      </header>

      {/* Brief non-intrusive export toast */}
      {exportNotice && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-40 px-3 py-1.5 rounded-lg bg-[#0f1722] border border-amber-400/45 text-xs text-amber-200 shadow-lg">
          {exportNotice}
        </div>
      )}

      {/* Projected 3D Building Labels */}
      <Sector01Labels labels={labels} selectedId={selectedId} onSelect={handleSelectBuilding} />

      {/* Collapsible Navigation Dock & Contextual Inspector */}
      <Sector01Navigation
        selectedId={selectedId}
        timeOfDay={timeOfDay}
        layers={layers}
        onToggleLayer={toggleLayer}
        onSelectBuilding={handleSelectBuilding}
        onCameraPreset={handleCameraPreset}
        onTimeOfDay={setTimeOfDay}
        onReset={handleReset}
        onCaptureScreenshot={handleCaptureScreenshot}
        onExportCombinedGlb={handleExportCombinedGlb}
        onExportBuildingGlb={handleExportBuildingGlb}
        onSwitchToFullCampus={onSwitchToFullCampus}
        onShowMismatchReport={() => setShowAuditModal(true)}
      />

      {/* Spatial Verification & Coordinate Mismatch Audit Modal */}
      <Sector01SpatialAuditModal open={showAuditModal} onClose={() => setShowAuditModal(false)} />
    </div>
  );
}
