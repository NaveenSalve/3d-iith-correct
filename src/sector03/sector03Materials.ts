import * as THREE from 'three';

function makeCanvasTexture(
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(ctx, width, height);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function stdMat(
  name: string,
  params: THREE.MeshStandardMaterialParameters & { map?: THREE.Texture | null }
): THREE.MeshStandardMaterial {
  const clean: THREE.MeshStandardMaterialParameters = { ...params };
  if (clean.map == null) {
    delete clean.map;
  }
  const m = new THREE.MeshStandardMaterial(clean);
  m.name = name;
  return m;
}

export function createSector03Materials() {
  const concreteTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#d8d3c9';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        ctx.strokeStyle = 'rgba(110,104,96,0.22)';
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      for (let x = 0; x < w; x += 64) {
        ctx.strokeStyle = 'rgba(110,104,96,0.18)';
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
        ctx.stroke();
      }
      for (let i = 0; i < 650; i++) {
        ctx.fillStyle = i % 2 === 0 ? 'rgba(90,85,78,0.08)' : 'rgba(255,252,245,0.1)';
        ctx.fillRect((i * 53) % w, (i * 97) % h, 2, 2);
      }
    },
    3,
    2
  );

  const turfTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#4e7c44';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#55864a' : '#48743f';
        ctx.fillRect(i * (w / 8), 0, w / 8, h);
      }
      for (let i = 0; i < 900; i++) {
        ctx.fillStyle = i % 3 === 0 ? 'rgba(38,65,30,0.15)' : 'rgba(120,165,90,0.12)';
        ctx.fillRect((i * 37) % w, (i * 83) % h, 2, 4);
      }
    },
    6,
    4
  );

  const asphaltTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#363b42';
      ctx.fillRect(0, 0, w, h);
      for (let i = 0; i < 1400; i++) {
        const v = 42 + ((i * 29) % 34);
        ctx.fillStyle = `rgba(${v},${v + 2},${v + 5},0.35)`;
        ctx.fillRect((i * 47) % w, (i * 71) % h, 2, 2);
      }
    },
    8,
    2
  );

  const terracottaTex = makeCanvasTexture(
    256,
    256,
    (ctx, w, h) => {
      ctx.fillStyle = '#b44f38';
      ctx.fillRect(0, 0, w, h);
      for (let y = 0; y < h; y += 32) {
        ctx.strokeStyle = 'rgba(255,255,255,0.65)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
    },
    4,
    2
  );

  const mats = {
    groundBase: stdMat('Terrain_Deccan_Plateau', { color: 0xb7ab93, roughness: 0.96, metalness: 0.0 }),
    snccConcrete: stdMat('Concrete_FoldedPlate_SNCC', { color: 0xdcd7cd, map: concreteTex, roughness: 0.84, metalness: 0.04 }),
    snccRoofFold: stdMat('Concrete_Roof_JorBangla_SNCC', { color: 0xe6e1d7, map: concreteTex, roughness: 0.78, metalness: 0.05 }),
    snccRoofShadow: stdMat('Concrete_Roof_Shadow_SNCC', { color: 0x9fa3a8, roughness: 0.82, metalness: 0.08 }),
    snccTerracotta: stdMat('Accent_Terracotta_SNCC', { color: 0x9e533e, roughness: 0.82, metalness: 0.02 }),
    snccTimber: stdMat('Timber_Louvers_SNCC', { color: 0x8b623f, roughness: 0.72, metalness: 0.04 }),
    snccGlass: stdMat('Glazing_CurtainWall_SNCC', { color: 0x6c94b0, roughness: 0.14, metalness: 0.45, transparent: true, opacity: 0.78 }),
    darkSteel: stdMat('Steel_Structural_Dark', { color: 0x2f363f, roughness: 0.36, metalness: 0.84 }),
    brushedSteel: stdMat('Steel_Brushed_Canopy', { color: 0xb4bec9, roughness: 0.28, metalness: 0.86 }),
    poolWater: stdMat('Water_SwimmingPool_SNCC', { color: 0x2299c8, roughness: 0.1, metalness: 0.15, transparent: true, opacity: 0.86 }),
    poolTile: stdMat('Tile_Pool_Basin', { color: 0x9bd7ea, roughness: 0.32, metalness: 0.05 }),
    poolDeck: stdMat('Paving_Pool_Deck', { color: 0xcfc7b8, roughness: 0.88, metalness: 0.0 }),
    oatConcrete: stdMat('Concrete_Amphitheatre_OAT', { color: 0xcbc2b3, roughness: 0.9, metalness: 0.02 }),
    oatStage: stdMat('Stone_Stage_OAT', { color: 0x7a7166, roughness: 0.85, metalness: 0.04 }),
    trackSynthetic: stdMat('Track_Synthetic_400m', { color: 0xb84c35, map: terracottaTex, roughness: 0.86, metalness: 0.0 }),
    turfNatural: stdMat('Turf_Sports_Natural', { color: 0x4f7f43, map: turfTex, roughness: 0.93, metalness: 0.0 }),
    turfHockey: stdMat('Turf_Hockey_Synthetic', { color: 0x246b78, roughness: 0.8, metalness: 0.0 }),
    cricketPitch: stdMat('Clay_Cricket_Pitch', { color: 0xcab48c, roughness: 0.94, metalness: 0.0 }),
    courtBlue: stdMat('Court_Acrylic_Blue', { color: 0x2f5f8a, roughness: 0.72, metalness: 0.02 }),
    courtGreen: stdMat('Court_Acrylic_Green', { color: 0x3b7a57, roughness: 0.74, metalness: 0.02 }),
    courtClay: stdMat('Court_Acrylic_Terracotta', { color: 0xb05a3c, roughness: 0.78, metalness: 0.02 }),
    courtLine: stdMat('Paint_Line_White', { color: 0xf4f4f0, roughness: 0.65, metalness: 0.0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    trpConcrete: stdMat('Concrete_Exposed_TRP', { color: 0xcfd1d3, map: concreteTex, roughness: 0.8, metalness: 0.05 }),
    trpAccent: stdMat('Cladding_Graphite_TRP', { color: 0x3b444f, roughness: 0.48, metalness: 0.35 }),
    trpGlass: stdMat('Glazing_Facade_TRP', { color: 0x4f7c9e, roughness: 0.12, metalness: 0.55, transparent: true, opacity: 0.82 }),
    trpCanopy: stdMat('Tensile_Canopy_TRP', { color: 0xf0ede6, roughness: 0.68, metalness: 0.05, side: THREE.DoubleSide }),
    tihanBody: stdMat('Panel_Industrial_TiHAN', { color: 0xd4d9df, roughness: 0.62, metalness: 0.25 }),
    tihanRoof: stdMat('Metal_Roof_Hangar_TiHAN', { color: 0x4d5866, roughness: 0.38, metalness: 0.68 }),
    tihanCyan: stdMat('Accent_Tech_Cyan_TiHAN', { color: 0x0e8da8, roughness: 0.35, metalness: 0.3 }),
    tihanTrack: stdMat('Asphalt_ProvingTrack_TiHAN', { color: 0x2f343a, map: asphaltTex, roughness: 0.86, metalness: 0.04 }),
    tihanPad: stdMat('Concrete_Vertiport_TiHAN', { color: 0x878d94, roughness: 0.85, metalness: 0.02 }),
    tihanHazard: stdMat('Paint_Hazard_Amber_TiHAN', { color: 0xe6a119, roughness: 0.55, metalness: 0.05, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
    roadAsphalt: stdMat('Road_Asphalt_Public', { color: 0x3c4148, map: asphaltTex, roughness: 0.9, metalness: 0.02 }),
    pathPaver: stdMat('Path_Pedestrian_Paver', { color: 0xc2b9a9, roughness: 0.89, metalness: 0.0 }),
    plazaStone: stdMat('Plaza_Granite_Light', { color: 0xd0c9bc, roughness: 0.84, metalness: 0.02 }),
    fenceMesh: stdMat('Fence_Steel_Perimeter', { color: 0x5c6670, roughness: 0.52, metalness: 0.72, transparent: true, opacity: 0.42, side: THREE.DoubleSide }),
    treeTrunk: stdMat('Bark_Neem_Deccan', { color: 0x5c4738, roughness: 0.94, metalness: 0.0 }),
    treeCanopy: stdMat('Foliage_Campus_Canopy', { color: 0x4c743c, roughness: 0.88, metalness: 0.0 }),
    benchWood: stdMat('Wood_Bench_Outdoor', { color: 0x8c5e35, roughness: 0.76, metalness: 0.02 }),
    lampGlow: stdMat('Emissive_Streetlamp', { color: 0xfff0c8, emissive: 0xffd27a, emissiveIntensity: 0.85, roughness: 0.2, metalness: 0.1 }),
    signalRed: stdMat('Signal_Red_TiHAN', { color: 0xe53935, emissive: 0xb71c1c, emissiveIntensity: 0.65, roughness: 0.25 }),
    signalGreen: stdMat('Signal_Green_TiHAN', { color: 0x43a047, emissive: 0x1b5e20, emissiveIntensity: 0.55, roughness: 0.25 }),
    contextShell: stdMat('Context_ReadOnly_OtherSector', { color: 0x9aa3ad, roughness: 0.9, metalness: 0.02, transparent: true, opacity: 0.42 }),
  };

  return mats;
}

export type Sector03Materials = ReturnType<typeof createSector03Materials>;
