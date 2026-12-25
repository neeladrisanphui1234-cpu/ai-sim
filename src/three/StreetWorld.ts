import * as THREE from 'three';
import { EraEntry } from '../types/episode';
import { AtmosphereDome, createAtmosphereDome } from './atmosphereShader';

const _swColorA = new THREE.Color();
const _swColorB = new THREE.Color();

interface VehicleActor {
  group: THREE.Group;
  laneX: number;
  dir: 1 | -1;
  speed: number;
  z: number;
}

interface PedestrianActor {
  group: THREE.Group;
  sideX: number;
  dir: 1 | -1;
  speed: number;
  z: number;
  phase: number;
}

interface FlareActor {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  phase: number;
}

function createWindowFacadeTexture(
  wallHex: string,
  litHex: string,
  isGlass: boolean,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = wallHex;
  ctx.fillRect(0, 0, 256, 512);

  // Subtle horizontal cornice ledges
  ctx.fillStyle = 'rgba(0, 0, 0, 0.16)';
  for (let y = 0; y < 512; y += 64) {
    ctx.fillRect(0, y, 256, 4);
  }

  // Crisp procedural window grid
  const cols = 4;
  const rows = 8;
  const padX = 18;
  const padY = 14;
  const cellW = (256 - padX * 2) / cols;
  const cellH = (512 - padY * 2) / rows;

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const lit = (r * 7 + c * 13) % 5 !== 0;
      const wx = padX + c * cellW + 6;
      const wy = padY + r * cellH + 8;
      const ww = cellW - 12;
      const wh = cellH - 16;

      if (isGlass) {
        ctx.fillStyle = lit ? litHex : '#0f1e36';
      } else {
        ctx.fillStyle = lit ? litHex : '#1e293b';
      }
      ctx.fillRect(wx, wy, ww, wh);

      // Subtle window mullion
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(wx, wy, ww, wh);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Classic yellow Ambassador-style Indian taxi cab
function buildAmbassadorCab(): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.34, metalness: 0.35 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.4 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.14, metalness: 0.7 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x090d16, roughness: 0.85 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfef08a, emissiveIntensity: 2.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 });

  const lower = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.24, 1.12), bodyMat);
  lower.position.y = 0.2;
  lower.castShadow = true;
  g.add(lower);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.34), bodyMat);
  hood.position.set(0, 0.24, 0.44);
  g.add(hood);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.22, 0.56), glassMat);
  cabin.position.set(0, 0.4, -0.05);
  g.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.52), roofMat);
  roof.position.set(0, 0.52, -0.05);
  g.add(roof);

  // Taxi roof sign
  const sign = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.07, 0.09),
    new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 1.5 }),
  );
  sign.position.set(0, 0.58, 0.04);
  g.add(sign);

  for (const wx of [-0.3, 0.3]) {
    for (const wz of [-0.34, 0.34]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.07, 10), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.1, wz);
      g.add(wheel);
    }
  }

  for (const lx of [-0.2, 0.2]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.03), headMat);
    hl.position.set(lx, 0.22, 0.61);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.05, 0.03), tailMat);
    tl.position.set(lx, 0.22, -0.57);
    g.add(tl);
  }
  return g;
}

function buildCityBus(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42, metalness: 0.22 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.15, metalness: 0.65 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.85 });
  const headMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, emissive: 0xfef08a, emissiveIntensity: 2.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.8 });

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.62, 1.65), bodyMat);
  body.position.y = 0.39;
  body.castShadow = true;
  g.add(body);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.09, 1.66), stripeMat);
  belt.position.y = 0.32;
  g.add(belt);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.22, 1.46), glassMat);
  cabin.position.y = 0.5;
  g.add(cabin);

  for (const wx of [-0.33, 0.33]) {
    for (const wz of [-0.48, 0.48]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.08, 10), wheelMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.12, wz);
      g.add(wheel);
    }
  }

  for (const lx of [-0.22, 0.22]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.04), headMat);
    hl.position.set(lx, 0.24, 0.83);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.04), tailMat);
    tl.position.set(lx, 0.24, -0.83);
    g.add(tl);
  }
  return g;
}

function buildPedestrian(shirtColor: number): THREE.Group {
  const g = new THREE.Group();
  const coatMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.7 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd9a882, roughness: 0.75 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });

  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.18, 0.09), darkMat);
  legs.position.y = 0.09;
  g.add(legs);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.1), coatMat);
  torso.position.y = 0.28;
  torso.castShadow = true;
  g.add(torso);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), skinMat);
  head.position.y = 0.44;
  g.add(head);

  return g;
}

interface MovingTrackActor {
  mesh: THREE.Object3D;
  axis: 'x' | 'z';
  min: number;
  max: number;
  speed: number;
  phase: number;
  dir: 1 | -1;
}

interface RippleActor {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  phase: number;
}

export type GroundSceneKind = 'street' | 'port' | 'factory' | 'delta';

export function computeGroundInfraTier(era: EraEntry | undefined): number {
  const ind = typeof era?.ind === 'number' && Number.isFinite(era.ind) ? era.ind : 35;
  const econ = typeof era?.econ === 'number' && Number.isFinite(era.econ) ? era.econ : 35;
  const score = ind * 0.65 + econ * 0.35;
  return Math.max(1, Math.min(6, Math.ceil(score / 16.7)));
}

const FALLBACK_GROUND_ERA: EraEntry = {
  decision: 'Infrastructure Plan',
  budget: '',
  policy: '',
  crisis: '',
  quote: '',
  map: '',
  econ: 40,
  food: 45,
  ind: 35,
  stab: 50,
  lit: 45,
  status: 'Autonomous',
  wall: false,
};

function staggeredWindow(progress: number, start: number, end: number): number {
  const t = THREE.MathUtils.clamp((progress - start) / Math.max(0.01, end - start), 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function createFactionPalette(modelId: string) {
  if (modelId === 'chatgpt') {
    return {
      wallMat: new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.36, metalness: 0.38 }),
      roofMat: new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.14, metalness: 0.25, clearcoat: 1.0 }),
      trimMat: new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.32, metalness: 0.62 }),
      glowMat: new THREE.MeshStandardMaterial({ color: 0xbae6fd, emissive: 0x38bdf8, emissiveIntensity: 1.6 }),
      accentHex: 0x3b82f6,
    };
  }
  if (modelId === 'claude') {
    return {
      wallMat: new THREE.MeshStandardMaterial({ color: 0x9a3412, roughness: 0.86, metalness: 0.06 }),
      roofMat: new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.78, metalness: 0.1 }),
      trimMat: new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.82, metalness: 0.12 }),
      glowMat: new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xf59e0b, emissiveIntensity: 1.7 }),
      accentHex: 0xf59e0b,
    };
  }
  if (modelId === 'real') {
    return {
      wallMat: new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.84, metalness: 0.12 }),
      roofMat: new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.72, metalness: 0.25 }),
      trimMat: new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.6, metalness: 0.4 }),
      glowMat: new THREE.MeshStandardMaterial({ color: 0xfde68a, emissive: 0xd97706, emissiveIntensity: 1.25 }),
      accentHex: 0xa8a29e,
    };
  }
  // Grok: glass / chrome / crimson steel
  return {
    wallMat: new THREE.MeshStandardMaterial({ color: 0x1e2430, roughness: 0.45, metalness: 0.65 }),
    roofMat: new THREE.MeshPhysicalMaterial({ color: 0x94a3b8, roughness: 0.16, metalness: 0.82, clearcoat: 0.9 }),
    trimMat: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.25, metalness: 0.88 }),
    glowMat: new THREE.MeshStandardMaterial({ color: 0xfca5a5, emissive: 0xef4444, emissiveIntensity: 2.0 }),
    accentHex: 0xef4444,
  };
}

function buildMiniTree(scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06 * scale, 0.09 * scale, 0.65 * scale, 5),
    new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 }),
  );
  trunk.position.y = 0.32 * scale;
  g.add(trunk);
  const crown = new THREE.Mesh(
    new THREE.DodecahedronGeometry(0.42 * scale, 0),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.82, flatShading: true }),
  );
  crown.position.y = 0.82 * scale;
  crown.castShadow = true;
  g.add(crown);
  return g;
}

function buildWoodenBoat(): THREE.Group {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
  const canopy = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 1.35), wood);
  hull.position.y = 0.12;
  g.add(hull);
  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.45, 4), wood);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.position.set(0, 0.12, 0.82);
  g.add(bow);
  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.52), canopy);
  hood.position.set(0, 0.3, -0.1);
  g.add(hood);
  return g;
}

function buildDockTruck(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const cab = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.34, 0.42),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 }),
  );
  cab.position.set(0, 0.24, 0.36);
  g.add(cab);
  const bed = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.38, 0.85),
    new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6 }),
  );
  bed.position.set(0, 0.26, -0.25);
  g.add(bed);
  return g;
}

function buildFactionBuilding(
  modelId: string,
  w: number,
  h: number,
  d: number,
  palette: ReturnType<typeof createFactionPalette>,
): THREE.Group {
  const g = new THREE.Group();
  if (modelId === 'chatgpt') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), palette.wallMat);
    body.position.y = h / 2;
    body.castShadow = true;
    g.add(body);
    // Blue glass facade bands + tilted solar arrays
    const band = new THREE.Mesh(new THREE.BoxGeometry(w + 0.05, h * 0.28, d + 0.05), palette.roofMat);
    band.position.y = h * 0.64;
    g.add(band);
    const solar = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.06, d * 0.68), palette.roofMat);
    solar.position.y = h + 0.12;
    solar.rotation.x = 0.24;
    g.add(solar);
  } else if (modelId === 'claude') {
    const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), palette.wallMat);
    body.position.y = h / 2;
    body.castShadow = true;
    g.add(body);
    // Terracotta pitched roof + warm lantern cornice
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.max(w, d) * 0.76, h * 0.45, 4),
      palette.roofMat,
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = h + h * 0.22;
    g.add(roof);
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), palette.glowMat);
    lantern.position.set(0, h * 0.45, d / 2 + 0.1);
    g.add(lantern);
  } else {
    // Grok brutalist sloped concrete bunker + red floodlights
    const bunker = new THREE.Mesh(
      new THREE.CylinderGeometry(w * 0.48, w * 0.62, h, 4),
      palette.wallMat,
    );
    bunker.rotation.y = Math.PI / 4;
    bunker.scale.set(1.05, 1, d / w);
    bunker.position.y = h / 2;
    bunker.castShadow = true;
    g.add(bunker);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(w * 0.55, 0.16, 0.12), palette.glowMat);
    slit.position.set(0, h * 0.68, d * 0.44);
    g.add(slit);
  }
  return g;
}

function buildSawtoothFactoryHall(
  modelId: string,
  bays: number,
  bayW: number,
  wallH: number,
  depth: number,
  pal: ReturnType<typeof createFactionPalette>,
  windowMatsOut: THREE.MeshStandardMaterial[],
): THREE.Group {
  const g = new THREE.Group();
  const totalW = bays * bayW;
  const startX = -totalW / 2;
  const peakH = wallH + 0.78;

  const shape = new THREE.Shape();
  shape.moveTo(startX, 0);
  shape.lineTo(startX, wallH);
  for (let b = 0; b < bays; b++) {
    const x0 = startX + b * bayW;
    const xPeak = x0 + bayW * 0.28;
    const xEnd = x0 + bayW;
    shape.lineTo(xPeak, peakH);
    shape.lineTo(xEnd, wallH);
  }
  shape.lineTo(startX + totalW, 0);
  shape.closePath();

  const hallGeo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: false,
  });
  hallGeo.translate(0, 0, -depth / 2);
  const hallMesh = new THREE.Mesh(hallGeo, pal.wallMat);
  hallMesh.castShadow = true;
  hallMesh.receiveShadow = true;
  g.add(hallMesh);

  // Roof ridge trim + skylight clerestory strip windows on each sawtooth face
  const winMat = new THREE.MeshStandardMaterial({
    color: pal.accentHex,
    emissive: pal.accentHex,
    emissiveIntensity: 1.4,
    roughness: 0.2,
    metalness: 0.35,
  });
  windowMatsOut.push(winMat);

  for (let b = 0; b < bays; b++) {
    const x0 = startX + b * bayW;
    const xPeak = x0 + bayW * 0.28;

    const ridgeBeam = new THREE.Mesh(
      new THREE.BoxGeometry(0.14, 0.12, depth + 0.14),
      pal.trimMat,
    );
    ridgeBeam.position.set(xPeak, peakH + 0.03, 0);
    g.add(ridgeBeam);

    const skylight = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.42, depth * 0.84),
      winMat,
    );
    skylight.position.set((x0 + xPeak) * 0.5, wallH + 0.4, 0);
    skylight.rotation.z = -0.32;
    g.add(skylight);

    // Exterior structural rib pilaster between bays
    const rib = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, wallH + 0.08, depth + 0.12),
      pal.trimMat,
    );
    rib.position.set(x0, wallH / 2, 0);
    rib.castShadow = true;
    g.add(rib);
  }
  const endRib = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, wallH + 0.08, depth + 0.12),
    pal.trimMat,
  );
  endRib.position.set(startX + totalW, wallH / 2, 0);
  g.add(endRib);

  // Glowing horizontal strip windows along front & back walls
  const frontStrip = new THREE.Mesh(
    new THREE.BoxGeometry(totalW * 0.9, 0.24, 0.08),
    winMat,
  );
  frontStrip.position.set(0, wallH * 0.58, depth / 2 + 0.03);
  g.add(frontStrip);

  const lowerStrip = new THREE.Mesh(
    new THREE.BoxGeometry(totalW * 0.9, 0.14, 0.08),
    pal.roofMat,
  );
  lowerStrip.position.set(0, wallH * 0.28, depth / 2 + 0.03);
  g.add(lowerStrip);

  if (modelId === 'chatgpt') {
    // Sleek rooftop solar / cooling fins
    const panel = new THREE.Mesh(
      new THREE.BoxGeometry(totalW * 0.72, 0.08, depth * 0.45),
      pal.roofMat,
    );
    panel.position.set(0, peakH + 0.14, 0);
    panel.rotation.x = 0.18;
    g.add(panel);
  } else if (modelId === 'grok') {
    // Chrome external conduit spine
    const rail = new THREE.Mesh(
      new THREE.CylinderGeometry(0.1, 0.1, totalW + 0.4, 8),
      pal.trimMat,
    );
    rail.rotation.z = Math.PI / 2;
    rail.position.set(0, wallH * 0.85, depth / 2 + 0.16);
    g.add(rail);
  }

  return g;
}

function buildHazardSmokestack(
  height: number,
  topR: number,
  botR: number,
  pal: ReturnType<typeof createFactionPalette>,
): THREE.Group {
  const g = new THREE.Group();
  const stack = new THREE.Mesh(
    new THREE.CylinderGeometry(topR, botR, height, 12),
    pal.trimMat,
  );
  stack.position.y = height / 2;
  stack.castShadow = true;
  g.add(stack);

  // Contrasting hazard warning rings near upper quarter
  const hazardOrange = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.4,
    roughness: 0.35,
  });
  const hazardWhite = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.4,
  });

  const band1 = new THREE.Mesh(
    new THREE.CylinderGeometry(topR * 1.12, topR * 1.16, height * 0.09, 12),
    hazardOrange,
  );
  band1.position.y = height * 0.86;
  g.add(band1);

  const band2 = new THREE.Mesh(
    new THREE.CylinderGeometry(topR * 1.15, topR * 1.2, height * 0.08, 12),
    hazardWhite,
  );
  band2.position.y = height * 0.76;
  g.add(band2);

  const band3 = new THREE.Mesh(
    new THREE.CylinderGeometry(topR * 1.19, topR * 1.24, height * 0.08, 12),
    hazardOrange,
  );
  band3.position.y = height * 0.66;
  g.add(band3);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(topR * 1.05, 0.05, 6, 12),
    pal.wallMat,
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = height;
  g.add(rim);

  return g;
}

function buildPortGantryCrane(
  modelId: string,
  pal: ReturnType<typeof createFactionPalette>,
  beaconMat: THREE.MeshStandardMaterial,
): { crane: THREE.Group; pivot: THREE.Group } {
  const crane = new THREE.Group();
  const cranePaint = new THREE.MeshStandardMaterial({
    color: modelId === 'chatgpt' ? 0x0284c7 : modelId === 'claude' ? 0xd97706 : 0xdc2626,
    roughness: 0.38,
    metalness: 0.48,
  });
  const darkSteel = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.4,
    metalness: 0.78,
  });

  // Twin vertical gantry legs + angled cross-struts
  for (const dz of [-0.62, 0.62]) {
    const legFront = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.3, 0.22), cranePaint);
    legFront.position.set(0.32, 2.15, dz);
    legFront.castShadow = true;
    crane.add(legFront);

    const legBack = new THREE.Mesh(new THREE.BoxGeometry(0.2, 4.3, 0.2), cranePaint);
    legBack.position.set(-0.32, 2.15, dz);
    legBack.castShadow = true;
    crane.add(legBack);

    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.45, 0.1), darkSteel);
    brace.position.set(0, 2.2, dz);
    brace.rotation.z = 0.48;
    crane.add(brace);
  }

  // Top portal beam + machinery house
  const portal = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.28, 1.56), cranePaint);
  portal.position.set(0, 4.25, 0);
  portal.castShadow = true;
  crane.add(portal);

  // Rotating / articulated upper boom assembly
  const pivot = new THREE.Group();
  pivot.position.set(0, 4.45, 0);

  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.85), pal.wallMat);
  cab.position.set(-0.1, 0.24, 0);
  pivot.add(cab);

  // Angled forward jib boom
  const boom = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.24, 0.34), cranePaint);
  boom.position.set(1.85, 0.55, 0);
  boom.rotation.z = 0.18;
  boom.castShadow = true;
  pivot.add(boom);

  // Upper tension tie stay from mast to boom tip
  const stay = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.07, 0.07), darkSteel);
  stay.position.set(1.3, 0.96, 0);
  stay.rotation.z = -0.05;
  pivot.add(stay);

  const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.48, 0.72), darkSteel);
  counterWeight.position.set(-1.1, 0.15, 0);
  pivot.add(counterWeight);

  // Hanging hoist cables + spreader bar
  for (const cz of [-0.14, 0.14]) {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.65, 5), darkSteel);
    cable.position.set(3.45, -0.08, cz);
    pivot.add(cable);
  }
  const spreader = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.12, 0.44), cranePaint);
  spreader.position.set(3.45, -0.92, 0);
  pivot.add(spreader);

  // Warm crane mast beacon lamp (intensity scales with score)
  const beaconPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.45, 6), darkSteel);
  beaconPole.position.set(0, 0.72, 0);
  pivot.add(beaconPole);
  const beaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), beaconMat);
  beaconBulb.position.set(0, 0.98, 0);
  pivot.add(beaconBulb);

  crane.add(pivot);
  return { crane, pivot };
}

function buildFreighterSilhouette(pal: ReturnType<typeof createFactionPalette>): THREE.Group {
  const ship = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.52, metalness: 0.4 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 });

  const lowerHull = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.42, 6.2), bootMat);
  lowerHull.position.y = 0.2;
  ship.add(lowerHull);

  const upperHull = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.62, 6.0), hullMat);
  upperHull.position.y = 0.68;
  upperHull.castShadow = true;
  ship.add(upperHull);

  // Tapered bow wedge
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.12, 1.85, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.y = Math.PI / 4;
  bow.scale.set(1, 1, 0.58);
  bow.position.set(0, 0.58, 3.85);
  ship.add(bow);

  // Tiered bridge deckhouse + funnel
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(1.75, 1.25, 1.25), pal.wallMat);
  bridge.position.set(0, 1.56, -2.0);
  bridge.castShadow = true;
  ship.add(bridge);

  const wheelhouse = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.36, 0.72), pal.trimMat);
  wheelhouse.position.set(0, 2.25, -1.85);
  ship.add(wheelhouse);

  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.85, 8), pal.roofMat);
  funnel.position.set(0, 2.55, -2.25);
  ship.add(funnel);

  // Cargo container bays on deck
  const bayColors = [pal.accentHex, 0xf59e0b, 0x0284c7, 0x10b981];
  for (let sc = 0; sc < 4; sc++) {
    const c = new THREE.Mesh(
      new THREE.BoxGeometry(1.52, 0.62, 1.02),
      new THREE.MeshStandardMaterial({ color: bayColors[sc % bayColors.length], roughness: 0.45 }),
    );
    c.position.set(0, 1.28, -0.35 + sc * 1.12);
    c.castShadow = true;
    ship.add(c);
  }

  const navLight = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.14, 0.22), pal.glowMat);
  navLight.position.set(0, 2.52, -1.8);
  ship.add(navLight);

  return ship;
}

function buildLowPolyBridge(
  pal: ReturnType<typeof createFactionPalette>,
  lampMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72, metalness: 0.15 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.72 });

  // Deck span across river
  const deck = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.34, 1.9), concreteMat);
  deck.position.set(3.1, 1.18, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  g.add(deck);

  // Support piers in river
  for (const px of [-0.6, 1.8, 4.4, 6.9]) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 1.28, 8), concreteMat);
    pier.position.set(px, 0.56, 0);
    pier.castShadow = true;
    g.add(pier);
  }

  // Low-poly side steel truss arches
  for (const sz of [-0.88, 0.88]) {
    const topChord = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.14, 0.14), pal.trimMat);
    topChord.position.set(3.1, 2.08, sz);
    g.add(topChord);

    for (const ax of [0.4, 5.8]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), steelMat);
      strut.position.set(ax, 1.66, sz);
      strut.rotation.z = ax < 3 ? -0.45 : 0.45;
      g.add(strut);
    }

    for (const px of [1.6, 3.1, 4.6]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.9, 0.1), steelMat);
      post.position.set(px, 1.65, sz);
      g.add(post);
    }
  }

  // Warm bridge deck lamps
  for (const lx of [0.2, 3.1, 6.0]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.85, 6), steelMat);
    pole.position.set(lx, 1.75, 0.82);
    g.add(pole);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), lampMat);
    bulb.position.set(lx, 2.2, 0.82);
    g.add(bulb);
  }

  return g;
}

export class StreetWorld {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  private atmosphere: AtmosphereDome;
  private vehicles: VehicleActor[] = [];
  private pedestrians: PedestrianActor[] = [];
  private flares: FlareActor[] = [];
  private avenueGroup: THREE.Group;
  private skylineGroup: THREE.Group;
  private checkpointGroup: THREE.Group;
  private specialGroup: THREE.Group;
  private stageRoadsGroup: THREE.Group;
  private stageLowGroup: THREE.Group;
  private stageTallGroup: THREE.Group;
  private specialShip: THREE.Group | null = null;
  private tugBoats: THREE.Group[] = [];
  private lighthouseBeam: THREE.Object3D | null = null;
  private specialCranes: THREE.Object3D[] = [];
  private specialSmoke: THREE.Mesh[] = [];
  private specialWorkers: MovingTrackActor[] = [];
  private specialTrucks: MovingTrackActor[] = [];
  private waterRipples: RippleActor[] = [];
  private craneBeaconMats: THREE.MeshStandardMaterial[] = [];
  private factoryWindowMats: THREE.MeshStandardMaterial[] = [];
  private cargoStackMeshes: THREE.Mesh[] = [];
  private deltaFarmlandMats: THREE.MeshStandardMaterial[] = [];
  private deltaBridgeGroup: THREE.Group | null = null;
  private deltaBridgeLampMat: THREE.MeshStandardMaterial | null = null;
  private pollutionHazeGroup: THREE.Group | null = null;
  private specialProgress = 1;
  private facadeTextures: THREE.CanvasTexture[] = [];
  private keyLight: THREE.DirectionalLight;
  private accentLight: THREE.PointLight;
  private currentSignature = '';
  private activeKind: GroundSceneKind = 'street';
  private camPosCurrent = new THREE.Vector3(2.1, 2.45, 10.8);
  private camPosDesired = new THREE.Vector3(2.1, 2.45, 10.8);

  constructor(aspect: number) {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x161426);
    this.scene.fog = new THREE.FogExp2(0x1b1828, 0.026);

    this.camera = new THREE.PerspectiveCamera(42, aspect, 0.15, 110);
    this.camera.position.set(2.4, 2.35, 11.2);
    this.camera.lookAt(-0.4, 1.35, -3.5);

    this.atmosphere = createAtmosphereDome(64, 'dusk');
    this.scene.add(this.atmosphere.mesh);

    const hemi = new THREE.HemisphereLight(0xfde68a, 0x1e1b2e, 0.72);
    this.scene.add(hemi);

    this.keyLight = new THREE.DirectionalLight(0xffddb8, 1.95);
    this.keyLight.position.set(10, 14, 8);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(1024, 1024);
    this.scene.add(this.keyLight);

    this.accentLight = new THREE.PointLight(0xf59e0b, 4.2, 28);
    this.accentLight.position.set(0, 4.5, -2);
    this.scene.add(this.accentLight);

    this.avenueGroup = new THREE.Group();
    this.scene.add(this.avenueGroup);

    this.buildRoadTramAndSidewalks();
    this.skylineGroup = new THREE.Group();
    this.avenueGroup.add(this.skylineGroup);

    this.checkpointGroup = new THREE.Group();
    this.avenueGroup.add(this.checkpointGroup);

    this.specialGroup = new THREE.Group();
    this.specialGroup.visible = false;
    this.stageRoadsGroup = new THREE.Group();
    this.stageLowGroup = new THREE.Group();
    this.stageTallGroup = new THREE.Group();
    this.specialGroup.add(this.stageRoadsGroup, this.stageLowGroup, this.stageTallGroup);
    this.scene.add(this.specialGroup);

    this.spawnVehiclesAndPedestrians();
    this.spawnCrisisFlares();
  }

  private buildRoadTramAndSidewalks(): void {
    const roadMat = new THREE.MeshStandardMaterial({
      color: 0x18202f,
      roughness: 0.78,
      metalness: 0.08,
    });
    const road = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 48), roadMat);
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    this.avenueGroup.add(road);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.35, metalness: 0.85 });
    for (const rx of [-0.36, 0.36]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.015, 46), railMat);
      rail.position.set(rx, 0.008, 0);
      this.avenueGroup.add(rail);
    }
    const tieMat = new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.9 });
    for (let z = -22; z <= 22; z += 0.9) {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.008, 0.14), tieMat);
      tie.position.set(0, 0.004, z);
      this.avenueGroup.add(tie);
    }

    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xfacc15,
      emissiveIntensity: 0.25,
      roughness: 0.5,
    });
    for (const lx of [-1.7, 1.7]) {
      for (let z = -20; z <= 20; z += 2.4) {
        const dash = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 1.15), stripeMat);
        dash.position.set(lx, 0.007, z);
        this.avenueGroup.add(dash);
      }
    }

    const whiteStripeMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65 });
    for (let cx = -2.4; cx <= 2.4; cx += 0.55) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.01, 1.35), whiteStripeMat);
      bar.position.set(cx, 0.009, 4.2);
      this.avenueGroup.add(bar);
    }

    const walkMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.84 });
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.72 });
    for (const side of [-1, 1]) {
      const walk = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 48), walkMat);
      walk.position.set(side * 4.6, 0.08, 0);
      walk.receiveShadow = true;
      this.avenueGroup.add(walk);

      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 48), curbMat);
      curb.position.set(side * 3.05, 0.09, 0);
      this.avenueGroup.add(curb);
    }

    const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.75, roughness: 0.3 });
    const bulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 2.0,
    });
    for (let z = -16; z <= 14; z += 5.5) {
      for (const side of [-1, 1]) {
        const px = side * 3.25;
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.5, 6), poleMat);
        pole.position.set(px, 1.32, z);
        this.avenueGroup.add(pole);

        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.05, 0.05), poleMat);
        arm.position.set(px - side * 0.25, 2.52, z);
        this.avenueGroup.add(arm);

        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.14), bulbMat);
        lamp.position.set(px - side * 0.45, 2.47, z);
        this.avenueGroup.add(lamp);
      }
    }
  }

  private spawnVehiclesAndPedestrians(): void {
    for (let i = 0; i < 8; i++) {
      const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
      const laneX = dir === 1 ? -1.15 : 1.15;
      const isBus = i % 3 === 0;
      const group = isBus
        ? buildCityBus(i % 2 === 0 ? 0xdc2626 : 0x2563eb)
        : buildAmbassadorCab();
      if (dir === -1) group.rotation.y = Math.PI;
      const z = -18 + i * 4.6;
      group.position.set(laneX, 0, z);
      this.avenueGroup.add(group);
      this.vehicles.push({
        group,
        laneX,
        dir,
        speed: isBus ? 2.4 : 3.5 + (i % 3) * 0.55,
        z,
      });
    }

    const shirts = [0x38bdf8, 0xfbbf24, 0xf87171, 0x34d399, 0xe2e8f0];
    for (let p = 0; p < 14; p++) {
      const sideX = p % 2 === 0 ? -3.75 - (p % 3) * 0.22 : 3.75 + (p % 3) * 0.22;
      const dir: 1 | -1 = p % 4 < 2 ? 1 : -1;
      const ped = buildPedestrian(shirts[p % shirts.length]);
      ped.position.set(sideX, 0.16, -15 + p * 2.2);
      if (dir === -1) ped.rotation.y = Math.PI;
      this.avenueGroup.add(ped);
      this.pedestrians.push({
        group: ped,
        sideX,
        dir,
        speed: 0.72 + (p % 3) * 0.18,
        z: -15 + p * 2.2,
        phase: p * 1.1,
      });
    }
  }

  private spawnCrisisFlares(): void {
    for (let i = 0; i < 6; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xef4444 : 0xf97316,
        transparent: true,
        opacity: 0,
      });
      const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 10), mat);
      mesh.position.set(i % 2 === 0 ? -2.85 : 2.85, 0.35, -10 + i * 3.8);
      mesh.visible = false;
      this.avenueGroup.add(mesh);
      this.flares.push({ mesh, mat, phase: i * 0.9 });
    }
  }

  private clearGroup(g: THREE.Group): void {
    while (g.children.length > 0) {
      const child = g.children[0];
      g.remove(child);
      child.traverse((o) => {
        if ((o as THREE.Mesh).isMesh) {
          const m = o as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material?.dispose();
        }
      });
    }
  }

  private rebuildSpecialScene(
    kind: Exclude<GroundSceneKind, 'street'>,
    modelId: string,
    era: EraEntry,
  ): void {
    this.clearGroup(this.stageRoadsGroup);
    this.clearGroup(this.stageLowGroup);
    this.clearGroup(this.stageTallGroup);
    this.specialShip = null;
    this.tugBoats = [];
    this.lighthouseBeam = null;
    this.specialCranes = [];
    this.specialSmoke = [];
    this.specialWorkers = [];
    this.specialTrucks = [];
    this.waterRipples = [];
    this.craneBeaconMats = [];
    this.factoryWindowMats = [];
    this.cargoStackMeshes = [];
    this.deltaFarmlandMats = [];
    this.deltaBridgeGroup = null;
    this.deltaBridgeLampMat = null;
    this.pollutionHazeGroup = null;
    this.specialProgress = 0;

    const tier = computeGroundInfraTier(era);
    const pal = createFactionPalette(modelId);
    this.accentLight.color.setHex(pal.accentHex);

    if (kind === 'port') {
      // Stage 1: Deep harbor water + stepped concrete quay wall + bollards
      const water = new THREE.Mesh(
        new THREE.PlaneGeometry(46, 46),
        new THREE.MeshPhysicalMaterial({
          color: 0x0a3948,
          roughness: 0.12,
          metalness: 0.08,
          clearcoat: 0.92,
          clearcoatRoughness: 0.1,
        }),
      );
      water.rotation.x = -Math.PI / 2;
      this.stageRoadsGroup.add(water);

      // Layered concrete quay wall + pale coping lip + dock roadway
      const quayBase = new THREE.Mesh(
        new THREE.BoxGeometry(8.8, 0.46, 28),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.82 }),
      );
      quayBase.position.set(-4.4, 0.23, -2);
      quayBase.receiveShadow = true;
      this.stageRoadsGroup.add(quayBase);

      const quayDeck = new THREE.Mesh(
        new THREE.BoxGeometry(8.6, 0.16, 28),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 }),
      );
      quayDeck.position.set(-4.45, 0.54, -2);
      quayDeck.receiveShadow = true;
      this.stageRoadsGroup.add(quayDeck);

      const copingEdge = new THREE.Mesh(
        new THREE.BoxGeometry(0.28, 0.18, 28),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.65 }),
      );
      copingEdge.position.set(-0.22, 0.56, -2);
      this.stageRoadsGroup.add(copingEdge);

      const bollardMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.45, metalness: 0.7 });
      for (let bz = -10; bz <= 8; bz += 3.6) {
        const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.34, 8), bollardMat);
        bollard.position.set(-0.35, 0.74, bz);
        this.stageLowGroup.add(bollard);
      }

      // Pier + wooden fishing boat + freight warehouse
      const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.88 });
      const pier = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.32, 8.8), woodMat);
      pier.position.set(-1.3, 0.16, 1.5);
      pier.receiveShadow = true;
      this.stageLowGroup.add(pier);

      const fishingBoat = buildWoodenBoat();
      fishingBoat.position.set(1.3, 0.04, 3.0);
      this.stageLowGroup.add(fishingBoat);
      this.tugBoats.push(fishingBoat);

      if (tier >= 2) {
        const shed = buildFactionBuilding(modelId, 2.3, 1.35, 2.8, pal);
        shed.position.set(-6.6, 0.62, -5.5);
        this.stageLowGroup.add(shed);
      }

      // Cargo containers scaled continuously by Economy/Industry + painted gantry cranes
      const boxColors = [0xef4444, 0x0284c7, 0xf59e0b, 0x10b981, 0x6366f1];
      const maxStacks = 24;
      for (let i = 0; i < maxStacks; i++) {
        const c = new THREE.Mesh(
          new THREE.BoxGeometry(0.92, 0.62, 1.95),
          new THREE.MeshStandardMaterial({ color: boxColors[i % boxColors.length], roughness: 0.48, metalness: 0.28 }),
        );
        const row = i % 3;
        const layer = Math.floor(i / 9);
        const col = Math.floor(i / 3) % 3;
        c.position.set(-4.65 + row * 1.04, 0.93 + layer * 0.64, -8.5 + col * 2.85);
        c.castShadow = true;
        this.stageLowGroup.add(c);
        this.cargoStackMeshes.push(c);
      }

      const craneBeaconMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.8,
        roughness: 0.2,
      });
      this.craneBeaconMats.push(craneBeaconMat);

      const craneZ = tier >= 5 ? [-7.2, -2.5, 2.2] : tier >= 3 ? [-5.5, 0.8] : [-2.4];
      for (const cz of craneZ) {
        const { crane, pivot } = buildPortGantryCrane(modelId, pal, craneBeaconMat);
        crane.position.set(-0.85, 0.62, cz);
        this.stageTallGroup.add(crane);
        this.specialCranes.push(pivot);
      }

      // Claude green coastal buffer trees on quay
      if (modelId === 'claude') {
        for (const tz of [-10, -4, 3, 7]) {
          const tree = buildMiniTree(1.0);
          tree.position.set(-7.6, 0.62, tz);
          this.stageLowGroup.add(tree);
        }
      }

      // Moored & gliding low-poly freighter silhouettes
      if (tier >= 3) {
        const ship = buildFreighterSilhouette(pal);
        ship.position.set(3.2, 0, -6);
        this.stageLowGroup.add(ship);
        this.specialShip = ship;
      }
      if (tier >= 5) {
        const dockedShip = buildFreighterSilhouette(pal);
        dockedShip.scale.setScalar(0.82);
        dockedShip.position.set(1.55, 0, -9.5);
        this.stageLowGroup.add(dockedShip);
        this.tugBoats.push(dockedShip);
      }

      if (tier >= 5) {
        for (let t = 0; t < 3; t++) {
          const tr = buildDockTruck(pal.accentHex);
          tr.position.set(-5.8, 0.62, -10 + t * 7.5);
          this.stageLowGroup.add(tr);
          this.specialTrucks.push({
            mesh: tr,
            axis: 'z',
            min: -12,
            max: 10,
            speed: 2.6,
            phase: t * 0.33,
            dir: t % 2 === 0 ? 1 : -1,
          });
        }
      }

      if (tier >= 6) {
        const lhGroup = new THREE.Group();
        lhGroup.position.set(5.4, 0, -10.5);
        const rock = new THREE.Mesh(
          new THREE.CylinderGeometry(1.1, 1.4, 0.6, 7),
          new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.9 }),
        );
        rock.position.y = 0.3;
        lhGroup.add(rock);
        const tower = new THREE.Mesh(
          new THREE.CylinderGeometry(0.32, 0.55, 4.4, 10),
          new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }),
        );
        tower.position.y = 2.6;
        lhGroup.add(tower);
        const beaconPivot = new THREE.Group();
        beaconPivot.position.y = 4.9;
        const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.38, 8), pal.glowMat);
        beaconPivot.add(lamp);
        const beam = new THREE.Mesh(
          new THREE.ConeGeometry(0.95, 5.2, 12, 1, true),
          new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.24, side: THREE.DoubleSide }),
        );
        beam.rotation.z = Math.PI / 2;
        beam.position.x = -2.6;
        beaconPivot.add(beam);
        lhGroup.add(beaconPivot);
        this.lighthouseBeam = beaconPivot;
        this.stageTallGroup.add(lhGroup);
      }
    } else if (kind === 'factory') {
      // Industrial yard + concrete apron + freight road
      const yard = new THREE.Mesh(
        new THREE.PlaneGeometry(46, 46),
        new THREE.MeshStandardMaterial({ color: 0x1b2029, roughness: 0.9 }),
      );
      yard.rotation.x = -Math.PI / 2;
      yard.receiveShadow = true;
      this.stageRoadsGroup.add(yard);

      const serviceRoad = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 2.2),
        new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.8 }),
      );
      serviceRoad.rotation.x = -Math.PI / 2;
      serviceRoad.position.set(0, 0.02, 2.4);
      this.stageRoadsGroup.add(serviceRoad);

      // Multi-bay sawtooth factory halls + hazard-banded smokestacks + glowing strip windows
      const hallCount = tier === 1 ? 1 : tier <= 3 ? 2 : 3;
      const baysPerHall = tier >= 4 ? 3 : 2;
      const hallW = baysPerHall * 1.45;
      const smokeMat = new THREE.MeshStandardMaterial({
        color: modelId === 'grok' ? 0x94a3b8 : 0xe2e8f0,
        roughness: 0.95,
        transparent: true,
        opacity: 0.45,
        flatShading: true,
      });

      for (let i = 0; i < hallCount; i++) {
        const hx = -(hallCount - 1) * (hallW * 0.62) + i * (hallW * 1.24);
        const hall = buildSawtoothFactoryHall(
          modelId,
          baysPerHall,
          1.45,
          1.95 + (tier >= 4 ? 0.55 : 0),
          3.9,
          pal,
          this.factoryWindowMats,
        );
        hall.position.set(hx, 0, -2.5);
        this.stageLowGroup.add(hall);

        const stacksForHall = tier >= 5 ? 2 : 1;
        for (let st = 0; st < stacksForHall; st++) {
          const sx = hx + (st === 0 ? 0.65 : -0.65);
          const sz = -4.85;
          const stackH = 3.9 + tier * 0.28 + st * 0.45;
          const stack = buildHazardSmokestack(stackH, 0.22, 0.36, pal);
          stack.position.set(sx, 0, sz);
          this.stageTallGroup.add(stack);

          // Lightweight recycled smoke puffs (3 per stack, no heavy particle count)
          for (let s = 0; s < 3; s++) {
            const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.38, 0), smokeMat);
            puff.position.set(sx, stackH + 0.35 + s * 0.9, sz);
            puff.userData.baseX = sx;
            puff.userData.baseY = stackH + 0.25;
            puff.userData.phase = i * 0.37 + st * 0.23 + s * 0.33;
            this.stageTallGroup.add(puff);
            this.specialSmoke.push(puff);
          }
        }
      }

      if (tier >= 2) {
        const silo = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.78, 2.5, 14), pal.wallMat);
        silo.position.set(-6.4, 1.25, 0.4);
        this.stageLowGroup.add(silo);
        const truck = buildDockTruck(pal.accentHex);
        truck.rotation.y = Math.PI / 2;
        truck.position.set(-2.5, 0.02, 2.4);
        this.stageLowGroup.add(truck);
      }

      if (tier >= 3) {
        const workerCount = tier >= 5 ? 10 : 6;
        for (let w = 0; w < workerCount; w++) {
          const worker = buildPedestrian(pal.accentHex);
          worker.position.set(-5 + w * 1.1, 0.02, 1.2 + (w % 2) * 0.45);
          worker.rotation.y = w % 2 === 0 ? Math.PI / 2 : -Math.PI / 2;
          this.stageLowGroup.add(worker);
          this.specialWorkers.push({
            mesh: worker,
            axis: 'x',
            min: -6.5,
            max: 6.5,
            speed: 0.85 + (w % 3) * 0.15,
            phase: w * 0.25,
            dir: w % 2 === 0 ? 1 : -1,
          });
        }
      }

      if (tier >= 4) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 13.5, 8), pal.trimMat);
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(0, 3.05, -0.25);
        this.stageTallGroup.add(pipe);

        for (let t = 0; t < 2; t++) {
          const mvTruck = buildDockTruck(pal.accentHex);
          mvTruck.rotation.y = t === 0 ? Math.PI / 2 : -Math.PI / 2;
          mvTruck.position.set(-5 + t * 8, 0.02, 2.4 + (t - 0.5) * 0.7);
          this.stageLowGroup.add(mvTruck);
          this.specialTrucks.push({
            mesh: mvTruck,
            axis: 'x',
            min: -9,
            max: 9,
            speed: 2.8,
            phase: t * 0.5,
            dir: t === 0 ? 1 : -1,
          });
        }
      }

      if (modelId === 'claude') {
        for (let i = -3; i <= 3; i++) {
          const tree = buildMiniTree(1.05);
          tree.position.set(i * 2.2, 0, 4.4);
          this.stageLowGroup.add(tree);
        }
      } else if (modelId === 'grok') {
        const gt = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.58, 3.8, 6), pal.trimMat);
        gt.position.set(6.4, 1.9, 1.1);
        this.stageTallGroup.add(gt);
        const redBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.25, 0.65), pal.glowMat);
        redBeacon.position.set(6.4, 3.9, 1.1);
        this.stageTallGroup.add(redBeacon);
      }

      if (tier >= 6) {
        for (let b = -6; b <= 6; b++) {
          const sh = 4.5 + ((Math.abs(b) * 7 + 3) % 5) * 1.35;
          const skyTower = new THREE.Mesh(
            new THREE.BoxGeometry(1.5, sh, 1.4),
            new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5, metalness: 0.4 }),
          );
          skyTower.position.set(b * 2.1, sh / 2, -16.5 - (Math.abs(b) % 2) * 1.4);
          this.stageTallGroup.add(skyTower);

          const topLight = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.16, 0.25), pal.glowMat);
          topLight.position.set(b * 2.1, sh + 0.1, -15.8 - (Math.abs(b) % 2) * 1.4);
          this.stageTallGroup.add(topLight);
        }

        if (era.ind >= 65 && (era.food < 55 || era.stab < 55)) {
          const hazeGroup = new THREE.Group();
          const hazeMat = new THREE.MeshBasicMaterial({
            color: 0x78716c,
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
          });
          for (let h = 0; h < 5; h++) {
            const cloud = new THREE.Mesh(new THREE.DodecahedronGeometry(2.4, 0), hazeMat);
            cloud.scale.set(2.2, 0.55, 1.2);
            cloud.position.set(-5 + h * 2.6, 3.8 + (h % 2) * 0.6, -5.5);
            hazeGroup.add(cloud);
          }
          this.stageTallGroup.add(hazeGroup);
          this.pollutionHazeGroup = hazeGroup;
        }
      }
    } else {
      // DELTA: Layered riverbank shoreline + sandbar delta islands + Food-responsive farmland + bridge
      const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(46, 46),
        new THREE.MeshStandardMaterial({ color: 0x264122, roughness: 0.92 }),
      );
      ground.rotation.x = -Math.PI / 2;
      ground.receiveShadow = true;
      this.stageRoadsGroup.add(ground);

      // Sloped riverbank terrace + sandy shoreline mudflat
      const mudBank = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.18, 46),
        new THREE.MeshStandardMaterial({ color: 0x785d3d, roughness: 0.94 }),
      );
      mudBank.position.set(-0.65, 0.08, 0);
      mudBank.rotation.z = -0.14;
      this.stageRoadsGroup.add(mudBank);

      const shallowShelf = new THREE.Mesh(
        new THREE.PlaneGeometry(2.2, 46),
        new THREE.MeshPhysicalMaterial({ color: 0x0e7490, roughness: 0.14, clearcoat: 0.9, transparent: true, opacity: 0.88 }),
      );
      shallowShelf.rotation.x = -Math.PI / 2;
      shallowShelf.position.set(0.35, 0.03, 0);
      this.stageRoadsGroup.add(shallowShelf);

      const deepChannel = new THREE.Mesh(
        new THREE.PlaneGeometry(7.2, 46),
        new THREE.MeshPhysicalMaterial({ color: 0x074b63, roughness: 0.09, metalness: 0.08, clearcoat: 0.95, clearcoatRoughness: 0.08 }),
      );
      deepChannel.rotation.x = -Math.PI / 2;
      deepChannel.position.set(3.6, 0.025, 0);
      this.stageRoadsGroup.add(deepChannel);

      // Sandbar / Delta Islands mid-channel with mangrove tufts
      for (const [isX, isZ, isR] of [
        [2.4, -7.2, 1.35],
        [4.6, 0.8, 1.55],
        [2.1, 6.2, 1.1],
      ]) {
        const sandbar = new THREE.Mesh(
          new THREE.CylinderGeometry(isR * 0.78, isR, 0.22, 10),
          new THREE.MeshStandardMaterial({ color: 0xc2a371, roughness: 0.92 }),
        );
        sandbar.scale.set(0.9, 1, 1.55);
        sandbar.position.set(isX, 0.07, isZ);
        sandbar.receiveShadow = true;
        this.stageRoadsGroup.add(sandbar);

        const bush = buildMiniTree(0.75);
        bush.position.set(isX, 0.14, isZ);
        this.stageLowGroup.add(bush);
      }

      // Mangrove trees along channel + wooden boats
      for (let t = 0; t < 10; t++) {
        const tree = buildMiniTree(0.95 + (t % 2) * 0.2);
        tree.position.set(-0.65 + (t % 2) * 0.45, 0.08, -12 + t * 2.4);
        this.stageLowGroup.add(tree);
      }

      const boatCount = tier >= 4 ? 3 : 2;
      for (let b = 0; b < boatCount; b++) {
        const boat = buildWoodenBoat();
        boat.position.set(1.6 + b * 1.45, 0.035, -5.5 + b * 4.5);
        this.stageLowGroup.add(boat);
        this.tugBoats.push(boat);
      }

      // Adjacent Farmland Patch Strips whose green richness dynamically responds to Food
      const rows = 7;
      for (let r = 0; r < rows; r++) {
        const patchMat = new THREE.MeshStandardMaterial({
          color: 0x65a30d,
          roughness: 0.85,
          flatShading: true,
        });
        this.deltaFarmlandMats.push(patchMat);

        const plot = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.16, 2.05), patchMat);
        plot.position.set(-3.85, 0.08, -11.2 + r * 2.75);
        plot.receiveShadow = true;
        this.stageRoadsGroup.add(plot);

        // Irrigation bund divider
        const bund = new THREE.Mesh(
          new THREE.BoxGeometry(4.75, 0.2, 0.24),
          new THREE.MeshStandardMaterial({ color: 0x574836, roughness: 0.92 }),
        );
        bund.position.set(-3.85, 0.1, -9.95 + r * 2.75);
        this.stageRoadsGroup.add(bund);
      }

      // Low-poly steel/concrete river bridge unlocked by Economy/Industry thresholds
      const bridgeLampMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.2,
      });
      this.deltaBridgeLampMat = bridgeLampMat;
      const bridge = buildLowPolyBridge(pal, bridgeLampMat);
      bridge.position.set(0, 0, -2.5);
      this.stageTallGroup.add(bridge);
      this.deltaBridgeGroup = bridge;

      // Reinforced embankments & watchtowers
      if (tier >= 3) {
        const levee = new THREE.Mesh(
          new THREE.BoxGeometry(0.85, 0.65 + (tier >= 6 ? 0.55 : 0), 28),
          pal.wallMat,
        );
        levee.position.set(-1.15, 0.32 + (tier >= 6 ? 0.27 : 0), -2);
        this.stageLowGroup.add(levee);

        for (const wz of [-6.5, 1.8]) {
          const wt = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.8, 6), pal.trimMat);
          wt.position.set(-1.45, 1.4, wz);
          this.stageTallGroup.add(wt);
          const cap = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.35, 0.75), pal.glowMat);
          cap.position.set(-1.45, 2.95, wz);
          this.stageTallGroup.add(cap);
        }
      }

      if (tier >= 6) {
        for (const sz of [-8, 0.5]) {
          const dome = new THREE.Mesh(
            new THREE.SphereGeometry(1.15, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2),
            pal.wallMat,
          );
          dome.position.set(-4.2, 0.18, sz);
          this.stageTallGroup.add(dome);
          const ring = new THREE.Mesh(new THREE.TorusGeometry(1.15, 0.06, 6, 20), pal.glowMat);
          ring.rotation.x = Math.PI / 2;
          ring.position.set(-4.2, 0.22, sz);
          this.stageTallGroup.add(ring);
        }

        for (let b = 0; b < 4; b++) {
          const bz = -9 + b * 4.5;
          const bx = 2.8 + (b % 2) * 1.4;
          const buoy = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.45, 8), pal.glowMat);
          buoy.position.set(bx, 0.24, bz);
          this.stageLowGroup.add(buoy);

          const rMat = new THREE.MeshBasicMaterial({
            color: 0xbae6fd,
            transparent: true,
            opacity: 0.55,
            side: THREE.DoubleSide,
          });
          const ripple = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.38, 24), rMat);
          ripple.rotation.x = -Math.PI / 2;
          ripple.position.set(bx, 0.04, bz);
          this.stageLowGroup.add(ripple);
          this.waterRipples.push({ mesh: ripple, mat: rMat, phase: b * 0.25 });
        }
      }
    }
  }

  private rebuildSkyline(modelId: string, eraIndex: number, era: EraEntry): void {
    this.clearGroup(this.skylineGroup);
    this.clearGroup(this.checkpointGroup);
    this.facadeTextures.forEach((t) => t.dispose());
    this.facadeTextures = [];

    const accentHex =
      modelId === 'chatgpt'
        ? 0x38bdf8
        : modelId === 'claude'
          ? 0xf59e0b
          : modelId === 'real'
            ? 0xa8a29e
            : 0xef4444;
    this.accentLight.color.setHex(accentHex);

    const isColonial = eraIndex <= 1;
    const isMidIndustrial = eraIndex >= 2 && eraIndex <= 4;

    const wallHex =
      modelId === 'real'
        ? isColonial
          ? '#a89882'
          : '#78716c'
        : isColonial
          ? '#b38968'
          : isMidIndustrial
            ? modelId === 'grok'
              ? '#272c36'
              : '#475569'
            : modelId === 'chatgpt'
              ? '#1e3a5f'
              : modelId === 'claude'
                ? '#3b4a3e'
                : '#222630';
    const litHex =
      modelId === 'real'
        ? '#e7e5e4'
        : isColonial
          ? '#fde68a'
          : modelId === 'chatgpt'
            ? '#7dd3fc'
            : modelId === 'claude'
              ? '#fcd34d'
              : '#fca5a5';

    const facadeTexA = createWindowFacadeTexture(wallHex, litHex, !isColonial && !isMidIndustrial);
    const facadeTexB = createWindowFacadeTexture(
      isColonial ? '#9f7657' : '#2c3545',
      '#fde68a',
      false,
    );
    this.facadeTextures.push(facadeTexA, facadeTexB);

    const awningColors = [0xdc2626, 0x0284c7, 0xd97706, 0x059669];
    const shopGlowMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.45,
      roughness: 0.25,
    });
    const roofCapMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.85, flatShading: true });

    for (const side of [-1, 1]) {
      for (let z = -18; z <= 12; z += 3.3) {
        const bx = side * (6.7 + ((Math.abs(z) * 17) % 10) * 0.06);
        let h = 2.4 + ((Math.abs(z * 3 + side) * 7) % 5) * 0.52;
        if (!isColonial && !isMidIndustrial) {
          h = 3.5 + ((Math.abs(z * 5 + side) * 11) % 6) * 0.82;
        }

        const tex = (Math.abs(Math.round(z)) + (side > 0 ? 1 : 0)) % 2 === 0 ? facadeTexA : facadeTexB;
        const bldgMat = new THREE.MeshStandardMaterial({
          map: tex,
          roughness: isColonial ? 0.82 : 0.35,
          metalness: isColonial ? 0.05 : 0.32,
        });
        const w = 2.45;
        const d = 2.55;
        const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), bldgMat);
        bldg.position.set(bx, h / 2, z);
        bldg.castShadow = true;
        bldg.receiveShadow = true;
        this.skylineGroup.add(bldg);

        const cornice = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.14, d + 0.14), roofCapMat);
        cornice.position.set(bx, h + 0.07, z);
        this.skylineGroup.add(cornice);

        const faceOffset = -side * (w / 2 + 0.02);
        const storefront = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.65, d * 0.72), shopGlowMat);
        storefront.position.set(bx + faceOffset, 0.48, z);
        this.skylineGroup.add(storefront);

        const awningMat = new THREE.MeshStandardMaterial({
          color: awningColors[Math.abs(Math.round(z)) % awningColors.length],
          roughness: 0.65,
        });
        const awning = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, d * 0.82), awningMat);
        awning.position.set(bx + faceOffset - side * 0.18, 0.94, z);
        awning.rotation.z = side * 0.25;
        this.skylineGroup.add(awning);

        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.75, 5), trunkMat);
        trunk.position.set(side * 4.95, 0.52, z + 1.6);
        this.skylineGroup.add(trunk);

        const crown = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45, 0), leafMat);
        crown.position.set(side * 4.95, 1.05, z + 1.6);
        crown.castShadow = true;
        this.skylineGroup.add(crown);
      }
    }

    if (modelId === 'chatgpt' && eraIndex >= 5) {
      const bridge = new THREE.Mesh(
        new THREE.BoxGeometry(11, 0.35, 0.7),
        new THREE.MeshPhysicalMaterial({ color: 0xbae6fd, roughness: 0.15, clearcoat: 1 }),
      );
      bridge.position.set(0, 4.1, -6.5);
      this.skylineGroup.add(bridge);
    }

    if (modelId === 'grok' && era.wall) {
      const boothMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.45 });
      const redMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 1.4,
      });
      const booth = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.15, 1.1), boothMat);
      booth.position.set(0, 0.58, -4.2);
      this.checkpointGroup.add(booth);

      const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.12, 1.15), redMat);
      beacon.position.set(0, 1.2, -4.2);
      this.checkpointGroup.add(beacon);

      const bar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.08, 0.08), redMat);
      bar.position.set(0, 0.72, -4.2);
      this.checkpointGroup.add(bar);
    }
  }

  public syncState(
    modelId: string,
    eraIndex: number,
    era: EraEntry | undefined,
    kind: GroundSceneKind = 'street',
  ): void {
    const safeEra = era ?? FALLBACK_GROUND_ERA;
    const safeEraIdx = Number.isFinite(eraIndex) ? Math.max(0, Math.floor(eraIndex)) : 0;
    this.activeKind = kind;
    this.avenueGroup.visible = kind === 'street';
    this.specialGroup.visible = kind !== 'street';

    const tier = computeGroundInfraTier(safeEra);
    const sig = `${kind}-${modelId}-${safeEraIdx}-T${tier}-${Boolean(safeEra.wall)}-${safeEra.status}`;
    if (sig !== this.currentSignature) {
      this.currentSignature = sig;
      if (kind === 'street') {
        this.rebuildSkyline(modelId, safeEraIdx, safeEra);
      } else {
        this.rebuildSpecialScene(kind, modelId, safeEra);
      }
    }
  }

  public update(
    delta: number,
    elapsed: number,
    era: EraEntry | undefined,
    aspect: number,
    speedMult = 1,
    shotProgress: number | null = null,
  ): void {
    const safeEra = era ?? FALLBACK_GROUND_ERA;
    const safeDelta = Number.isFinite(delta) ? Math.min(Math.max(delta, 0), 0.05) : 0.016;
    const safeAspect = Number.isFinite(aspect) && aspect > 0.01 ? aspect : 16 / 9;
    delta = safeDelta;

    if (Math.abs(this.camera.aspect - safeAspect) > 0.005) {
      this.camera.aspect = safeAspect;
      this.camera.updateProjectionMatrix();
    }

    this.atmosphere.update(elapsed, safeEra.stab ?? 50);

    const isCrisis = safeEra.status === 'Crisis' || (safeEra.stab ?? 50) < 35;

    if (this.activeKind === 'street') {
      const econFactor = 0.65 + ((safeEra.econ ?? 40) / 100) * 0.85;
      for (const v of this.vehicles) {
        v.z += v.dir * v.speed * econFactor * delta;
        if (v.dir === 1 && v.z > 20) v.z = -20;
        if (v.dir === -1 && v.z < -20) v.z = 20;
        v.group.position.z = v.z;
      }

      for (const p of this.pedestrians) {
        p.z += p.dir * p.speed * delta;
        if (p.dir === 1 && p.z > 16) p.z = -16;
        if (p.dir === -1 && p.z < -16) p.z = 16;
        p.group.position.z = p.z;
        p.group.position.y = 0.16 + Math.abs(Math.sin(elapsed * 6.5 + p.phase)) * 0.035;
      }

      for (const f of this.flares) {
        f.mesh.visible = isCrisis;
        if (!isCrisis) continue;
        const pulse = 0.55 + Math.sin(elapsed * 6.5 + f.phase) * 0.45;
        f.mat.opacity = 0.35 + pulse * 0.45;
        f.mesh.scale.setScalar(0.75 + pulse * 0.65);
      }
    } else {
      // Slow 4.8s staggered reveal: roads -> piers/sheds -> cranes/towers/skyline
      if (this.specialProgress < 1 && delta > 0) {
        this.specialProgress = Math.min(1, this.specialProgress + (delta / 4.8) * speedMult);
      }
      this.stageRoadsGroup.scale.setScalar(THREE.MathUtils.clamp(this.specialProgress / 0.35, 0.05, 1));
      this.stageLowGroup.scale.set(
        1,
        THREE.MathUtils.clamp(staggeredWindow(this.specialProgress, 0.22, 0.65), 0.03, 1.05),
        1,
      );
      this.stageTallGroup.scale.set(
        1,
        THREE.MathUtils.clamp(staggeredWindow(this.specialProgress, 0.48, 1.0), 0.03, 1.05),
        1,
      );

      const econScore = THREE.MathUtils.clamp((safeEra.econ ?? 40) / 100, 0, 1);
      const indScore = THREE.MathUtils.clamp((safeEra.ind ?? 35) / 100, 0, 1);
      const foodScore = THREE.MathUtils.clamp((safeEra.food ?? 45) / 100, 0, 1);
      const tradeScore = (econScore + indScore) * 0.5;

      // Port cargo containers scale dynamically with Economy & Industry
      for (let i = 0; i < this.cargoStackMeshes.length; i++) {
        const box = this.cargoStackMeshes[i];
        const threshold = i / this.cargoStackMeshes.length;
        const show = tradeScore * 1.15 >= threshold;
        box.visible = show;
        if (show) {
          const s = THREE.MathUtils.clamp((tradeScore * 1.2 - threshold) * 4.0, 0.2, 1.0);
          box.scale.set(1, s, 1);
        }
      }

      // Port crane beacons turn on brighter as Economy/Industry rise
      for (let i = 0; i < this.craneBeaconMats.length; i++) {
        const mat = this.craneBeaconMats[i];
        mat.emissiveIntensity = tradeScore >= 0.32 ? 0.8 + tradeScore * 1.8 + Math.sin(elapsed * 4.2 + i) * 0.35 : 0.12;
      }

      // Factory strip windows scale with Industry
      for (const wMat of this.factoryWindowMats) {
        wMat.emissiveIntensity = 0.45 + indScore * 1.6;
      }

      // Delta farmland strips green richness scales smoothly with Food
      if (this.deltaFarmlandMats.length > 0) {
        if (foodScore < 0.42) {
          _swColorA.setHex(0x8a7442);
          _swColorB.setHex(0x7c9a2c);
          _swColorA.lerpColors(_swColorA, _swColorB, foodScore / 0.42);
        } else {
          _swColorA.setHex(0x65a30d);
          _swColorB.setHex(0x16a34a);
          _swColorA.lerpColors(_swColorA, _swColorB, (foodScore - 0.42) / 0.58);
        }
        for (const fMat of this.deltaFarmlandMats) {
          fMat.color.copy(_swColorA);
        }
      }

      // Delta low-poly river bridge appears & illuminates once Economy/Industry cross threshold
      if (this.deltaBridgeGroup) {
        const showBridge = tradeScore >= 0.42;
        this.deltaBridgeGroup.visible = showBridge;
        if (this.deltaBridgeLampMat) {
          this.deltaBridgeLampMat.emissiveIntensity = showBridge && tradeScore >= 0.58 ? 1.5 : 0.15;
        }
      }

      if (this.specialShip) {
        this.specialShip.position.z = -14 + ((elapsed * (1.1 + econScore)) % 28);
      }
      this.tugBoats.forEach((b, idx) => {
        b.position.y = 0.04 + Math.sin(elapsed * 2.2 + idx) * 0.04;
        b.rotation.z = Math.sin(elapsed * 1.8 + idx) * 0.04;
      });
      if (this.lighthouseBeam) {
        this.lighthouseBeam.rotation.y = elapsed * 0.9;
      }
      this.specialCranes.forEach((c, idx) => {
        c.rotation.y = Math.sin(elapsed * 0.6 + idx * 1.5) * 0.45;
      });
      this.specialSmoke.forEach((puff) => {
        const showSmoke = indScore >= 0.25;
        puff.visible = showSmoke;
        if (!showSmoke) return;
        const cyc = ((elapsed * (0.22 + indScore * 0.12) + (puff.userData.phase as number)) % 1 + 1) % 1;
        const baseY = (puff.userData.baseY as number | undefined) ?? 4.4;
        puff.position.y = baseY + cyc * 2.8;
        puff.position.x = (puff.userData.baseX as number) + cyc * 1.1;
        puff.scale.setScalar((0.52 + cyc * 1.15) * (0.65 + indScore * 0.55));
      });
      if (this.pollutionHazeGroup) {
        this.pollutionHazeGroup.position.x = Math.sin(elapsed * 0.35) * 0.8;
      }
      this.specialWorkers.forEach((w) => {
        const cyc = ((elapsed * (w.speed * 0.12) + w.phase) % 1 + 1) % 1;
        const pos = w.dir === 1 ? THREE.MathUtils.lerp(w.min, w.max, cyc) : THREE.MathUtils.lerp(w.max, w.min, cyc);
        w.mesh.position[w.axis] = pos;
        w.mesh.position.y = 0.02 + Math.abs(Math.sin(elapsed * 7 + w.phase)) * 0.03;
      });
      this.specialTrucks.forEach((tr) => {
        const cyc = ((elapsed * (tr.speed * 0.08) + tr.phase) % 1 + 1) % 1;
        const pos = tr.dir === 1 ? THREE.MathUtils.lerp(tr.min, tr.max, cyc) : THREE.MathUtils.lerp(tr.max, tr.min, cyc);
        tr.mesh.position[tr.axis] = pos;
      });
      this.waterRipples.forEach((rp) => {
        const cyc = ((elapsed * 0.55 + rp.phase) % 1 + 1) % 1;
        const s = 0.6 + cyc * 2.2;
        rp.mesh.scale.set(s, s, 1);
        rp.mat.opacity = (1 - cyc) * 0.6;
      });
    }

    const hasShotClock = shotProgress !== null && Number.isFinite(shotProgress);
    const clampedP = hasShotClock ? THREE.MathUtils.clamp(shotProgress!, 0, 1) : 0;
    const shotMono = hasShotClock ? 0.45 * (1 - Math.pow(1 - clampedP, 2)) + 0.55 * clampedP : 0;

    this.camPosDesired.set(
      2.1 + (hasShotClock ? 0.35 * Math.sin(shotMono * Math.PI * 0.45) : 0) + Math.sin(elapsed * 0.34) * 0.45,
      2.45 - (hasShotClock ? 0.14 * shotMono : 0) + Math.cos(elapsed * 0.26) * 0.12,
      10.8 - (hasShotClock ? 0.72 * shotMono : -Math.sin(elapsed * 0.2) * 0.65),
    );
    const camAlpha = delta > 0 ? 1 - Math.exp(-5.0 * delta) : 1;
    this.camPosCurrent.lerp(this.camPosDesired, camAlpha);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(-0.2, 1.38, -3.5);
  }

  public dispose(): void {
    this.atmosphere.dispose();
    this.facadeTextures.forEach((t) => t.dispose());
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) mesh.material.forEach((m) => m.dispose());
        else mesh.material?.dispose();
      }
    });
  }
}
