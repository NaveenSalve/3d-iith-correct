import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { createCampusMaterials } from '../materials/campusMaterials';
import { buildCampusBuildingMesh, BuiltBuilding } from '../buildings/buildingFactory';
import { buildCampusEnvironment } from '../geography/campusEnvironment';
import { groundHeightAt } from '../geography/coords';
import { RouteRenderer } from '../navigation/routeRenderer';
import { useCampusStore } from '../stores/useCampusStore';
import {
  buildCampusGeoJSON,
  CAMPUS_ASSETS,
  CAMPUS_BUILDINGS,
  CAMPUS_LOCATIONS,
  CAMPUS_WALK_GRAPH,
  OSM_CAMPUS_GIS,
} from '../data/campusData';
import { CameraPreset, TimeOfDay } from '../types/campus';

interface LabelProjection {
  id: string;
  text: string;
  x: number;
  y: number;
  isSelected: boolean;
  isHovered: boolean;
  category: string;
}

const KEY_LANDMARK_IDS = new Set([
  'IITH-NODE-GATE',
  'IITH-OSM-742765533', // Faculty Tower (18F)
  'IITH-NODE-STAFF-STOP',
  'IITH-OSM-1217761063', // Convention Center
  'IITH-OSM-1110938615', // TRP
  'IITH-OSM-1110938616', // TIP
  'IITH-NODE-ISTHARA',
  'IITH-OSM-1213984937', // IITH Hospital
  'IITH-OSM-1213984936', // MSH
  'IITH-OSM-1249792332', // Admin Block
  'IITH-OSM-1249792333', // KRC
  'IITH-OSM-1249792334', // LHC
  'IITH-OSM-1252801129', // DoD
  'IITH-OSM-742438559', // Academic Block A
  'IITH-OSM-742763191', // Academic Block C
  'IITH-NODE-HOSTEL-CIRCLE',
  'IITH-OSM-1214028278', // New Hostel Mess
  'IITH-NODE-TIHAN',
  'IITH-OSM-1242150847', // SNCC
]);

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  aerial: { pos: [-960, 820, 1340], target: [40, 12, -100] },
  topdown: { pos: [20, 2950, 25], target: [20, 0, 20] },
  ground: { pos: [-160, 26, 260], target: [-20, 18, -180] },
  academic: { pos: [-380, 290, 220], target: [-40, 16, -240] },
  hostels: { pos: [520, 340, -180], target: [160, 16, -680] },
  sports: { pos: [-260, 320, -680], target: [80, 10, -1080] },
  research: { pos: [-560, 260, 620], target: [-280, 12, 340] },
  towers: { pos: [-620, 240, 1080], target: [-300, 26, 780] },
};

const LIGHTING_CONFIGS: Record<
  TimeOfDay,
  {
    bg: number;
    fogDensity: number;
    sunColor: number;
    sunIntensity: number;
    sunPos: [number, number, number];
    hemiSky: number;
    hemiGround: number;
    hemiIntensity: number;
    exposure: number;
    windowGlow: number;
  }
> = {
  day: {
    bg: 0xc9dbe8,
    fogDensity: 0.00024,
    sunColor: 0xfff3dc,
    sunIntensity: 2.35,
    sunPos: [680, 780, 480],
    hemiSky: 0xdbeeff,
    hemiGround: 0x736b58,
    hemiIntensity: 1.05,
    exposure: 1.05,
    windowGlow: 0.0,
  },
  golden: {
    bg: 0xd6b092,
    fogDensity: 0.00028,
    sunColor: 0xffb36b,
    sunIntensity: 2.15,
    sunPos: [-780, 260, 420],
    hemiSky: 0xf4cfb0,
    hemiGround: 0x5c4a3d,
    hemiIntensity: 0.78,
    exposure: 1.02,
    windowGlow: 0.35,
  },
  night: {
    bg: 0x0e1726,
    fogDensity: 0.00032,
    sunColor: 0x9ab8e8,
    sunIntensity: 0.65,
    sunPos: [-380, 520, -320],
    hemiSky: 0x263a5c,
    hemiGround: 0x16181e,
    hemiIntensity: 0.55,
    exposure: 1.08,
    windowGlow: 1.35,
  },
};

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

// Pre-allocated scratch math helpers (zero GC inside render loop)
const _projVec = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _bgColorTarget = new THREE.Color();
const _sunColorTarget = new THREE.Color();
const _hemiSkyTarget = new THREE.Color();
const _hemiGroundTarget = new THREE.Color();
const _sunPosTarget = new THREE.Vector3();

export const CampusScene: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglLost, setWebglLost] = useState(false);
  const [labels, setLabels] = useState<LabelProjection[]>([]);
  const labelsRef = useRef<LabelProjection[]>([]);

  const selectedBuildingId = useCampusStore((s) => s.selectedBuildingId);
  const hoveredBuildingId = useCampusStore((s) => s.hoveredBuildingId);
  const activeCategory = useCampusStore((s) => s.activeCategory);
  const timeOfDay = useCampusStore((s) => s.timeOfDay);
  const cameraPreset = useCampusStore((s) => s.cameraPreset);
  const cameraVersion = useCampusStore((s) => s.cameraVersion);
  const showLabels = useCampusStore((s) => s.showLabels);
  const activeRoute = useCampusStore((s) => s.activeRoute);
  const isRoutePlaying = useCampusStore((s) => s.isRoutePlaying);
  const routeProgress = useCampusStore((s) => s.routeProgress);
  const exportSignal = useCampusStore((s) => s.exportSignal);

  // Store refs to scene handles so React updates never tear down WebGL
  const apiRef = useRef<{
    scene: THREE.Scene;
    buildingsGroup: THREE.Group;
    builtMap: Map<string, BuiltBuilding>;
    routeRenderer: RouteRenderer;
    flyTo: (pos: [number, number, number], target: [number, number, number]) => void;
    requestRender: () => void;
    updateHighlights: () => void;
    updateLightingTarget: (mode: TimeOfDay) => void;
    exportGLB: () => void;
    setAnimFlag: () => void;
  } | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL detection via GPU renderer string (never UA)
    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHTING_CONFIGS.day.exposure;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglLost(true);
    };
    const onContextRestored = () => {
      setWebglLost(false);
      requestRender();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const initialLight = LIGHTING_CONFIGS[useCampusStore.getState().timeOfDay];
    scene.background = new THREE.Color(initialLight.bg);
    const fog = new THREE.FogExp2(initialLight.bg, initialLight.fogDensity);
    scene.fog = fog;

    // Mandatory studio environment reflections (RoomEnvironment + PMREMGenerator)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 4, 8500);
    // Start slightly elevated for a smooth initial aerial fly-in over full 2.82 km campus
    camera.position.set(-1240, 1060, 1680);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.minDistance = 28;
    controls.maxDistance = 3800;
    controls.target.set(40, 12, -100);
    controls.update();

    // Balanced warm/cool outdoor rig
    const sunLight = new THREE.DirectionalLight(initialLight.sunColor, initialLight.sunIntensity);
    sunLight.position.set(...initialLight.sunPos);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    const d = 1480;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.camera.near = 60;
    sunLight.shadow.camera.far = 3400;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.04;
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight(
      initialLight.hemiSky,
      initialLight.hemiGround,
      initialLight.hemiIntensity
    );
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0xc2dcf2, 0.45);
    rimLight.position.set(-600, 320, -680);
    scene.add(rimLight);

    // Build Procedural PBR Materials
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const mats = createCampusMaterials(maxAniso, isSoftwareGl);

    // Build real OSM boundary, 195 roads/footpaths/TiHAN track, 9 sports grounds, trees
    const envGroup = buildCampusEnvironment(mats, CAMPUS_BUILDINGS, OSM_CAMPUS_GIS);
    scene.add(envGroup);

    // Build Campus Buildings (each grounded on terrain height)
    const buildingsGroup = new THREE.Group();
    buildingsGroup.name = 'IITH_Buildings';
    const builtMap = new Map<string, BuiltBuilding>();
    const proxyMeshes: THREE.Mesh[] = [];

    CAMPUS_BUILDINGS.forEach((b, idx) => {
      const built = buildCampusBuildingMesh(b, mats, idx);
      const gy = groundHeightAt(b.position.x, b.position.z);
      built.group.position.set(b.position.x, gy, b.position.z);
      buildingsGroup.add(built.group);
      builtMap.set(b.id, built);
      proxyMeshes.push(built.proxyMesh);
    });
    scene.add(buildingsGroup);

    // Pedestrian A* Route Overlay
    const routeRenderer = new RouteRenderer();
    scene.add(routeRenderer.group);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting setup (Layer 1 invisible proxy boxes)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let lastHoverTime = 0;
    let pointerDownPos = { x: 0, y: 0 };

    // Smooth camera transition & lighting target state
    let isFlying = true;
    _targetCamPos.set(...CAMERA_PRESETS.aerial.pos);
    _targetLookAt.set(...CAMERA_PRESETS.aerial.target);

    let lightTransitioning = false;
    let activeLightTarget = initialLight;

    controls.addEventListener('start', () => {
      isFlying = false;
    });

    const updateHighlights = () => {
      const { selectedBuildingId: selId, hoveredBuildingId: hovId, activeCategory: cat } =
        useCampusStore.getState();
      builtMap.forEach((built, id) => {
        const isSel = id === selId;
        const isHov = id === hovId;
        const ringMat = built.highlightRing.material as THREE.MeshBasicMaterial;
        const matchesCat = cat === 'All' || built.building.category === cat;

        if (isSel) {
          ringMat.color.setHex(0xf59e0b);
          ringMat.opacity = 0.92;
        } else if (isHov) {
          ringMat.color.setHex(0x38bdf8);
          ringMat.opacity = 0.72;
        } else if (cat !== 'All' && matchesCat) {
          ringMat.color.setHex(0x10b981);
          ringMat.opacity = 0.45;
        } else {
          ringMat.opacity = 0.0;
        }
      });
    };

    const projectLabels = () => {
      const state = useCampusStore.getState();
      if (!state.showLabels) {
        if (labelsRef.current.length > 0) {
          labelsRef.current = [];
          setLabels([]);
        }
        return;
      }
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const next: LabelProjection[] = [];

      for (const b of CAMPUS_BUILDINGS) {
        const isSel = b.id === state.selectedBuildingId;
        const isHov = b.id === state.hoveredBuildingId;
        const showForCat =
          state.activeCategory !== 'All' && b.category === state.activeCategory;
        const shouldShow =
          isSel || isHov || showForCat || (state.activeCategory === 'All' && KEY_LANDMARK_IDS.has(b.id));
        if (!shouldShow) continue;

        const gy = groundHeightAt(b.position.x, b.position.z);
        _projVec.set(b.position.x, gy + b.height + 5.5, b.position.z);
        _projVec.project(camera);

        if (_projVec.z < -1 || _projVec.z > 1) continue;
        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;
        if (sx < -60 || sx > w + 60 || sy < -30 || sy > h + 30) continue;

        next.push({
          id: b.id,
          text: b.shortName,
          x: Math.round(sx),
          y: Math.round(sy),
          isSelected: isSel,
          isHovered: isHov,
          category: b.category,
        });
      }
      labelsRef.current = next;
      setLabels(next);
    };

    // Paced on-demand render engine
    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let lastLabelSync = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    function stepAndRender() {
      if (disposed) return;
      renderDirty = false;

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      let needsNext = false;

      // 1. Camera preset / focus exponential damping
      if (isFlying) {
        const lambda = isSoftwareGl ? 9.0 : 4.2;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetCamPos.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetCamPos.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetCamPos.z, lambda, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _targetLookAt.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _targetLookAt.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _targetLookAt.z, lambda, dt);

        if (
          camera.position.distanceTo(_targetCamPos) < 1.2 &&
          controls.target.distanceTo(_targetLookAt) < 0.8
        ) {
          camera.position.copy(_targetCamPos);
          controls.target.copy(_targetLookAt);
          isFlying = false;
        } else {
          needsNext = true;
        }
      }

      // 2. Smooth Day / Golden / Night lighting transition
      if (lightTransitioning) {
        const lRate = Math.min(1, dt * 4.5);
        _bgColorTarget.setHex(activeLightTarget.bg);
        _sunColorTarget.setHex(activeLightTarget.sunColor);
        _hemiSkyTarget.setHex(activeLightTarget.hemiSky);
        _hemiGroundTarget.setHex(activeLightTarget.hemiGround);
        _sunPosTarget.set(...activeLightTarget.sunPos);

        (scene.background as THREE.Color).lerp(_bgColorTarget, lRate);
        fog.color.copy(scene.background as THREE.Color);
        fog.density = THREE.MathUtils.lerp(fog.density, activeLightTarget.fogDensity, lRate);
        sunLight.color.lerp(_sunColorTarget, lRate);
        sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, activeLightTarget.sunIntensity, lRate);
        sunLight.position.lerp(_sunPosTarget, lRate);
        hemiLight.color.lerp(_hemiSkyTarget, lRate);
        hemiLight.groundColor.lerp(_hemiGroundTarget, lRate);
        hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, activeLightTarget.hemiIntensity, lRate);
        renderer.toneMappingExposure = THREE.MathUtils.lerp(
          renderer.toneMappingExposure,
          activeLightTarget.exposure,
          lRate
        );
        mats.windowGlowMat.emissiveIntensity = THREE.MathUtils.lerp(
          mats.windowGlowMat.emissiveIntensity,
          activeLightTarget.windowGlow,
          lRate
        );

        if (Math.abs(sunLight.intensity - activeLightTarget.sunIntensity) < 0.02) {
          lightTransitioning = false;
        } else {
          needsNext = true;
        }
      }

      // 3. Pedestrian A* animated beacon
      const st = useCampusStore.getState();
      if (st.activeRoute && st.isRoutePlaying) {
        const speedPerSec = 18 / Math.max(40, st.activeRoute.distanceM); // Smooth campus pace preview
        const nextP = (st.routeProgress + speedPerSec * dt) % 1;
        st.setRouteProgress(nextP);
        routeRenderer.updateProgress(nextP, now / 1000);
        needsNext = true;
      } else if (st.activeRoute) {
        routeRenderer.updateProgress(st.routeProgress, now / 1000);
      }

      controls.update();
      renderer.render(scene, camera);

      if (now - lastLabelSync > 90 || !needsNext) {
        lastLabelSync = now;
        projectLabels();
      }

      const done = () => {
        renderBusy = false;
        if (renderDirty || needsNext) {
          requestRender();
        }
      };

      if (isSoftwareGl) afterDraw(done);
      else done();
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(stepAndRender);
    }

    controls.addEventListener('change', () => {
      requestRender();
    });

    // Pointer picking (hover + click-without-drag)
    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 65) return;
      lastHoverTime = now;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(proxyMeshes, false);
      const hitId = hits.length > 0 ? (hits[0].object.userData.buildingId as string) : null;
      const prev = useCampusStore.getState().hoveredBuildingId;
      if (hitId !== prev) {
        useCampusStore.getState().setHoveredBuilding(hitId);
        renderer.domElement.style.cursor = hitId ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dx = e.clientX - pointerDownPos.x;
      const dy = e.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 6) return; // Dragged camera, not a click

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(proxyMeshes, false);
      if (hits.length > 0) {
        const hitId = hits[0].object.userData.buildingId as string;
        useCampusStore.getState().selectBuilding(hitId, true);
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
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

    // GLB binary exporter
    const exportGLB = () => {
      const exporter = new GLTFExporter();
      exporter.parse(
        buildingsGroup,
        (result) => {
          if (result instanceof ArrayBuffer) {
            downloadBlob(
              new Blob([result], { type: 'model/gltf-binary' }),
              'IITH_Campus360_Buildings.glb'
            );
          } else {
            downloadBlob(
              new Blob([JSON.stringify(result, null, 2)], { type: 'application/json' }),
              'IITH_Campus360_Buildings.gltf'
            );
          }
        },
        (err) => {
          console.error('GLB export failed:', err);
        },
        { binary: true }
      );
    };

    apiRef.current = {
      scene,
      buildingsGroup,
      builtMap,
      routeRenderer,
      flyTo: (pos, target) => {
        _targetCamPos.set(...pos);
        _targetLookAt.set(...target);
        isFlying = true;
        requestRender();
      },
      requestRender,
      updateHighlights,
      updateLightingTarget: (mode) => {
        activeLightTarget = LIGHTING_CONFIGS[mode];
        lightTransitioning = true;
        requestRender();
      },
      exportGLB,
      setAnimFlag: () => requestRender(),
    };

    // Kick off initial aerial fly-in
    updateHighlights();
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      routeRenderer.dispose();
      envTex.dispose();
      mats.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      apiRef.current = null;
    };
  }, []);

  // React to selection / hover / category changes
  useEffect(() => {
    apiRef.current?.updateHighlights();
    apiRef.current?.requestRender();
  }, [selectedBuildingId, hoveredBuildingId, activeCategory, showLabels]);

  // React to lighting mode
  useEffect(() => {
    apiRef.current?.updateLightingTarget(timeOfDay);
  }, [timeOfDay]);

  // React to camera preset or building focus
  useEffect(() => {
    const api = apiRef.current;
    if (!api || cameraVersion === 0) return;

    if (selectedBuildingId) {
      const b = CAMPUS_BUILDINGS.find((x) => x.id === selectedBuildingId);
      if (b) {
        const gy = groundHeightAt(b.position.x, b.position.z);
        const radius = Math.max(b.footprint.width, b.footprint.depth) * 1.45 + 48;
        api.flyTo(
          [b.position.x + radius * 0.68, gy + radius * 0.56 + b.height, b.position.z + radius * 0.85],
          [b.position.x, gy + b.height * 0.45, b.position.z]
        );
        return;
      }
    }
    const p = CAMERA_PRESETS[cameraPreset];
    api.flyTo(p.pos, p.target);
  }, [cameraPreset, cameraVersion, selectedBuildingId]);

  // React to active route changes
  useEffect(() => {
    const api = apiRef.current;
    if (!api) return;
    api.routeRenderer.setRoute(activeRoute);
    if (activeRoute && activeRoute.points.length > 1) {
      // Frame the whole walking route comfortably
      let minX = Infinity,
        maxX = -Infinity,
        minZ = Infinity,
        maxZ = -Infinity;
      for (const p of activeRoute.points) {
        if (p.x < minX) minX = p.x;
        if (p.x > maxX) maxX = p.x;
        if (p.z < minZ) minZ = p.z;
        if (p.z > maxZ) maxZ = p.z;
      }
      const cx = (minX + maxX) / 2;
      const cz = (minZ + maxZ) / 2;
      const span = Math.max(120, Math.hypot(maxX - minX, maxZ - minZ));
      api.flyTo([cx - span * 0.45, span * 0.72 + 55, cz + span * 0.72], [cx, 4, cz]);
    }
    api.requestRender();
  }, [activeRoute]);

  useEffect(() => {
    apiRef.current?.routeRenderer.updateProgress(routeProgress);
    apiRef.current?.setAnimFlag();
  }, [isRoutePlaying, routeProgress]);

  // Handle exports (GLB / GeoJSON / JSON)
  useEffect(() => {
    if (!exportSignal) return;
    if (exportSignal.type === 'glb') {
      apiRef.current?.exportGLB();
    } else if (exportSignal.type === 'geojson') {
      const geo = buildCampusGeoJSON();
      downloadBlob(
        new Blob([JSON.stringify(geo, null, 2)], { type: 'application/geo+json' }),
        'IITH_Campus360.geojson'
      );
    } else {
      const payload = {
        assets: CAMPUS_ASSETS,
        buildings: CAMPUS_BUILDINGS,
        locations: CAMPUS_LOCATIONS,
        walkGraph: CAMPUS_WALK_GRAPH,
      };
      downloadBlob(
        new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
        'IITH_Campus360_Database.json'
      );
    }
  }, [exportSignal]);

  const selectBuilding = useCampusStore((s) => s.selectBuilding);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Isolated WebGL canvas container */}
      <div ref={mountRef} className="w-full h-full" />

      {/* 3D-to-2D Projected Semantic Labels (Zero canvas pixels, crisp DOM typography) */}
      {showLabels && !webglLost && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
          {labels.map((lbl) => (
            <button
              key={lbl.id}
              type="button"
              onClick={() => selectBuilding(lbl.id, true)}
              style={{
                transform: `translate(-50%, -100%) translate3d(${lbl.x}px, ${lbl.y}px, 0)`,
              }}
              className={`pointer-events-auto absolute top-0 left-0 whitespace-nowrap text-[11px] font-medium tracking-wide transition-colors px-2 py-0.5 rounded border ${
                lbl.isSelected
                  ? 'bg-[#f59e0b] text-[#0f1419] border-[#fbbf24] font-semibold shadow-sm'
                  : lbl.isHovered
                  ? 'bg-[#0f172a] text-[#f8fafc] border-[#38bdf8]'
                  : 'bg-[#0f172a]/82 text-[#f1f5f9] border-white/15 hover:bg-[#1e293b]'
              }`}
            >
              {lbl.text}
            </button>
          ))}
        </div>
      )}

      {/* WebGL Context Loss Safety Fallback */}
      {webglLost && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#0f1419] text-[#f1f5f9] p-6 text-center">
          <div className="max-w-md space-y-3">
            <h2 className="text-xl font-semibold">3D Viewport Suspended</h2>
            <p className="text-sm text-slate-300">
              WebGL rendering context was interrupted. Attempting automatic recovery for the IIT Hyderabad Campus360 scene.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
