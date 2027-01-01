import * as THREE from 'three';

export interface Sector01MaterialSet {
  concreteLight: THREE.MeshStandardMaterial;
  concreteWhite: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  dryStone: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  darkMetal: THREE.MeshStandardMaterial;
  brushedSteel: THREE.MeshStandardMaterial;
  glassCurtain: THREE.MeshStandardMaterial;
  glassSkylight: THREE.MeshStandardMaterial;
  glassInteriorGlow: THREE.MeshStandardMaterial;
  windowNeutral: THREE.MeshStandardMaterial;
  plazaGranite: THREE.MeshStandardMaterial;
  waterReflect: THREE.MeshStandardMaterial;
  woodDeck: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  footpath: THREE.MeshStandardMaterial;
  curb: THREE.MeshStandardMaterial;
  groundDeccan: THREE.MeshStandardMaterial;
  lawn: THREE.MeshStandardMaterial;
  contextGhost: THREE.MeshStandardMaterial;
  blockoutNeutral: THREE.MeshStandardMaterial;
  trunk: THREE.MeshStandardMaterial;
  foliageA: THREE.MeshStandardMaterial;
  foliageB: THREE.MeshStandardMaterial;
  graniteRock: THREE.MeshStandardMaterial;
  lampPole: THREE.MeshStandardMaterial;
  lampBulb: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvasTexture(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, size: number) => void,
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

export function createSector01Materials(): Sector01MaterialSet {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = (t: THREE.CanvasTexture | null) => {
    if (t) textures.push(t);
    return t ?? undefined;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Fair-faced board-formed architectural concrete (Admin / DoD)
  const concMap = trackTex(
    makeCanvasTexture(512, (ctx, s) => {
      const rand = seededRand(101);
      ctx.fillStyle = '#d9d3c9';
      ctx.fillRect(0, 0, s, s);
      // Subtle board courses
      const rows = 8;
      const rh = s / rows;
      for (let r = 0; r < rows; r++) {
        const shade = Math.floor((rand() - 0.5) * 14);
        ctx.fillStyle = `rgb(${217 + shade},${211 + shade},${201 + shade})`;
        ctx.fillRect(0, r * rh, s, rh - 1);
        ctx.fillStyle = 'rgba(95,88,78,0.22)';
        ctx.fillRect(0, r * rh, s, 2);
      }
      // Fine aggregate speckle
      for (let i = 0; i < 4000; i++) {
        const a = rand() * 0.08;
        ctx.fillStyle = rand() > 0.5 ? `rgba(255,255,255,${a})` : `rgba(80,75,68,${a})`;
        ctx.fillRect(rand() * s, rand() * s, 2, 2);
      }
      // Formwork tie-rod dots
      ctx.fillStyle = 'rgba(72,66,58,0.38)';
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          ctx.beginPath();
          ctx.arc((c + 0.5) * (s / 4), (r + 0.5) * (s / 4), 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    })
  );

  const concBump = trackTex(
    makeCanvasTexture(
      256,
      (ctx, s) => {
        const rand = seededRand(102);
        ctx.fillStyle = '#808080';
        ctx.fillRect(0, 0, s, s);
        for (let r = 0; r < 8; r++) {
          ctx.fillStyle = '#606060';
          ctx.fillRect(0, r * (s / 8), s, 2);
        }
        for (let i = 0; i < 2000; i++) {
          const v = 112 + Math.floor(rand() * 32);
          ctx.fillStyle = `rgb(${v},${v},${v})`;
          ctx.fillRect(rand() * s, rand() * s, 2, 2);
        }
      },
      THREE.NoColorSpace
    )
  );

  // Deccan dry-stone ashlar cladding (KRC lower podium up to 11 m)
  const stoneMap = trackTex(
    makeCanvasTexture(512, (ctx, s) => {
      const rand = seededRand(204);
      ctx.fillStyle = '#5f564c';
      ctx.fillRect(0, 0, s, s);
      const courses = 10;
      const ch = s / courses;
      for (let r = 0; r < courses; r++) {
        let x = r % 2 === 0 ? 0 : -24;
        while (x < s) {
          const w = 52 + rand() * 58;
          const base = 136 + Math.floor((rand() - 0.5) * 42);
          const warm = Math.floor((rand() - 0.35) * 16);
          ctx.fillStyle = `rgb(${base + warm},${base - 6},${base - 18})`;
          ctx.fillRect(x + 2, r * ch + 2, w - 4, ch - 4);
          // Subtle inner stone bevel highlight
          ctx.fillStyle = 'rgba(255,248,236,0.12)';
          ctx.fillRect(x + 2, r * ch + 2, w - 4, 3);
          ctx.fillStyle = 'rgba(30,26,22,0.16)';
          ctx.fillRect(x + 2, r * ch + ch - 5, w - 4, 3);
          x += w;
        }
      }
      for (let i = 0; i < 3200; i++) {
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,250,240,0.06)' : 'rgba(25,20,16,0.08)';
        ctx.fillRect(rand() * s, rand() * s, 2, 2);
      }
    })
  );

  const stoneBump = trackTex(
    makeCanvasTexture(
      512,
      (ctx, s) => {
        const rand = seededRand(204);
        ctx.fillStyle = '#282828';
        ctx.fillRect(0, 0, s, s);
        const courses = 10;
        const ch = s / courses;
        for (let r = 0; r < courses; r++) {
          let x = r % 2 === 0 ? 0 : -24;
          while (x < s) {
            const w = 52 + rand() * 58;
            const v = 165 + Math.floor((rand() - 0.5) * 60);
            ctx.fillStyle = `rgb(${v},${v},${v})`;
            ctx.fillRect(x + 3, r * ch + 3, w - 6, ch - 6);
            x += w;
          }
        }
      },
      THREE.NoColorSpace
    )
  );

  // Granite plaza paver grid
  const plazaMap = trackTex(
    makeCanvasTexture(512, (ctx, s) => {
      const rand = seededRand(305);
      ctx.fillStyle = '#b4aea3';
      ctx.fillRect(0, 0, s, s);
      const n = 8;
      const cell = s / n;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const d = Math.floor((rand() - 0.5) * 18);
          ctx.fillStyle = `rgb(${194 + d},${189 + d},${179 + d})`;
          ctx.fillRect(c * cell + 2, r * cell + 2, cell - 4, cell - 4);
        }
      }
    })
  );

  // Reflective curtain-wall texture with crisp dark mullions
  const glassMap = trackTex(
    makeCanvasTexture(512, (ctx, s) => {
      const grad = ctx.createLinearGradient(0, 0, 0, s);
      grad.addColorStop(0, '#5a829c');
      grad.addColorStop(0.5, '#35566d');
      grad.addColorStop(1, '#263c4c');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, s, s);
      // subtle interior horizontal floor band hints
      ctx.fillStyle = 'rgba(220, 200, 168, 0.14)';
      ctx.fillRect(0, s * 0.62, s, s * 0.24);
      ctx.fillRect(0, s * 0.16, s, s * 0.18);
      // Mullions
      ctx.fillStyle = '#1f2830';
      const cols = 4;
      for (let c = 0; c <= cols; c++) {
        ctx.fillRect((c * s) / cols - 3, 0, 6, s);
      }
      ctx.fillRect(0, 0, s, 10);
      ctx.fillRect(0, s * 0.5 - 5, s, 10);
      ctx.fillRect(0, s - 10, s, 10);
    })
  );

  // Asphalt road texture
  const asphaltMap = trackTex(
    makeCanvasTexture(256, (ctx, s) => {
      const rand = seededRand(408);
      ctx.fillStyle = '#383d45';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 4500; i++) {
        const v = 42 + Math.floor(rand() * 34);
        ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
        ctx.fillRect(rand() * s, rand() * s, 2, 2);
      }
    })
  );

  // Footpath paver texture
  const footpathMap = trackTex(
    makeCanvasTexture(256, (ctx, s) => {
      const rand = seededRand(509);
      ctx.fillStyle = '#9c8f80';
      ctx.fillRect(0, 0, s, s);
      const n = 8;
      const cell = s / n;
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const offset = (r % 2) * (cell * 0.5);
          const d = Math.floor((rand() - 0.5) * 18);
          ctx.fillStyle = `rgb(${182 + d},${168 + d},${150 + d})`;
          ctx.fillRect(((c * cell + offset) % s) + 1.5, r * cell + 1.5, cell - 3, cell - 3);
        }
      }
    })
  );

  // Warm dry Deccan ground earth & dry grass
  const groundMap = trackTex(
    makeCanvasTexture(
      512,
      (ctx, s) => {
        const rand = seededRand(611);
        ctx.fillStyle = '#a89b81';
        ctx.fillRect(0, 0, s, s);
        for (let i = 0; i < 6000; i++) {
          const pick = rand();
          ctx.fillStyle =
            pick < 0.4
              ? 'rgba(138, 128, 92, 0.25)'
              : pick < 0.78
              ? 'rgba(176, 160, 128, 0.22)'
              : 'rgba(108, 122, 74, 0.24)';
          ctx.fillRect(rand() * s, rand() * s, 4 + rand() * 8, 4 + rand() * 8);
        }
      },
      THREE.SRGBColorSpace,
      14
    )
  );

  const concreteLight = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'ConcreteLight',
      color: concMap ? 0xffffff : 0xd9d3c9,
      map: concMap,
      bumpMap: concBump,
      bumpScale: 0.04,
      roughness: 0.86,
      metalness: 0.03,
    })
  );

  const concreteWhite = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'ConcreteWhiteCCBA',
      color: 0xf1eee8,
      bumpMap: concBump,
      bumpScale: 0.02,
      roughness: 0.78,
      metalness: 0.02,
    })
  );

  const concreteDark = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'ConcreteDark',
      color: 0x6f6c66,
      roughness: 0.9,
      metalness: 0.04,
    })
  );

  const dryStone = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'DryStoneDeccan',
      color: stoneMap ? 0xffffff : 0x8f8273,
      map: stoneMap,
      bumpMap: stoneBump,
      bumpScale: 0.14,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const terracotta = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'TerracottaFins',
      color: 0xb16244,
      roughness: 0.78,
      metalness: 0.04,
    })
  );

  const darkMetal = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'DarkAnodizedMetal',
      color: 0x262d35,
      roughness: 0.38,
      metalness: 0.72,
    })
  );

  const brushedSteel = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'BrushedSteel',
      color: 0x9aa4ae,
      roughness: 0.32,
      metalness: 0.82,
    })
  );

  const glassCurtain = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'GlassCurtainWall',
      color: glassMap ? 0xeef6fc : 0x3b6078,
      map: glassMap,
      roughness: 0.12,
      metalness: 0.42,
      emissive: new THREE.Color(0xffcc88),
      emissiveIntensity: 0.05,
    })
  );

  const glassSkylight = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'GlassSkylight',
      color: 0x9bc0d6,
      roughness: 0.08,
      metalness: 0.25,
      transparent: true,
      opacity: 0.78,
      emissive: new THREE.Color(0xffd7a3),
      emissiveIntensity: 0.08,
    })
  );

  const glassInteriorGlow = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'GlassInteriorGlow',
      color: 0x3e5e73,
      roughness: 0.16,
      metalness: 0.28,
      emissive: new THREE.Color(0xffb866),
      emissiveIntensity: 0.14,
    })
  );

  const windowNeutral = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'WindowNeutralBlockout',
      color: 0x4f6473,
      roughness: 0.24,
      metalness: 0.32,
      emissive: new THREE.Color(0xffca80),
      emissiveIntensity: 0.04,
    })
  );

  const plazaGranite = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'PlazaGranite',
      color: plazaMap ? 0xffffff : 0xc4beb4,
      map: plazaMap,
      roughness: 0.82,
      metalness: 0.04,
    })
  );

  const waterReflect = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'ReflectingPoolWater',
      color: 0x2c5f72,
      roughness: 0.06,
      metalness: 0.35,
      transparent: true,
      opacity: 0.88,
    })
  );

  const woodDeck = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'TimberDeck',
      color: 0x8d6747,
      roughness: 0.84,
      metalness: 0.02,
    })
  );

  const asphalt = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'RoadAsphalt',
      color: asphaltMap ? 0xffffff : 0x383d45,
      map: asphaltMap,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const footpath = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'FootpathPaver',
      color: footpathMap ? 0xffffff : 0xb5a693,
      map: footpathMap,
      roughness: 0.88,
      metalness: 0.02,
    })
  );

  const curb = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'ConcreteCurb',
      color: 0xbcb7ae,
      roughness: 0.9,
      metalness: 0.02,
    })
  );

  const groundDeccan = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'GroundDeccanEarth',
      color: groundMap ? 0xffffff : 0xa6997f,
      map: groundMap,
      roughness: 0.97,
      metalness: 0,
    })
  );

  const lawn = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'CourtyardLawn',
      color: 0x5c7c48,
      roughness: 0.95,
      metalness: 0,
    })
  );

  const contextGhost = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'ContextBuildingGhost',
      color: 0xc2c6c9,
      roughness: 0.92,
      metalness: 0.02,
      transparent: true,
      opacity: 0.42,
    })
  );

  const blockoutNeutral = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'ResearchBlockoutNeutral',
      color: 0xcdcac4,
      roughness: 0.88,
      metalness: 0.04,
    })
  );

  const trunk = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'TreeTrunk',
      color: 0x5a4635,
      roughness: 0.96,
      metalness: 0,
    })
  );

  const foliageA = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'TreeFoliageA',
      color: 0x456b3a,
      roughness: 0.9,
      metalness: 0,
    })
  );

  const foliageB = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'TreeFoliageB',
      color: 0x5c7e41,
      roughness: 0.9,
      metalness: 0,
    })
  );

  const graniteRock = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'DeccanGraniteBoulder',
      color: 0x7b756d,
      roughness: 0.94,
      metalness: 0.04,
    })
  );

  const lampPole = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'LampPole',
      color: 0x2d333b,
      roughness: 0.45,
      metalness: 0.65,
    })
  );

  const lampBulb = trackMat(
    new THREE.MeshStandardMaterial({
      name: 'LampBulb',
      color: 0xfff0d4,
      emissive: new THREE.Color(0xffc97a),
      emissiveIntensity: 0.25,
      roughness: 0.2,
    })
  );

  return {
    concreteLight,
    concreteWhite,
    concreteDark,
    dryStone,
    terracotta,
    darkMetal,
    brushedSteel,
    glassCurtain,
    glassSkylight,
    glassInteriorGlow,
    windowNeutral,
    plazaGranite,
    waterReflect,
    woodDeck,
    asphalt,
    footpath,
    curb,
    groundDeccan,
    lawn,
    contextGhost,
    blockoutNeutral,
    trunk,
    foliageA,
    foliageB,
    graniteRock,
    lampPole,
    lampBulb,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
