import * as THREE from 'three';
import { seededRand } from './geometryUtils';

export interface Sector02MaterialSet {
  gmpWhitePlaster: THREE.MeshStandardMaterial;
  gmpRedLouver: THREE.MeshStandardMaterial;
  gmpRedAccent: THREE.MeshStandardMaterial;
  gmpCorridorSlab: THREE.MeshStandardMaterial;
  oldConcrete: THREE.MeshStandardMaterial;
  oldSlabEdge: THREE.MeshStandardMaterial;
  oldRecess: THREE.MeshStandardMaterial;
  oldGirlsPlaster: THREE.MeshStandardMaterial;
  oldGirlsTrim: THREE.MeshStandardMaterial;
  kapilaCompound: THREE.MeshStandardMaterial;
  pendingBlockout: THREE.MeshStandardMaterial;
  pendingWire: THREE.LineBasicMaterial;
  messWall: THREE.MeshStandardMaterial;
  messRoofMetal: THREE.MeshStandardMaterial;
  messClerestory: THREE.MeshStandardMaterial;
  hcuFacade: THREE.MeshStandardMaterial;
  hcuCanopy: THREE.MeshStandardMaterial;
  kioskBody: THREE.MeshStandardMaterial;
  kioskAccentRed: THREE.MeshStandardMaterial;
  kioskAccentAmber: THREE.MeshStandardMaterial;
  glassWindow: THREE.MeshStandardMaterial;
  glassBalcony: THREE.MeshStandardMaterial;
  windowInteriorGlow: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  roofMembrane: THREE.MeshStandardMaterial;
  solarPanel: THREE.MeshStandardMaterial;
  groundDeccan: THREE.MeshStandardMaterial;
  lawn: THREE.MeshStandardMaterial;
  courtyardStone: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  roadStripe: THREE.MeshStandardMaterial;
  footpath: THREE.MeshStandardMaterial;
  bridgeDeck: THREE.MeshStandardMaterial;
  curb: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  foliageA: THREE.MeshStandardMaterial;
  foliageB: THREE.MeshStandardMaterial;
  foliageC: THREE.MeshStandardMaterial;
  lampPole: THREE.MeshStandardMaterial;
  lampBulb: THREE.MeshStandardMaterial;
  woodBench: THREE.MeshStandardMaterial;
  shelterRoof: THREE.MeshStandardMaterial;
  poiClinic: THREE.MeshStandardMaterial;
  poiFood: THREE.MeshStandardMaterial;
  poiShop: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function makeCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  colorSpace: THREE.ColorSpace = THREE.SRGBColorSpace,
  repeat = 1
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function stdMat(
  name: string,
  params: THREE.MeshStandardMaterialParameters,
  map?: THREE.CanvasTexture | null
): THREE.MeshStandardMaterial {
  const matParams: THREE.MeshStandardMaterialParameters = { ...params };
  if (map) matParams.map = map;
  const mat = new THREE.MeshStandardMaterial(matParams);
  mat.name = name;
  return mat;
}

export function createSector02Materials(): Sector02MaterialSet {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = (t: THREE.CanvasTexture | null) => {
    if (t) textures.push(t);
    return t;
  };
  const track = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const whitePlasterMap = trackTex(
    makeCanvasTexture(512, (ctx, s) => {
      const rand = seededRand(201);
      ctx.fillStyle = '#ece9e2';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 4800; i++) {
        const a = rand() * 0.055;
        ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(120,115,105,${a})`;
        ctx.fillRect(rand() * s, rand() * s, 3, 3);
      }
      ctx.strokeStyle = 'rgba(130,124,116,0.12)';
      ctx.lineWidth = 2;
      for (let y = 0; y < s; y += 64) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(s, y);
        ctx.stroke();
      }
    })
  );

  const redPrecastMap = trackTex(
    makeCanvasTexture(256, (ctx, s) => {
      const rand = seededRand(202);
      ctx.fillStyle = '#9e4736';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2400; i++) {
        const a = rand() * 0.14;
        ctx.fillStyle = rand() > 0.45 ? `rgba(195,95,72,${a})` : `rgba(88,32,22,${a})`;
        ctx.fillRect(rand() * s, rand() * s, 2 + rand() * 2, 2 + rand() * 2);
      }
    })
  );

  const oldConcMap = trackTex(
    makeCanvasTexture(512, (ctx, s) => {
      const rand = seededRand(203);
      ctx.fillStyle = '#cbc6bc';
      ctx.fillRect(0, 0, s, s);
      for (let r = 0; r < 8; r++) {
        const shade = Math.floor((rand() - 0.5) * 16);
        ctx.fillStyle = `rgb(${203 + shade},${198 + shade},${188 + shade})`;
        ctx.fillRect(0, r * (s / 8), s, s / 8 - 1);
        ctx.fillStyle = 'rgba(92,88,80,0.25)';
        ctx.fillRect(0, r * (s / 8), s, 2);
      }
      for (let i = 0; i < 3600; i++) {
        const a = rand() * 0.08;
        ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(72,68,62,${a})`;
        ctx.fillRect(rand() * s, rand() * s, 2, 2);
      }
    })
  );

  const deccanMap = trackTex(
    makeCanvasTexture(
      512,
      (ctx, s) => {
        const rand = seededRand(204);
        ctx.fillStyle = '#979176';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 8000; i++) {
          const pick = rand();
          ctx.fillStyle =
            pick < 0.35
              ? 'rgba(130,118,86,0.26)'
              : pick < 0.7
              ? 'rgba(104,118,82,0.22)'
              : 'rgba(168,142,108,0.18)';
          ctx.fillRect(rand() * s, rand() * s, 4 + rand() * 6, 4 + rand() * 6);
        }
      },
      THREE.SRGBColorSpace,
      18
    )
  );

  const lawnMap = trackTex(
    makeCanvasTexture(
      256,
      (ctx, s) => {
        const rand = seededRand(205);
        ctx.fillStyle = '#5a7a42';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 4000; i++) {
          ctx.fillStyle = rand() > 0.5 ? 'rgba(112,148,74,0.28)' : 'rgba(62,88,42,0.26)';
          ctx.fillRect(rand() * s, rand() * s, 3, 5);
        }
      },
      THREE.SRGBColorSpace,
      4
    )
  );

  const asphaltMap = trackTex(
    makeCanvasTexture(
      256,
      (ctx, s) => {
        const rand = seededRand(206);
        ctx.fillStyle = '#3b3f45';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 5000; i++) {
          const a = rand() * 0.12;
          ctx.fillStyle = rand() > 0.5 ? `rgba(180,185,190,${a})` : `rgba(22,24,28,${a})`;
          ctx.fillRect(rand() * s, rand() * s, 2, 2);
        }
      },
      THREE.SRGBColorSpace,
      4
    )
  );

  const paverMap = trackTex(
    makeCanvasTexture(
      256,
      (ctx, s) => {
        const rand = seededRand(207);
        ctx.fillStyle = '#b9b1a3';
        ctx.fillRect(0, 0, s, s);
        const step = 32;
        ctx.strokeStyle = 'rgba(88,82,74,0.32)';
        ctx.lineWidth = 2;
        for (let y = 0; y < s; y += step) {
          const off = (y / step) % 2 === 0 ? 0 : step / 2;
          for (let x = -step; x < s + step; x += step) {
            const shade = Math.floor((rand() - 0.5) * 14);
            ctx.fillStyle = `rgb(${185 + shade},${177 + shade},${163 + shade})`;
            ctx.fillRect(x + off + 1, y + 1, step - 2, step - 2);
            ctx.strokeRect(x + off, y, step, step);
          }
        }
      },
      THREE.SRGBColorSpace,
      2
    )
  );

  const roofMap = trackTex(
    makeCanvasTexture(256, (ctx, s) => {
      const rand = seededRand(208);
      ctx.fillStyle = '#8b8882';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 3500; i++) {
        const a = rand() * 0.14;
        ctx.fillStyle = rand() > 0.5 ? `rgba(215,210,200,${a})` : `rgba(60,58,54,${a})`;
        ctx.fillRect(rand() * s, rand() * s, 2, 2);
      }
    })
  );

  const pendingWire = track(
    new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 })
  );
  pendingWire.name = 'Outline_Pending_Wire';

  return {
    gmpWhitePlaster: track(stdMat('Concrete_White_GMP', { color: 0xf0ede6, roughness: 0.78, metalness: 0.02 }, whitePlasterMap)),
    gmpRedLouver: track(stdMat('Precast_Louver_Red_GMP', { color: 0xa44937, roughness: 0.68, metalness: 0.04 }, redPrecastMap)),
    gmpRedAccent: track(stdMat('Precast_Accent_Red_GMP', { color: 0x8b3c2c, roughness: 0.72, metalness: 0.03 }, redPrecastMap)),
    gmpCorridorSlab: track(stdMat('Concrete_Corridor_Slab', { color: 0xd9d3c8, roughness: 0.82, metalness: 0.02 })),
    oldConcrete: track(stdMat('Concrete_Fair_Faced_Old', { color: 0xcbc6bc, roughness: 0.86, metalness: 0.02 }, oldConcMap)),
    oldSlabEdge: track(stdMat('Concrete_Slab_Edge_Old', { color: 0xb1aba0, roughness: 0.84, metalness: 0.03 })),
    oldRecess: track(stdMat('Shadow_Recess_Core', { color: 0x5c5851, roughness: 0.9, metalness: 0.05 })),
    oldGirlsPlaster: track(stdMat('Plaster_Warm_Girls', { color: 0xe3dcd0, roughness: 0.8, metalness: 0.02 }, whitePlasterMap)),
    oldGirlsTrim: track(stdMat('Concrete_Trim_Girls', { color: 0xb8afa1, roughness: 0.82, metalness: 0.03 })),
    kapilaCompound: track(stdMat('Concrete_Compound_Kapila', { color: 0xc8c3b8, roughness: 0.86, metalness: 0.02 }, oldConcMap)),
    pendingBlockout: track(stdMat('Blockout_Pending_Verification', { color: 0x9aa6b4, roughness: 0.75, metalness: 0.05, transparent: true, opacity: 0.62 })),
    pendingWire,
    messWall: track(stdMat('Dining_Wall_Concrete', { color: 0xddd6c9, roughness: 0.78, metalness: 0.03 }, oldConcMap)),
    messRoofMetal: track(stdMat('Roof_Metal_Standing_Seam', { color: 0x5f6873, roughness: 0.45, metalness: 0.55 })),
    messClerestory: track(stdMat('Glass_Clerestory_Daylight', { color: 0x8bb6d4, roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.78 })),
    hcuFacade: track(stdMat('Facade_HCU_Pavilion', { color: 0xe6e1d7, roughness: 0.74, metalness: 0.03 })),
    hcuCanopy: track(stdMat('Metal_Canopy_HCU', { color: 0x3b4858, roughness: 0.48, metalness: 0.45 })),
    kioskBody: track(stdMat('Kiosk_Body_Plaster', { color: 0xe7e2d8, roughness: 0.72, metalness: 0.06 })),
    kioskAccentRed: track(stdMat('Accent_Cafe_Red', { color: 0xb93b32, roughness: 0.5, metalness: 0.12 })),
    kioskAccentAmber: track(stdMat('Accent_Signage_Amber', { color: 0xd98a2b, roughness: 0.52, metalness: 0.12 })),
    glassWindow: track(stdMat('Glass_Tinted_Window', { color: 0x334b60, roughness: 0.12, metalness: 0.72 })),
    glassBalcony: track(stdMat('Glass_Balcony_Rail', { color: 0x8ab4c9, roughness: 0.14, metalness: 0.35, transparent: true, opacity: 0.52 })),
    windowInteriorGlow: track(stdMat('Glass_Interior_Emissive', { color: 0x3f566b, emissive: 0xffc67d, emissiveIntensity: 0.0, roughness: 0.18, metalness: 0.45 })),
    darkMetal: track(stdMat('Metal_Dark_Anodized', { color: 0x2c323a, roughness: 0.42, metalness: 0.75 })),
    brushedSteel: track(stdMat('Metal_Brushed_Steel', { color: 0xadb5bd, roughness: 0.34, metalness: 0.8 })),
    roofMembrane: track(stdMat('Roof_Gravel_Membrane', { color: 0x908c84, roughness: 0.92, metalness: 0.02 }, roofMap)),
    solarPanel: track(stdMat('Solar_Hot_Water_Panel', { color: 0x1d2e47, roughness: 0.22, metalness: 0.65 })),
    groundDeccan: track(stdMat('Ground_Deccan_Terrain', { color: 0xaba38a, roughness: 0.96, metalness: 0.0 }, deccanMap)),
    lawn: track(stdMat('Grass_Courtyard_Lawn', { color: 0x678a4c, roughness: 0.94, metalness: 0.0 }, lawnMap)),
    courtyardStone: track(stdMat('Pavement_Courtyard_Stone', { color: 0xc2bab0, roughness: 0.88, metalness: 0.02 }, paverMap)),
    asphalt: track(stdMat('Road_Asphalt', { color: 0x454a52, roughness: 0.92, metalness: 0.02 }, asphaltMap)),
    roadStripe: track(stdMat('Road_Marking_Stripe', { color: 0xe7e2d4, roughness: 0.75, metalness: 0.0 })),
    footpath: track(stdMat('Pavement_Footpath', { color: 0xc5bdb0, roughness: 0.86, metalness: 0.02 }, paverMap)),
    bridgeDeck: track(stdMat('Bridge_Concrete_Deck', { color: 0x9e9a92, roughness: 0.82, metalness: 0.08 })),
    curb: track(stdMat('Road_Curb_Concrete', { color: 0xa49e93, roughness: 0.88, metalness: 0.02 })),
    trunk: track(stdMat('Tree_Bark_Trunk', { color: 0x5c4738, roughness: 0.95, metalness: 0.0 })),
    foliageA: track(stdMat('Tree_Foliage_A', { color: 0x4f7539, roughness: 0.88, metalness: 0.0 })),
    foliageB: track(stdMat('Tree_Foliage_B', { color: 0x628a45, roughness: 0.88, metalness: 0.0 })),
    foliageC: track(stdMat('Tree_Foliage_C', { color: 0x768f48, roughness: 0.88, metalness: 0.0 })),
    lampPole: track(stdMat('Lamp_Pole_Metal', { color: 0x363d46, roughness: 0.45, metalness: 0.72 })),
    lampBulb: track(stdMat('Lamp_Bulb_Emissive', { color: 0xfff0cc, emissive: 0xffd27d, emissiveIntensity: 0.15, roughness: 0.25 })),
    woodBench: track(stdMat('Wood_Bench_Slats', { color: 0x8b623f, roughness: 0.82, metalness: 0.04 })),
    shelterRoof: track(stdMat('Bus_Shelter_Roof_Metal', { color: 0x405162, roughness: 0.4, metalness: 0.52 })),
    poiClinic: track(stdMat('POI_Beacon_Clinic', { color: 0x2f855a, roughness: 0.45, metalness: 0.15 })),
    poiFood: track(stdMat('POI_Beacon_Food', { color: 0xd97706, roughness: 0.45, metalness: 0.15 })),
    poiShop: track(stdMat('POI_Beacon_Shop', { color: 0x3b82f6, roughness: 0.45, metalness: 0.15 })),
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
