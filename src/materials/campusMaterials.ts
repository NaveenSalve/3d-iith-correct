import * as THREE from 'three';

/**
 * Procedural PBR Material Library for IIT Hyderabad Campus360.
 * Zero external image/network fetches — all textures synthesized on HTML5 Canvas
 * with proper sRGB color space for albedo maps and max anisotropy for crisp grazing angles.
 */

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  maxAnisotropy: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export interface CampusMaterialSet {
  concreteLight: THREE.MeshStandardMaterial;
  concreteExposed: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  dryStone: THREE.MeshStandardMaterial;
  terracotta: THREE.MeshStandardMaterial;
  glassFacade: THREE.MeshPhysicalMaterial;
  glassReflective: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  steelBrushed: THREE.MeshStandardMaterial;
  academicWindowWall: THREE.MeshStandardMaterial;
  hostelFacadeLight: THREE.MeshStandardMaterial;
  hostelFacadeWarm: THREE.MeshStandardMaterial;
  hostelFacadeBlue: THREE.MeshStandardMaterial;
  researchCurtainWall: THREE.MeshStandardMaterial;
  solarPanel: THREE.MeshStandardMaterial;
  terrain: THREE.MeshStandardMaterial;
  grassLawn: THREE.MeshStandardMaterial;
  asphalt: THREE.MeshStandardMaterial;
  paverSpine: THREE.MeshStandardMaterial;
  graniteRock: THREE.MeshStandardMaterial;
  water: THREE.MeshStandardMaterial;
  poolWater: THREE.MeshStandardMaterial;
  cricketTurf: THREE.MeshStandardMaterial;
  footballTurf: THREE.MeshStandardMaterial;
  trackRed: THREE.MeshStandardMaterial;
  courtBlue: THREE.MeshStandardMaterial;
  courtTerracotta: THREE.MeshStandardMaterial;
  underConstruction: THREE.MeshStandardMaterial;
  proposedGhost: THREE.MeshStandardMaterial;
  woodDeck: THREE.MeshStandardMaterial;
  treeTrunk: THREE.MeshStandardMaterial;
  treeFoliage: THREE.MeshStandardMaterial;
  windowGlowMat: THREE.MeshStandardMaterial;
  textures: THREE.Texture[];
  dispose: () => void;
}

export function createCampusMaterials(maxAnisotropy = 4, isSoftwareGl = false): CampusMaterialSet {
  const textures: THREE.Texture[] = [];
  const materials: THREE.Material[] = [];

  const trackTex = (t: THREE.CanvasTexture) => {
    textures.push(t);
    return t;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Fair-faced architectural exposed concrete (Indo-Japanese formwork panels + tie holes)
  const [concC, concCtx] = makeCanvas(512, 512);
  concCtx.fillStyle = '#c8c5bc';
  concCtx.fillRect(0, 0, 512, 512);
  const randConc = seededRand(101);
  for (let i = 0; i < 4000; i++) {
    const v = 185 + Math.floor(randConc() * 28);
    concCtx.fillStyle = `rgba(${v},${v - 2},${v - 6},0.22)`;
    concCtx.fillRect(randConc() * 512, randConc() * 512, 3, 3);
  }
  concCtx.strokeStyle = 'rgba(105,102,95,0.42)';
  concCtx.lineWidth = 2;
  for (let y = 0; y < 512; y += 128) {
    concCtx.beginPath();
    concCtx.moveTo(0, y);
    concCtx.lineTo(512, y);
    concCtx.stroke();
  }
  for (let x = 0; x < 512; x += 128) {
    concCtx.beginPath();
    concCtx.moveTo(x, 0);
    concCtx.lineTo(x, 512);
    concCtx.stroke();
    // Formwork tie holes
    concCtx.fillStyle = 'rgba(72,70,64,0.6)';
    for (let y = 0; y < 512; y += 128) {
      concCtx.beginPath();
      concCtx.arc(x + 20, y + 28, 3, 0, Math.PI * 2);
      concCtx.arc(x + 108, y + 28, 3, 0, Math.PI * 2);
      concCtx.arc(x + 20, y + 100, 3, 0, Math.PI * 2);
      concCtx.arc(x + 108, y + 100, 3, 0, Math.PI * 2);
      concCtx.fill();
    }
  }
  const concreteTex = trackTex(configureTexture(concC, 2, 2, maxAnisotropy, true));

  // 2. Telangana Dry-Stone Cladding (for KRC Library base & amphitheatre)
  const [stoneC, stoneCtx] = makeCanvas(512, 512);
  stoneCtx.fillStyle = '#5e564d';
  stoneCtx.fillRect(0, 0, 512, 512);
  const randStone = seededRand(202);
  const rowHeights = [32, 26, 38, 28, 34, 24, 36, 30, 32, 28, 36, 30, 26, 34, 32, 46];
  let sy = 0;
  for (const rh of rowHeights) {
    let sx = 0;
    while (sx < 512) {
      const sw = 38 + Math.floor(randStone() * 58);
      const tone = 115 + Math.floor(randStone() * 48);
      const warm = Math.floor(randStone() * 14);
      stoneCtx.fillStyle = `rgb(${tone + warm},${tone + Math.floor(warm * 0.45)},${tone - 10})`;
      stoneCtx.fillRect(sx + 2, sy + 2, Math.min(sw, 512 - sx) - 3, rh - 3);
      // subtle top highlight
      stoneCtx.fillStyle = 'rgba(255,248,236,0.12)';
      stoneCtx.fillRect(sx + 2, sy + 2, Math.min(sw, 512 - sx) - 3, 3);
      sx += sw;
    }
    sy += rh;
  }
  const stoneTex = trackTex(configureTexture(stoneC, 2, 1.5, maxAnisotropy, true));

  // 3. Academic facade with ribbon windows, concrete floor bands, mullions
  const [acadC, acadCtx] = makeCanvas(512, 512);
  acadCtx.fillStyle = '#d3cec3';
  acadCtx.fillRect(0, 0, 512, 512);
  const floors = 4;
  const floorH = 512 / floors;
  const randAcad = seededRand(303);
  for (let f = 0; f < floors; f++) {
    const fy = f * floorH;
    // Spandrel concrete band
    acadCtx.fillStyle = '#c8c3b8';
    acadCtx.fillRect(0, fy, 512, floorH * 0.34);
    acadCtx.fillStyle = '#b4afa2';
    acadCtx.fillRect(0, fy + floorH * 0.3, 512, 5);
    // Deep recessed window glazing band
    const winY = fy + floorH * 0.34;
    const winH = floorH * 0.54;
    const winGrad = acadCtx.createLinearGradient(0, winY, 0, winY + winH);
    winGrad.addColorStop(0, '#2a3f4f');
    winGrad.addColorStop(0.55, '#3b586e');
    winGrad.addColorStop(1, '#1d2d3a');
    acadCtx.fillStyle = winGrad;
    acadCtx.fillRect(0, winY, 512, winH);
    // Individual panes & blinds variation
    for (let x = 0; x < 512; x += 64) {
      if (randAcad() > 0.55) {
        acadCtx.fillStyle = 'rgba(220,232,240,0.16)';
        acadCtx.fillRect(x + 4, winY + 2, 56, winH * 0.45);
      }
      // Concrete vertical fin / louver mullion
      acadCtx.fillStyle = '#9c968b';
      acadCtx.fillRect(x, winY - 2, 7, winH + 6);
      acadCtx.fillStyle = '#475569';
      acadCtx.fillRect(x + 34, winY, 2, winH);
    }
    // Bottom sill
    acadCtx.fillStyle = '#a6a095';
    acadCtx.fillRect(0, winY + winH, 512, floorH * 0.12);
  }
  const academicTex = trackTex(configureTexture(acadC, 2, 1, maxAnisotropy, true));

  // 4. Hostel Precast Residential Facade (balcony bands & rooms)
  const makeHostelTex = (baseHex: string, accentHex: string, seed: number) => {
    const [hc, hCtx] = makeCanvas(512, 512);
    hCtx.fillStyle = baseHex;
    hCtx.fillRect(0, 0, 512, 512);
    const rnd = seededRand(seed);
    const rows = 4;
    const rh = 512 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rh;
      // Balcony slab shadow
      hCtx.fillStyle = 'rgba(20,26,32,0.22)';
      hCtx.fillRect(0, y + 8, 512, 14);
      // Window bays
      for (let x = 0; x < 512; x += 64) {
        hCtx.fillStyle = rnd() > 0.4 ? '#2b3e4c' : '#3a5060';
        hCtx.fillRect(x + 10, y + 26, 44, rh * 0.48);
        hCtx.fillStyle = accentHex;
        hCtx.fillRect(x + 6, y + rh * 0.72, 52, 8);
        hCtx.fillStyle = 'rgba(255,255,255,0.12)';
        hCtx.fillRect(x + 12, y + 28, 16, rh * 0.42);
      }
      // Horizontal cornice
      hCtx.fillStyle = 'rgba(255,255,255,0.25)';
      hCtx.fillRect(0, y, 512, 6);
    }
    return trackTex(configureTexture(hc, 2, 1, maxAnisotropy, true));
  };
  const hostelLightTex = makeHostelTex('#d8d4c8', '#b8b1a1', 401);
  const hostelWarmTex = makeHostelTex('#d6cab9', '#a66d4e', 402);
  const hostelBlueTex = makeHostelTex('#cfd4d8', '#687f94', 403);

  // 5. Research Park Curtain Wall Glass
  const [rcC, rcCtx] = makeCanvas(512, 512);
  rcCtx.fillStyle = '#263e52';
  rcCtx.fillRect(0, 0, 512, 512);
  const randRc = seededRand(505);
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const shade = 38 + Math.floor(randRc() * 28);
      rcCtx.fillStyle = `rgb(${shade},${shade + 26},${shade + 48})`;
      rcCtx.fillRect(x + 3, y + 3, 58, 58);
      if (y % 128 === 0) {
        rcCtx.fillStyle = 'rgba(186,214,232,0.18)';
        rcCtx.fillRect(x + 3, y + 3, 58, 22);
      }
    }
    rcCtx.fillStyle = '#73828f';
    rcCtx.fillRect(0, y, 512, 5);
  }
  for (let x = 0; x < 512; x += 64) {
    rcCtx.fillStyle = '#5c6b78';
    rcCtx.fillRect(x, 0, 4, 512);
  }
  const curtainTex = trackTex(configureTexture(rcC, 2, 1, maxAnisotropy, true));

  // 6. Deccan Plateau Terrain (muted Telangana olive grass + ochre soil variation)
  const [terC, terCtx] = makeCanvas(512, 512);
  terCtx.fillStyle = '#6f7c54';
  terCtx.fillRect(0, 0, 512, 512);
  const randTer = seededRand(606);
  for (let i = 0; i < 6500; i++) {
    const px = randTer() * 512;
    const py = randTer() * 512;
    const s = 3 + randTer() * 14;
    const pick = randTer();
    if (pick < 0.45) terCtx.fillStyle = 'rgba(98,114,72,0.22)';
    else if (pick < 0.8) terCtx.fillStyle = 'rgba(130,136,88,0.18)';
    else terCtx.fillStyle = 'rgba(148,128,96,0.16)';
    terCtx.fillRect(px, py, s, s);
  }
  const terrainTex = trackTex(configureTexture(terC, 24, 24, maxAnisotropy, true));

  // 7. Asphalt Road Texture
  const [aspC, aspCtx] = makeCanvas(512, 512);
  aspCtx.fillStyle = '#3d4146';
  aspCtx.fillRect(0, 0, 512, 512);
  const randAsp = seededRand(707);
  for (let i = 0; i < 8000; i++) {
    const v = 52 + Math.floor(randAsp() * 26);
    aspCtx.fillStyle = `rgba(${v},${v + 1},${v + 3},0.35)`;
    aspCtx.fillRect(randAsp() * 512, randAsp() * 512, 2, 2);
  }
  const asphaltTex = trackTex(configureTexture(aspC, 6, 6, maxAnisotropy, true));

  // 8. Paver Pedestrian Spine Texture
  const [pavC, pavCtx] = makeCanvas(256, 256);
  pavCtx.fillStyle = '#b9b2a4';
  pavCtx.fillRect(0, 0, 256, 256);
  const randPav = seededRand(808);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 64) {
      const off = (y / 32) % 2 === 0 ? 0 : 32;
      const v = 165 + Math.floor(randPav() * 26);
      pavCtx.fillStyle = `rgb(${v},${v - 5},${v - 14})`;
      pavCtx.fillRect(((x + off) % 256) + 1, y + 1, 62, 30);
    }
  }
  const paverTex = trackTex(configureTexture(pavC, 4, 24, maxAnisotropy, true));

  // 9. Football Field Turf Texture with crisp painted white markings
  const [fbC, fbCtx] = makeCanvas(512, 340);
  for (let i = 0; i < 12; i++) {
    fbCtx.fillStyle = i % 2 === 0 ? '#4d7c43' : '#56884c';
    fbCtx.fillRect((i * 512) / 12, 0, 512 / 12 + 1, 340);
  }
  fbCtx.strokeStyle = 'rgba(244,246,242,0.88)';
  fbCtx.lineWidth = 4;
  fbCtx.strokeRect(22, 22, 468, 296);
  fbCtx.beginPath();
  fbCtx.moveTo(256, 22);
  fbCtx.lineTo(256, 318);
  fbCtx.stroke();
  fbCtx.beginPath();
  fbCtx.arc(256, 170, 44, 0, Math.PI * 2);
  fbCtx.stroke();
  fbCtx.strokeRect(22, 92, 68, 156);
  fbCtx.strokeRect(422, 92, 68, 156);
  const footballTex = trackTex(configureTexture(fbC, 1, 1, maxAnisotropy, true));
  footballTex.wrapS = THREE.ClampToEdgeWrapping;
  footballTex.wrapT = THREE.ClampToEdgeWrapping;

  // 10. Cricket Ground Texture (radial mowing + pitch strip + 30-yard circle)
  const [crC, crCtx] = makeCanvas(512, 512);
  crCtx.fillStyle = '#4e7d44';
  crCtx.fillRect(0, 0, 512, 512);
  for (let r = 240; r > 20; r -= 28) {
    crCtx.fillStyle = Math.floor(r / 28) % 2 === 0 ? '#55874a' : '#4a7740';
    crCtx.beginPath();
    crCtx.arc(256, 256, r, 0, Math.PI * 2);
    crCtx.fill();
  }
  crCtx.strokeStyle = 'rgba(245,245,240,0.75)';
  crCtx.lineWidth = 3;
  crCtx.setLineDash([8, 8]);
  crCtx.beginPath();
  crCtx.arc(256, 256, 128, 0, Math.PI * 2);
  crCtx.stroke();
  crCtx.setLineDash([]);
  // Central clay cricket pitch
  crCtx.fillStyle = '#cbb289';
  crCtx.fillRect(244, 212, 24, 88);
  crCtx.strokeStyle = '#ffffff';
  crCtx.lineWidth = 2;
  crCtx.beginPath();
  crCtx.moveTo(246, 224);
  crCtx.lineTo(266, 224);
  crCtx.moveTo(246, 288);
  crCtx.lineTo(266, 288);
  crCtx.stroke();
  const cricketTex = trackTex(configureTexture(crC, 1, 1, maxAnisotropy, true));
  cricketTex.wrapS = THREE.ClampToEdgeWrapping;
  cricketTex.wrapT = THREE.ClampToEdgeWrapping;

  return {
    concreteLight: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe2dfd6,
        roughness: 0.78,
        metalness: 0.04,
      })
    ),
    concreteExposed: trackMat(
      new THREE.MeshStandardMaterial({
        map: concreteTex,
        roughness: 0.84,
        metalness: 0.05,
      })
    ),
    concreteDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7b7870,
        roughness: 0.86,
        metalness: 0.06,
      })
    ),
    dryStone: trackMat(
      new THREE.MeshStandardMaterial({
        map: stoneTex,
        roughness: 0.92,
        metalness: 0.03,
      })
    ),
    terracotta: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xa45d3f,
        roughness: 0.76,
        metalness: 0.04,
      })
    ),
    glassFacade: trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x4b748f,
        roughness: 0.14,
        metalness: 0.18,
        clearcoat: 0.9,
        clearcoatRoughness: 0.12,
        transparent: true,
        opacity: isSoftwareGl ? 0.65 : 0.72,
      })
    ),
    glassReflective: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x325268,
        roughness: 0.16,
        metalness: 0.75,
      })
    ),
    steelDark: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2f363d,
        roughness: 0.38,
        metalness: 0.82,
      })
    ),
    steelBrushed: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xa6b0b8,
        roughness: 0.28,
        metalness: 0.86,
      })
    ),
    academicWindowWall: trackMat(
      new THREE.MeshStandardMaterial({
        map: academicTex,
        roughness: 0.62,
        metalness: 0.12,
      })
    ),
    hostelFacadeLight: trackMat(
      new THREE.MeshStandardMaterial({
        map: hostelLightTex,
        roughness: 0.74,
        metalness: 0.06,
      })
    ),
    hostelFacadeWarm: trackMat(
      new THREE.MeshStandardMaterial({
        map: hostelWarmTex,
        roughness: 0.76,
        metalness: 0.05,
      })
    ),
    hostelFacadeBlue: trackMat(
      new THREE.MeshStandardMaterial({
        map: hostelBlueTex,
        roughness: 0.72,
        metalness: 0.08,
      })
    ),
    researchCurtainWall: trackMat(
      new THREE.MeshStandardMaterial({
        map: curtainTex,
        roughness: 0.25,
        metalness: 0.58,
      })
    ),
    solarPanel: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x1b2b42,
        roughness: 0.22,
        metalness: 0.72,
      })
    ),
    terrain: trackMat(
      new THREE.MeshStandardMaterial({
        map: terrainTex,
        roughness: 0.96,
        metalness: 0.0,
      })
    ),
    grassLawn: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c7d48,
        roughness: 0.94,
        metalness: 0.0,
      })
    ),
    asphalt: trackMat(
      new THREE.MeshStandardMaterial({
        map: asphaltTex,
        roughness: 0.9,
        metalness: 0.02,
      })
    ),
    paverSpine: trackMat(
      new THREE.MeshStandardMaterial({
        map: paverTex,
        roughness: 0.85,
        metalness: 0.02,
      })
    ),
    graniteRock: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7b746a,
        roughness: 0.95,
        metalness: 0.02,
        flatShading: true,
      })
    ),
    water: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2b5d70,
        roughness: 0.14,
        metalness: 0.35,
        transparent: true,
        opacity: 0.88,
      })
    ),
    poolWater: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2d94ad,
        roughness: 0.1,
        metalness: 0.25,
        transparent: true,
        opacity: 0.86,
      })
    ),
    cricketTurf: trackMat(
      new THREE.MeshStandardMaterial({
        map: cricketTex,
        roughness: 0.92,
        metalness: 0.0,
      })
    ),
    footballTurf: trackMat(
      new THREE.MeshStandardMaterial({
        map: footballTex,
        roughness: 0.92,
        metalness: 0.0,
      })
    ),
    trackRed: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9b4d3e,
        roughness: 0.86,
        metalness: 0.0,
      })
    ),
    courtBlue: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b6588,
        roughness: 0.78,
        metalness: 0.02,
      })
    ),
    courtTerracotta: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xa05a40,
        roughness: 0.8,
        metalness: 0.02,
      })
    ),
    underConstruction: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9b9488,
        roughness: 0.92,
        metalness: 0.05,
        transparent: true,
        opacity: 0.88,
      })
    ),
    proposedGhost: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x7aa3b8,
        roughness: 0.5,
        metalness: 0.1,
        transparent: true,
        opacity: 0.34,
        wireframe: false,
      })
    ),
    woodDeck: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x8e6b4a,
        roughness: 0.82,
        metalness: 0.02,
      })
    ),
    treeTrunk: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c4b3b,
        roughness: 0.95,
        metalness: 0.0,
      })
    ),
    treeFoliage: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff, // Tinted per-instance via setColorAt
        roughness: 0.88,
        metalness: 0.0,
      })
    ),
    windowGlowMat: trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffd59e,
        emissive: 0xffb764,
        emissiveIntensity: 0.0,
        roughness: 0.3,
        metalness: 0.1,
      })
    ),
    textures,
    dispose: () => {
      textures.forEach((t) => t.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
