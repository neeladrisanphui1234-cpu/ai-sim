import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  CameraFocus,
  ClashDomain,
  ClashSpec,
  EraEntry,
  LightingPreset,
  LineupMetric,
  ModelLane,
  RegionStatesSpec,
  SharedWorldData,
  StageMode,
  WorldConfig,
  WorldConfigHotspot,
  WorldConflictEvent,
  WorldStyleMode,
  computeFinalAverage,
  normalizeWorldConfig,
} from '../types/episode';
import {
  buildLeaderFigure,
  createRegionLabelTexture,
  createShapeFromXZ,
  drawCalloutTexture,
} from './bengalGeo';
import { FrontierBorderStatus, RegionConfig, WEST_BENGAL_REGION } from '../regions';
import { GroundSceneKind, StreetWorld } from './StreetWorld';
import { OfficesWorld } from './OfficesWorld';
import { SharedWorldInspection, SharedWorldStage } from './SharedWorldStage';
import { BENGAL_WORLD_CONFIG } from '../data/worldPresets';
import { AtmosphereDome, createAtmosphereDome } from './atmosphereShader';
import { AsianTheaterLayer } from './AsianTheater';
import { MiniBattleLayer } from './MiniBattleLayer';

// Pre-allocated math helpers (zero GC inside animation loop)
const _v2 = new THREE.Vector2();
const _v3A = new THREE.Vector3();
const _v3B = new THREE.Vector3();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();

interface SmokePuff {
  mesh: THREE.Mesh;
  origin: THREE.Vector3;
  phase: number;
  speed: number;
  driftX: number;
  driftZ: number;
}

interface BargeActor {
  group: THREE.Group;
  t: number;
  speed: number;
  direction: number;
}

interface FiberPulse {
  mesh: THREE.Mesh;
  phase: number;
  speed: number;
}

interface SlabController {
  id: string;
  shortLabel: string;
  accentHex: number;
  accentCss: string;
  root: THREE.Group;
  landMat: THREE.MeshStandardMaterial;
  leaderGroup: THREE.Group;
  leaderCoreMat: THREE.MeshStandardMaterial;
  leaderHalo: THREE.Object3D;
  coastGlowMat: THREE.MeshStandardMaterial;
  crisisRimMat: THREE.MeshStandardMaterial;
  crisisBadge: THREE.Group;
  warningHazeMat: THREE.MeshBasicMaterial;
  warningHaze: THREE.Mesh;
  unrestRings: THREE.Mesh[];
  unrestBeacon: THREE.Group;
  unrestLightMat: THREE.MeshStandardMaterial;
  steelMills: THREE.Group[];
  furnaceMats: THREE.MeshStandardMaterial[];
  millWindowMats: THREE.MeshStandardMaterial[];
  techTowers: THREE.Group[];
  techWindowMats: THREE.MeshStandardMaterial[];
  fiberRouteMat: THREE.MeshStandardMaterial;
  fiberPulses: FiberPulse[];
  fiberCurve: THREE.CatmullRomCurve3;
  smokePuffs: SmokePuff[];
  paddyPlots: THREE.Mesh[];
  paddyMat: THREE.MeshStandardMaterial;
  farmlandMat: THREE.MeshStandardMaterial;
  embankments: THREE.Group;
  lanternPoints: THREE.Mesh[];
  portCranes: THREE.Group[];
  craneTurrets: THREE.Object3D[];
  craneBeaconMats: THREE.MeshStandardMaterial[];
  containerStacks: THREE.Group[];
  barges: BargeActor[];
  riverCurve: THREE.CatmullRomCurve3;
  bridgeGroup: THREE.Group;
  bridgeLampMat: THREE.MeshStandardMaterial;
  wallGroup: THREE.Group;
  searchlights: THREE.Group[];
  // Procedural timelapse railways & InstancedMesh city growth
  railLines: Array<{ line: THREE.Line; totalVerts: number; startEra: number }>;
  cityMesh: THREE.InstancedMesh | null;
  citySeeds: Array<{
    x: number;
    z: number;
    w: number;
    d: number;
    targetH: number;
    startEra: number;
    growthRate: number;
  }>;
  // Interactive neighbor border event layer (1947 cutoff, 1971 flow, 1996 Farakka, 2000s freight)
  borderCutoffLine: THREE.Line;
  borderFlowDots: THREE.Mesh[];
  riverSplitMat: THREE.MeshBasicMaterial;
  riverSplitMesh: THREE.Mesh;
  freightPulseMat: THREE.MeshBasicMaterial;
  freightPulseMesh: THREE.Mesh;
  frontierLayers: Array<{
    id: string;
    line: THREE.Line;
    mat: THREE.LineBasicMaterial;
    beaconMat: THREE.MeshBasicMaterial;
    beacons: THREE.Mesh[];
    statusByEra: FrontierBorderStatus[];
  }>;
  calloutSprite: THREE.Sprite;
  calloutCanvas: HTMLCanvasElement;
  calloutTex: THREE.CanvasTexture;
  calloutBaseW: number;
  calloutBaseH: number;
  // Weather & Spotlight Dimming
  slabLight: THREE.PointLight;
  boomLight: THREE.PointLight;
  droughtHaze: THREE.Mesh;
  droughtHazeMat: THREE.MeshBasicMaterial;
  droughtMotes: THREE.Mesh[];
  stormClouds: THREE.Group;
  stormCloudMat: THREE.MeshStandardMaterial;
  rainLines: THREE.LineSegments;
  rainPositions: Float32Array;
  rainMat: THREE.LineBasicMaterial;
  isStormEra: boolean;
  dimFactor: number;
  hoverLift: number;
  hoverScale: number;
  // Smoothed & spring state
  curInd: number;
  curFood: number;
  curEcon: number;
  curStab: number;
  curLit: number;
  curWall: number;
  curCrisis: number;
  tgtInd: number;
  tgtFood: number;
  tgtEcon: number;
  tgtStab: number;
  tgtLit: number;
  tgtWall: number;
  tgtCrisis: number;
  springTimer: number;
  prevInd: number;
  prevEcon: number;
  prevWall: number;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function easeInOutCubic(t: number): number {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function formatShortModelLabel(modelId: string, modelName: string): string {
  if (modelId === 'chatgpt') return 'CHATGPT';
  if (modelId === 'claude') return 'CLAUDE';
  if (modelId === 'grok') return 'GROK';
  if (modelId === 'real') return 'EST.';
  return (modelName || modelId || 'MODEL').toUpperCase();
}

function formatCalloutLabel(shortLabel: string, era: EraEntry): string {
  const avgScore = computeFinalAverage(era).toFixed(1);
  return `${shortLabel} · ${avgScore}`;
}

function createInfiniteStudioTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Deep obsidian-navy war-room studio gradient (#0b1220 center glow -> #05080f edge)
  const grad = ctx.createRadialGradient(512, 512, 24, 512, 512, 512);
  grad.addColorStop(0, '#0b1220');
  grad.addColorStop(0.45, '#070b15');
  grad.addColorStop(1, '#05080f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle concentric radial grid rings
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.055)';
  ctx.lineWidth = 1.25;
  for (let r = 80; r <= 480; r += 65) {
    ctx.beginPath();
    ctx.arc(512, 512, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Subtle radial spokes
  for (let a = 0; a < 16; a++) {
    const rad = (a / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(512 + Math.cos(rad) * 80, 512 + Math.sin(rad) * 80);
    ctx.lineTo(512 + Math.cos(rad) * 500, 512 + Math.sin(rad) * 500);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}


function createTerrainTexture(modelId: string, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  if (modelId === 'chatgpt') {
    // Bright teal-green delta
    grad.addColorStop(0, '#1f8a70');
    grad.addColorStop(0.55, '#196f5e');
    grad.addColorStop(1, '#124e47');
  } else if (modelId === 'claude') {
    // Warm golden-green farmland
    grad.addColorStop(0, '#739337');
    grad.addColorStop(0.55, '#557834');
    grad.addColorStop(1, '#395a2b');
  } else if (modelId === 'real') {
    // Muted stone / archival sepia slate terrain (Real History Benchmark)
    grad.addColorStop(0, '#78716c');
    grad.addColorStop(0.55, '#57534e');
    grad.addColorStop(1, '#44403c');
  } else {
    // Darker smoky industrial slate terrain (Grok)
    grad.addColorStop(0, '#3a424d');
    grad.addColorStop(0.55, '#2b323b');
    grad.addColorStop(1, '#1f252d');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 65; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 16 + Math.random() * 38;
    ctx.fillStyle =
      modelId === 'real'
        ? i % 2 === 0
          ? 'rgba(214, 211, 209, 0.08)'
          : 'rgba(28, 25, 23, 0.14)'
        : modelId === 'grok'
          ? i % 2 === 0
            ? 'rgba(148, 163, 184, 0.08)'
            : 'rgba(15, 23, 42, 0.14)'
          : i % 2 === 0
            ? 'rgba(190, 242, 100, 0.12)'
            : 'rgba(15, 45, 28, 0.14)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 2400; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.32, 0.32);
  tex.anisotropy = maxAniso;
  return tex;
}

function createParticleSprite(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255, 248, 230, 1)');
  grad.addColorStop(0.4, 'rgba(255, 244, 214, 0.45)');
  grad.addColorStop(1, 'rgba(255, 244, 214, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 28, 128, 128, 126);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSteelMill(
  scaleFactor: number,
  chimneyScale: number,
  modelId: string,
  furnaceMatsOut: THREE.MeshStandardMaterial[],
  windowMatsOut: THREE.MeshStandardMaterial[],
): THREE.Group {
  const g = new THREE.Group();
  const wallColor =
    modelId === 'chatgpt'
      ? 0xdbeafe
      : modelId === 'claude'
        ? 0x9a3412
        : modelId === 'real'
          ? 0x78716c
          : 0x1e2430;
  const trimColor =
    modelId === 'chatgpt'
      ? 0x1e3a8a
      : modelId === 'claude'
        ? 0x7c2d12
        : modelId === 'real'
          ? 0x292524
          : 0x94a3b8;
  const stripHex =
    modelId === 'chatgpt'
      ? 0x38bdf8
      : modelId === 'claude'
        ? 0xf59e0b
        : modelId === 'real'
          ? 0xd97706
          : 0xef4444;

  const brickMat = new THREE.MeshStandardMaterial({
    color: wallColor,
    roughness: modelId === 'chatgpt' || modelId === 'grok' ? 0.42 : 0.82,
    metalness: modelId === 'chatgpt' ? 0.35 : modelId === 'grok' ? 0.62 : 0.14,
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.38,
    metalness: modelId === 'grok' ? 0.8 : 0.45,
  });
  const furnaceMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.8 });
  const coreMat = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xf97316,
    emissiveIntensity: 1.5,
    roughness: 0.25,
    metalness: 0.1,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: stripHex,
    emissive: stripHex,
    emissiveIntensity: 1.15,
    roughness: 0.22,
    metalness: 0.35,
  });
  furnaceMatsOut.push(coreMat);
  windowMatsOut.push(winMat);

  // Multi-bay sawtooth factory hall (zero bare boxes)
  const bays = 3;
  const bayW = 0.165;
  const totalW = bays * bayW;
  const startX = -totalW / 2;
  const wallH = 0.24;
  const peakH = 0.345;
  const depth = 0.34;

  const sawShape = new THREE.Shape();
  sawShape.moveTo(startX, 0);
  sawShape.lineTo(startX, wallH);
  for (let b = 0; b < bays; b++) {
    const x0 = startX + b * bayW;
    sawShape.lineTo(x0 + bayW * 0.28, peakH);
    sawShape.lineTo(x0 + bayW, wallH);
  }
  sawShape.lineTo(startX + totalW, 0);
  sawShape.closePath();

  const hallGeo = new THREE.ExtrudeGeometry(sawShape, { depth, bevelEnabled: false });
  hallGeo.translate(0, 0, -depth / 2);
  const hall = new THREE.Mesh(hallGeo, brickMat);
  hall.castShadow = true;
  hall.receiveShadow = true;
  g.add(hall);

  for (let b = 0; b < bays; b++) {
    const x0 = startX + b * bayW;
    const xPeak = x0 + bayW * 0.28;
    const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, depth + 0.02), roofMat);
    ridge.position.set(xPeak, peakH + 0.004, 0);
    g.add(ridge);

    const skylight = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.052, depth * 0.82), winMat);
    skylight.position.set((x0 + xPeak) * 0.5, wallH + 0.052, 0);
    skylight.rotation.z = -0.32;
    g.add(skylight);

    const pilaster = new THREE.Mesh(new THREE.BoxGeometry(0.02, wallH + 0.01, depth + 0.018), roofMat);
    pilaster.position.set(x0, wallH / 2, 0);
    g.add(pilaster);
  }

  // Glowing horizontal strip windows across front facade
  const frontStrip = new THREE.Mesh(new THREE.BoxGeometry(totalW * 0.88, 0.032, 0.015), winMat);
  frontStrip.position.set(0, wallH * 0.56, depth / 2 + 0.006);
  g.add(frontStrip);

  if (modelId === 'chatgpt') {
    const solarDeck = new THREE.Mesh(new THREE.BoxGeometry(totalW * 0.68, 0.014, depth * 0.45), winMat);
    solarDeck.position.set(0, peakH + 0.02, 0);
    solarDeck.rotation.x = 0.16;
    g.add(solarDeck);
  } else if (modelId === 'grok') {
    const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, totalW + 0.06, 8), roofMat);
    conduit.rotation.z = Math.PI / 2;
    conduit.position.set(0, wallH * 0.84, depth / 2 + 0.022);
    g.add(conduit);
  }

  const furnace = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.108, 0.32, 10), furnaceMat);
  furnace.position.set(-0.16, 0.16, 0.2);
  furnace.castShadow = true;
  g.add(furnace);

  const coreSphere = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 8), coreMat);
  coreSphere.position.set(-0.16, 0.32, 0.2);
  g.add(coreSphere);

  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 6, 12), coreMat);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.set(-0.16, 0.22, 0.2);
  g.add(glowRing);

  // Twin smokestacks with contrasting hazard bands
  const hazardOrange = new THREE.MeshStandardMaterial({
    color: 0xf97316,
    emissive: 0xea580c,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });
  const hazardWhite = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });

  for (let s = 0; s < 2; s++) {
    const h = (0.56 + s * 0.13) * chimneyScale;
    const sx = 0.13 + s * 0.11;
    const sz = -0.09 + s * 0.07;
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.054, h, 10), furnaceMat);
    stack.position.set(sx, h / 2, sz);
    stack.castShadow = true;
    g.add(stack);

    const hBand1 = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, h * 0.085, 10), hazardOrange);
    hBand1.position.set(sx, h * 0.87, sz);
    g.add(hBand1);

    const hBand2 = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.04, h * 0.075, 10), hazardWhite);
    hBand2.position.set(sx, h * 0.77, sz);
    g.add(hBand2);

    const hBand3 = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.042, h * 0.075, 10), hazardOrange);
    hBand3.position.set(sx, h * 0.67, sz);
    g.add(hBand3);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.008, 6, 10), roofMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(sx, h, sz);
    g.add(rim);
  }

  g.scale.setScalar(scaleFactor);
  return g;
}

function buildTechTower(
  height: number,
  accentHex: number,
  isSoftwareGl: boolean,
  windowMatsOut: THREE.MeshStandardMaterial[],
): THREE.Group {
  const g = new THREE.Group();
  const podiumMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe0f2fe,
    roughness: 0.08,
    metalness: 0.15,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    transparent: true,
    opacity: isSoftwareGl ? 0.72 : 0.86,
  });
  const winMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.4,
  });
  windowMatsOut.push(winMat);

  const podium = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.12, 0.3), podiumMat);
  podium.position.y = 0.06;
  podium.castShadow = true;
  g.add(podium);

  const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.22, height, 0.22), glassMat);
  shaft.position.y = 0.12 + height / 2;
  shaft.castShadow = true;
  g.add(shaft);

  const crown = new THREE.Mesh(new THREE.BoxGeometry(0.15, height * 0.25, 0.15), glassMat);
  crown.position.y = 0.12 + height + (height * 0.25) / 2;
  crown.castShadow = true;
  g.add(crown);

  for (let i = 1; i <= 3; i++) {
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.025, 0.235), winMat);
    band.position.y = 0.12 + (height * i) / 3.5;
    g.add(band);
  }

  const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.015, 0.22, 6), podiumMat);
  spire.position.y = 0.12 + height * 1.25 + 0.11;
  g.add(spire);

  return g;
}

function buildPortCrane(
  modelId: string,
  beaconMatsOut: THREE.MeshStandardMaterial[],
): { crane: THREE.Group; turret: THREE.Object3D } {
  const crane = new THREE.Group();
  const craneColor =
    modelId === 'chatgpt'
      ? 0x0284c7
      : modelId === 'claude'
        ? 0xf59e0b
        : modelId === 'real'
          ? 0x64748b
          : 0xdc2626;
  const frameMat = new THREE.MeshStandardMaterial({ color: craneColor, roughness: 0.38, metalness: 0.52 });
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.35, metalness: 0.8 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.8,
    roughness: 0.2,
  });
  beaconMatsOut.push(beaconMat);

  const legGeo = new THREE.BoxGeometry(0.028, 0.3, 0.028);
  for (const lx of [-0.068, 0.068]) {
    for (const lz of [-0.068, 0.068]) {
      const leg = new THREE.Mesh(legGeo, frameMat);
      leg.position.set(lx, 0.15, lz);
      leg.castShadow = true;
      crane.add(leg);
    }
    // Cross-strut brace on portal legs
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.18, 0.015), darkMetal);
    brace.position.set(lx, 0.16, 0);
    brace.rotation.x = 0.55;
    crane.add(brace);
  }

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.04, 0.19), darkMetal);
  deck.position.y = 0.3;
  crane.add(deck);

  const turret = new THREE.Group();
  turret.position.y = 0.33;

  const cab = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.09, 0.125), frameMat);
  cab.position.set(0, 0.045, -0.02);
  cab.castShadow = true;
  turret.add(cab);

  const boom = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.034, 0.44), frameMat);
  boom.position.set(0, 0.135, 0.14);
  boom.rotation.x = -0.26;
  boom.castShadow = true;
  turret.add(boom);

  const stay = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, 0.28), darkMetal);
  stay.position.set(0, 0.165, 0.09);
  stay.rotation.x = 0.14;
  turret.add(stay);

  const weight = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.075, 0.09), darkMetal);
  weight.position.set(0, 0.075, -0.12);
  turret.add(weight);

  for (const cx of [-0.014, 0.014]) {
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.2, 4), darkMetal);
    cable.position.set(cx, 0.08, 0.32);
    turret.add(cable);
  }
  const spreader = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.016, 0.035), frameMat);
  spreader.position.set(0, -0.02, 0.32);
  turret.add(spreader);

  const beaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), beaconMat);
  beaconBulb.position.set(0, 0.14, -0.03);
  turret.add(beaconBulb);

  crane.add(turret);
  return { crane, turret };
}

function buildContainerStack(modelId: string): THREE.Group {
  const g = new THREE.Group();
  const leadAccent =
    modelId === 'chatgpt'
      ? 0x38bdf8
      : modelId === 'claude'
        ? 0xf59e0b
        : modelId === 'real'
          ? 0x94a3b8
          : 0xef4444;
  const colors = [leadAccent, 0x0284c7, 0xd97706, 0x059669, 0xdc2626];
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const mat = new THREE.MeshStandardMaterial({
        color: colors[(row * 3 + col) % colors.length],
        roughness: 0.45,
        metalness: 0.35,
      });
      const box = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.055, 0.19), mat);
      box.position.set((col - 1) * 0.105, 0.028 + row * 0.058, 0);
      box.castShadow = true;
      g.add(box);
    }
  }
  return g;
}

function buildCargoBarge(accentHex: number): THREE.Group {
  const g = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48, metalness: 0.45 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.15 });
  const cargoMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.38, metalness: 0.35 });
  const cargoAltMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.28 });

  const keel = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.02, 0.28), bootMat);
  keel.position.y = 0.01;
  g.add(keel);

  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, 0.28), hullMat);
  hull.position.y = 0.032;
  hull.castShadow = true;
  g.add(hull);

  const bow = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.095, 4), hullMat);
  bow.rotation.x = Math.PI / 2;
  bow.rotation.z = Math.PI / 4;
  bow.position.set(0, 0.03, 0.18);
  g.add(bow);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.062, 0.072), deckMat);
  cabin.position.set(0, 0.078, -0.085);
  g.add(cabin);

  const funnel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.045, 6), cargoMat);
  funnel.position.set(0, 0.125, -0.1);
  g.add(funnel);

  const cargo1 = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.044, 0.08), cargoMat);
  cargo1.position.set(0, 0.07, 0.015);
  g.add(cargo1);

  const cargo2 = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.038, 0.072), cargoAltMat);
  cargo2.position.set(0, 0.068, 0.1);
  g.add(cargo2);

  return g;
}

function buildSlabRiverBridge(
  modelId: string,
  lampMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const g = new THREE.Group();
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72, metalness: 0.16 });
  const steelMat = new THREE.MeshStandardMaterial({
    color: modelId === 'chatgpt' ? 0x1e40af : modelId === 'claude' ? 0x7c2d12 : 0x334155,
    roughness: 0.42,
    metalness: 0.68,
  });

  const deck = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.03, 0.13), deckMat);
  deck.position.y = 0.085;
  deck.castShadow = true;
  g.add(deck);

  for (const px of [-0.14, 0.14]) {
    const pier = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.09, 6), deckMat);
    pier.position.set(px, 0.04, 0);
    g.add(pier);
  }

  for (const sz of [-0.058, 0.058]) {
    const topChord = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.015), steelMat);
    topChord.position.set(0, 0.165, sz);
    g.add(topChord);

    for (const ax of [-0.12, 0.12]) {
      const strut = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.09, 0.014), steelMat);
      strut.position.set(ax, 0.125, sz);
      strut.rotation.z = ax < 0 ? -0.42 : 0.42;
      g.add(strut);
    }
  }

  for (const lx of [-0.11, 0.11]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), lampMat);
    lamp.position.set(lx, 0.185, 0);
    g.add(lamp);
  }

  return g;
}

function buildPalmMangroveCluster(dense: boolean): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4c35, roughness: 0.9 });
  const leafPalette = [0x15803d, 0x16a34a, 0x166534];
  const count = dense ? 4 : 3;

  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + 0.3;
    const rad = 0.055 + (i % 2) * 0.04;
    const h = 0.15 + (i % 2) * 0.055;

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.02, h, 5), trunkMat);
    trunk.position.set(Math.cos(ang) * rad, h * 0.5, Math.sin(ang) * rad);
    trunk.rotation.z = (i - 1) * 0.11;
    g.add(trunk);

    const canopyMat = new THREE.MeshStandardMaterial({
      color: leafPalette[i % leafPalette.length],
      roughness: 0.82,
      flatShading: true,
    });
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.11, 5), canopyMat);
    canopy.position.set(Math.cos(ang) * rad, h + 0.035, Math.sin(ang) * rad);
    canopy.castShadow = true;
    g.add(canopy);
  }
  return g;
}

function buildBorderWatchtower(): THREE.Group {
  const g = new THREE.Group();
  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.76, metalness: 0.25 });
  const armorMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.65 });
  const lampMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfacc15,
    emissiveIntensity: 1.6,
    roughness: 0.2,
  });

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.18), concreteMat);
  base.position.y = 0.03;
  g.add(base);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.38, 6), concreteMat);
  shaft.position.y = 0.25;
  shaft.castShadow = true;
  g.add(shaft);

  const gallery = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.09, 0.17), armorMat);
  gallery.position.y = 0.48;
  gallery.castShadow = true;
  g.add(gallery);

  const roof = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.09, 4), armorMat);
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 0.56;
  g.add(roof);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), lampMat);
  lamp.position.y = 0.62;
  g.add(lamp);

  return g;
}

function buildCrisisBadge(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.7,
    roughness: 0.25,
    metalness: 0.3,
  });
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0xfca5a5,
    emissive: 0xef4444,
    emissiveIntensity: 1.3,
    roughness: 0.3,
  });

  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), mat);
  diamond.scale.set(0.85, 1.35, 0.85);
  g.add(diamond);

  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.02, 8, 24), ringMat);
  halo.rotation.x = Math.PI / 2;
  g.add(halo);

  return g;
}

export class DioramaStage {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private splitCamera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private pmremEnv: THREE.Texture;
  private frameId = 0;
  private clock = new THREE.Clock();
  private disposed = false;
  private contextLost = false;

  private slabs: SlabController[] = [];
  private dustPoints: THREE.Points | null = null;
  private dustPositions: Float32Array | null = null;
  private region: RegionConfig = WEST_BENGAL_REGION;
  private neighborLabelTexes: THREE.CanvasTexture[] = [];

  private streetWorld: StreetWorld;
  private officesWorld: OfficesWorld;
  private sharedWorldStage: SharedWorldStage;
  private atmosphere: AtmosphereDome | null = null;
  private rimLight: THREE.DirectionalLight | null = null;
  private hemiLight: THREE.HemisphereLight | null = null;
  private keyLight: THREE.DirectionalLight | null = null;
  private fillLight: THREE.DirectionalLight | null = null;
  private floorMat: THREE.MeshStandardMaterial | null = null;
  private starsPoints: THREE.Points | null = null;
  private lightingPreset: LightingPreset = 'dark';
  private lineupMetric: LineupMetric = 'avg';
  private lineupScene: THREE.Scene | null = null;
  private lineupCamera: THREE.PerspectiveCamera | null = null;
  private lineupCamCurrent = new THREE.Vector3(0, 4.18, 13.65);
  private lineupFloorMat: THREE.MeshStandardMaterial | null = null;
  private lineupColumns: {
    id: string;
    name: string;
    color: string;
    bar: THREE.Mesh;
    cap: THREE.Mesh;
    labelCanvas: HTMLCanvasElement;
    labelTex: THREE.CanvasTexture;
    labelSprite: THREE.Sprite;
    curHeight: number;
    tgtHeight: number;
    lastValueKey: string;
  }[] = [];
  private stageMode: StageMode = 'map';
  private streetModelId = 'chatgpt';
  private streetEraIndex = 0;
  private eraProgress = 1;
  private _cityDummy = new THREE.Object3D();
  private currentModels: ModelLane[];
  private speedMult = 1;
  private lowestStability = 50;

  private disposableGeometries: THREE.BufferGeometry[] = [];
  private disposableMaterials: THREE.Material[] = [];
  private disposableTextures: THREE.Texture[] = [];

  private focus: CameraFocus = 'all';
  private spotlightOverride: string | null = null;
  private currentEraLabel = WEST_BENGAL_REGION.geo.sceneLabels.firstEraFallback;
  private userControlling = false;
  // 3D Horizon Timeline Arch (1947–2026 anchored cleanly behind slabs)
  private horizonArchGroup: THREE.Group | null = null;
  private horizonProgressArc: THREE.Mesh | null = null;
  private horizonProgressMat: THREE.MeshStandardMaterial | null = null;
  private horizonProgressTotalIndices = 0;
  private horizonBead: THREE.Mesh | null = null;
  private horizonBeadMat: THREE.MeshStandardMaterial | null = null;
  private horizonBeadHalo: THREE.Sprite | null = null;
  private horizonBeadRing: THREE.Mesh | null = null;
  private horizonPlayheadT = 0;
  private horizonArchEraCount = 8;
  private horizonTickMats: THREE.MeshStandardMaterial[] = [];
  private horizonEraPillPlanes: Array<{
    canvas: HTMLCanvasElement;
    tex: THREE.CanvasTexture;
    mat: THREE.MeshBasicMaterial;
    mesh: THREE.Mesh;
    lastKey: string;
  }> = [];
  private knownEraLabels: string[] = [];
  // Asian Theater 3D map, Miniature 3D Battles, Single-Faction Isolation, Swooping Drone Camera & Shake
  private asianTheater: AsianTheaterLayer;
  private miniBattle: MiniBattleLayer;
  private isolatedFactionId: string | null = null;
  private activeRegionStates: RegionStatesSpec | null = null;
  private activeClashSpec: ClashSpec | null = null;
  private activeClashDomain: ClashDomain = 'land';
  private shotElapsedSec = 0;
  private shotDurationSec = 4;
  private droneFocalWorldXZ: [number, number] | null = null;
  private droneCamEaseOutCubic = false;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private _shakeOffset = new THREE.Vector3();
  // Reusable vectors for zero-allocation callout collision resolver
  private _calloutProj = new THREE.Vector3();
  private _calloutEdge = new THREE.Vector3();
  private _calloutRight = new THREE.Vector3();
  private _calloutUp = new THREE.Vector3();
  // Hero camera ~30% closer at ~28 degree pitch + cubic transition tracking
  private camPosStart = new THREE.Vector3(0, 7.6, 13.8);
  private camTargetStart = new THREE.Vector3(0.22, 0.25, 0.05);
  private camPosCurrent = new THREE.Vector3(0, 7.6, 13.8);
  private camTargetCurrent = new THREE.Vector3(0.22, 0.25, 0.05);
  private camPosTarget = new THREE.Vector3(0, 7.6, 13.8);
  private camTargetTarget = new THREE.Vector3(0.22, 0.25, 0.05);
  private camTransitionT = 1;
  private camTransitionDuration = 0.38;
  private coldOpenActive = false;
  private coldOpenCamFocus: CameraFocus | null = null;
  private coldOpenPushZSpeed = 0;
  private coldOpenPushYSpeed = 0;
  private horizonRewindActive = false;
  private horizonRewindStartT = 0;
  private horizonRewindElapsed = 0;
  private horizonRewindDuration = 1.6;
  private shotProgress: number | null = null;
  private renderPaused = false;
  private onPostRenderProjection:
    | ((
        projectPct: (px: number, py: number, liftY?: number) => { x: number; y: number; visible: boolean },
        clashPoint: { x: number; y: number; visible: boolean } | null,
      ) => void)
    | null = null;
  private _projTmp = new THREE.Vector3();
  private _projClashTmp = new THREE.Vector3();
  private recordingCaptureActive = false;
  private resizeObserver: ResizeObserver | null = null;
  private hideLineupLabels = false;
  private lineupScoreOverrides: Record<string, number> | null = null;
  private mapEventFocusActive = false;
  private mapEventFocusHint: CameraFocus | null = null;
  private hideHorizonArchOverride = false;
  private pendingStageMode: StageMode | null = null;
  private transitionCanvas: HTMLCanvasElement;
  private transitionCtx: CanvasRenderingContext2D | null = null;
  private transitionClearTimerId: number | null = null;

  private raycaster = new THREE.Raycaster();
  private pointerDownPos = new THREE.Vector2();
  private onSelectSlab?: (id: CameraFocus) => void;
  private onInspectTerritory?: (info: SharedWorldInspection | null) => void;

  constructor(
    container: HTMLElement,
    models: ModelLane[],
    initialEraIndex: number,
    onSelectSlab?: (id: CameraFocus) => void,
    sharedWorld?: SharedWorldData,
    onInspectTerritory?: (info: SharedWorldInspection | null) => void,
    worldConfig?: WorldConfig,
    region: RegionConfig = WEST_BENGAL_REGION,
  ) {
    this.container = container;
    this.currentModels = models;
    this.region = region;
    this.knownEraLabels = region.eras.map((e) => e.yearRange);
    this.currentEraLabel = region.geo.sceneLabels.firstEraFallback;
    this.onSelectSlab = onSelectSlab;
    this.onInspectTerritory = onInspectTerritory;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setClearColor(0x05080f, 1);

    const rect = container.getBoundingClientRect();
    const width = Math.max(rect.width || container.clientWidth || 1280, 320);
    const height = Math.max(rect.height || container.clientHeight || 720, 240);
    this.renderer.setSize(width, height);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    this.transitionCanvas = document.createElement('canvas');
    this.transitionCanvas.width = Math.round(width);
    this.transitionCanvas.height = Math.round(height);
    this.transitionCanvas.style.position = 'absolute';
    this.transitionCanvas.style.inset = '0';
    this.transitionCanvas.style.width = '100%';
    this.transitionCanvas.style.height = '100%';
    this.transitionCanvas.style.pointerEvents = 'none';
    this.transitionCanvas.style.opacity = '0';
    this.transitionCanvas.style.zIndex = '1';
    this.transitionCanvas.setAttribute('aria-hidden', 'true');
    this.transitionCtx = this.transitionCanvas.getContext('2d');
    container.appendChild(this.transitionCanvas);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x05080f);
    this.scene.fog = new THREE.FogExp2(0x05080f, 0.0145);

    this.asianTheater = new AsianTheaterLayer();
    this.scene.add(this.asianTheater.root);
    this.miniBattle = new MiniBattleLayer();
    this.scene.add(this.miniBattle.root);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.pmremEnv = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = this.pmremEnv;
    this.streetWorld = new StreetWorld(width / height);
    this.streetWorld.scene.environment = this.pmremEnv;
    this.officesWorld = new OfficesWorld(models);
    const resolvedWorld = normalizeWorldConfig(worldConfig, sharedWorld) ?? BENGAL_WORLD_CONFIG;
    this.sharedWorldStage = new SharedWorldStage(resolvedWorld, width / height);
    this.sharedWorldStage.scene.environment = this.pmremEnv;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(35, width / height, 0.2, 180);
    this.camera.position.copy(this.camPosCurrent);

    this.splitCamera = new THREE.PerspectiveCamera(34, width / 3 / height, 0.2, 180);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.maxPolarAngle = Math.PI / 2.12;
    this.controls.minPolarAngle = 0.25;
    this.controls.minDistance = 5.0;
    this.controls.maxDistance = 26;
    this.controls.target.copy(this.camTargetCurrent);
    this.controls.addEventListener('start', () => {
      this.userControlling = true;
    });

    this.setupLighting();
    this.buildAtmosphere();
    this.buildInfiniteTabletop();
    this.buildSlabs(models, initialEraIndex);
    this.buildHorizonArch();
    this.buildLineupScene(models, initialEraIndex, width / height);

    const initModel = models[0];
    if (initModel) {
      this.streetModelId = initModel.id;
      this.streetWorld.syncState(initModel.id, initialEraIndex, initModel.eras[initialEraIndex]);
    }

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  private setupLighting(): void {
    // Cool sky / deep obsidian-navy ground war-room studio fill
    const hemi = new THREE.HemisphereLight(0xb8d4f8, 0x05080f, 0.62);
    this.hemiLight = hemi;
    this.scene.add(hemi);

    // Warm DeskIntro tungsten key light (#ffe8c8) with crisp shadows across slabs
    const key = new THREE.DirectionalLight(0xffe8c8, 2.65);
    key.position.set(10, 17, 11);
    key.castShadow = !this.isSoftwareGl;
    key.shadow.mapSize.width = 1024;
    key.shadow.mapSize.height = 1024;
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 48;
    key.shadow.camera.left = -16.5;
    key.shadow.camera.right = 16.5;
    key.shadow.camera.top = 10.5;
    key.shadow.camera.bottom = -10.5;
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 4.0;
    this.keyLight = key;
    this.scene.add(key);

    // Crisp cool rim light (#60a5fa), shifts warm-red during stability crisis
    const rim = new THREE.DirectionalLight(0x60a5fa, 1.48);
    rim.position.set(-12, 9, -14);
    this.rimLight = rim;
    this.scene.add(rim);

    // Subtle warm bounce fill
    const fill = new THREE.DirectionalLight(0xfef3c7, 0.36);
    fill.position.set(-9, 6, 9);
    this.fillLight = fill;
    this.scene.add(fill);
  }

  private buildAtmosphere(): void {
    // Procedural GLSL horizon fog & mood-graded sky dome
    this.atmosphere = createAtmosphereDome(95, 'studio');
    this.scene.add(this.atmosphere.mesh);

    // Distant twilight stars
    const starCount = 200;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 64 + Math.random() * 20;
      starPos[i * 3] = Math.cos(theta) * Math.sin(phi) * r;
      starPos[i * 3 + 1] = Math.cos(phi) * r * 0.65 + 4;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.sin(phi) * r - 12;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xcbd5e1,
      size: 0.18,
      transparent: true,
      opacity: 0.52,
      sizeAttenuation: true,
      fog: false,
      depthWrite: false,
    });
    this.disposableGeometries.push(starGeo);
    this.disposableMaterials.push(starMat);
    const stars = new THREE.Points(starGeo, starMat);
    this.starsPoints = stars;
    this.scene.add(stars);

    // Gentle floating studio dust particles
    const dustCount = 110;
    const dustPos = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 24;
      dustPos[i * 3 + 1] = 0.25 + Math.random() * 6.5;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 12;
    }
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
    const sprite = createParticleSprite();
    this.disposableTextures.push(sprite);
    const dustMat = new THREE.PointsMaterial({
      map: sprite,
      color: 0xfef3c7,
      size: 0.13,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.disposableGeometries.push(dustGeo);
    this.disposableMaterials.push(dustMat);
    this.dustPositions = dustPos;
    this.dustPoints = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dustPoints);
  }

  private buildInfiniteTabletop(): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const studioTex = createInfiniteStudioTexture(maxAniso);
    this.disposableTextures.push(studioTex);

    // Matte-darkened studio surface eliminating grey glare
    const floorGeo = new THREE.CircleGeometry(120, 64);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      map: studioTex,
      color: 0xffffff,
      roughness: 0.9,
      metalness: 0.06,
    });
    this.floorMat = floorMat;
    this.disposableGeometries.push(floorGeo);
    this.disposableMaterials.push(floorMat);

    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.position.set(0, -0.38, 0);
    floor.receiveShadow = true;
    this.scene.add(floor);
  }

  private drawLineupLabel(
    canvas: HTMLCanvasElement,
    label: string,
    valueStr: string,
    accentHex: string,
  ): void {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const isDay = this.lightingPreset === 'daylight';
    ctx.fillStyle = isDay ? 'rgba(255, 255, 255, 0.94)' : 'rgba(9, 14, 24, 0.94)';
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.roundRect(10, 10, w - 20, h - 20, 14);
    ctx.fill();
    ctx.stroke();

    if (!isDay) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(24, 12);
      ctx.lineTo(w - 24, 12);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isDay ? '#0f172a' : '#f8fafc';
    ctx.font = '800 50px "JetBrains Mono", monospace';
    ctx.fillText(valueStr, w / 2, h * 0.42);

    ctx.fillStyle = isDay ? '#334155' : '#94a3b8';
    ctx.font = '700 22px "JetBrains Mono", monospace';
    ctx.fillText(label, w / 2, h * 0.74);
  }

  private disposeLineupScene(): void {
    if (!this.lineupScene) {
      this.lineupColumns = [];
      return;
    }
    this.lineupScene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
        const r = obj as THREE.Mesh | THREE.Line;
        r.geometry?.dispose();
        if (Array.isArray(r.material)) {
          r.material.forEach((m) => m.dispose());
        } else {
          r.material?.dispose();
        }
      } else if ((obj as THREE.Sprite).isSprite) {
        const spr = obj as THREE.Sprite;
        (spr.material as THREE.SpriteMaterial).map?.dispose();
        (spr.material as THREE.SpriteMaterial).dispose();
      }
    });
    for (const col of this.lineupColumns) {
      col.labelTex.dispose();
    }
    this.lineupColumns = [];
    this.lineupFloorMat = null;
    this.lineupScene = null;
    this.lineupCamera = null;
  }

  private buildLineupScene(models: ModelLane[], initialEraIdx: number, aspect: number): void {
    this.disposeLineupScene();
    const ls = new THREE.Scene();
    ls.background = new THREE.Color(0x05080f);
    ls.fog = new THREE.FogExp2(0x05080f, 0.024);
    ls.environment = this.pmremEnv;

    const lCam = new THREE.PerspectiveCamera(32, aspect, 0.2, 80);
    lCam.position.set(0, 4.18, 13.65);
    lCam.lookAt(0, 1.85, 0);
    this.lineupCamCurrent.set(0, 4.18, 13.65);

    const hemi = new THREE.HemisphereLight(0xc7ddff, 0x05080f, 0.65);
    ls.add(hemi);
    const key = new THREE.DirectionalLight(0xffe8c8, 2.35);
    key.position.set(7, 13, 10);
    key.castShadow = !this.isSoftwareGl;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.left = -10;
    key.shadow.camera.right = 10;
    key.shadow.camera.top = 10;
    key.shadow.camera.bottom = -4;
    ls.add(key);

    const rim = new THREE.DirectionalLight(0x60a5fa, 1.35);
    rim.position.set(-8, 7, -11);
    ls.add(rim);

    const floorGeo = new THREE.PlaneGeometry(52, 36);
    floorGeo.rotateX(-Math.PI / 2);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0x070b14,
      roughness: 0.36,
      metalness: 0.45,
    });
    const floor = new THREE.Mesh(floorGeo, floorMat);
    floor.receiveShadow = true;
    ls.add(floor);
    this.lineupFloorMat = floorMat;

    const grid = new THREE.GridHelper(30, 30, 0x1e293b, 0x0c1324);
    grid.position.y = 0.005;
    ls.add(grid);

    const count = Math.max(1, models.length);
    const spacing = count >= 4 ? 2.65 : 3.2;
    const startX = -((count - 1) * spacing) / 2;

    this.lineupColumns = models.map((m, idx) => {
      const colColor = new THREE.Color(m.color);
      const x = startX + idx * spacing;

      // Obsidian base plinth + glowing faction collar
      const baseGeo = new THREE.BoxGeometry(1.58, 0.14, 1.58);
      const baseMat = new THREE.MeshStandardMaterial({
        color: 0x0b1220,
        roughness: 0.42,
        metalness: 0.55,
      });
      const base = new THREE.Mesh(baseGeo, baseMat);
      base.position.set(x, 0.07, 0);
      base.receiveShadow = true;
      ls.add(base);

      const collarGeo = new THREE.BoxGeometry(1.42, 0.025, 1.42);
      const collarMat = new THREE.MeshStandardMaterial({
        color: colColor,
        emissive: colColor,
        emissiveIntensity: 1.05,
        roughness: 0.2,
        metalness: 0.3,
      });
      const collar = new THREE.Mesh(collarGeo, collarMat);
      collar.position.set(x, 0.152, 0);
      ls.add(collar);

      // Sleek smoked obsidian/glass monolith core + crisp faction-glowing edge frame
      const barGeo = new THREE.BoxGeometry(1.22, 1, 1.22);
      const barMat = new THREE.MeshPhysicalMaterial({
        color: 0x080d18,
        emissive: colColor,
        emissiveIntensity: 0.18,
        roughness: 0.14,
        metalness: 0.35,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
        transparent: true,
        opacity: 0.92,
      });
      const bar = new THREE.Mesh(barGeo, barMat);
      bar.position.set(x, 0.66, 0);
      bar.castShadow = !this.isSoftwareGl;
      bar.receiveShadow = true;

      const edgeGeo = new THREE.EdgesGeometry(barGeo);
      const edgeMat = new THREE.LineBasicMaterial({
        color: colColor,
        transparent: true,
        opacity: 0.9,
      });
      const edgeLines = new THREE.LineSegments(edgeGeo, edgeMat);
      bar.add(edgeLines);
      ls.add(bar);

      // Luminous beveled monolith cap in faction color
      const capGeo = new THREE.BoxGeometry(1.3, 0.09, 1.3);
      const capMat = new THREE.MeshStandardMaterial({
        color: colColor,
        emissive: colColor,
        emissiveIntensity: 1.15,
        roughness: 0.18,
        metalness: 0.35,
      });
      const cap = new THREE.Mesh(capGeo, capMat);
      cap.position.set(x, 1.2, 0);

      const capRimGeo = new THREE.EdgesGeometry(capGeo);
      const capRimMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.72,
      });
      cap.add(new THREE.LineSegments(capRimGeo, capRimMat));
      ls.add(cap);

      const labelCanvas = document.createElement('canvas');
      labelCanvas.width = 360;
      labelCanvas.height = 148;
      const labelTex = new THREE.CanvasTexture(labelCanvas);
      labelTex.colorSpace = THREE.SRGBColorSpace;
      const spriteMat = new THREE.SpriteMaterial({
        map: labelTex,
        transparent: true,
        depthWrite: false,
      });
      const labelSprite = new THREE.Sprite(spriteMat);
      labelSprite.scale.set(2.15, 0.88, 1);
      labelSprite.position.set(x, 2.0, 0);
      ls.add(labelSprite);

      return {
        id: m.id,
        name: m.name.toUpperCase(),
        color: m.color,
        bar,
        cap,
        labelCanvas,
        labelTex,
        labelSprite,
        curHeight: 1.0,
        tgtHeight: 1.0,
        lastValueKey: '',
      };
    });

    this.lineupScene = ls;
    this.lineupCamera = lCam;
    this.syncLineupTargets(models, initialEraIdx);
  }

  private getLineupMetricValue(era: EraEntry): number {
    switch (this.lineupMetric) {
      case 'econ':
        return era.econ;
      case 'food':
        return era.food;
      case 'ind':
        return era.ind;
      case 'stab':
        return era.stab;
      case 'lit':
        return era.lit;
      default:
        return computeFinalAverage(era);
    }
  }

  private syncLineupTargets(models: ModelLane[], eraIndex: number): void {
    const metricLabel =
      this.lineupMetric === 'avg'
        ? 'AVG'
        : this.lineupMetric === 'econ'
          ? 'ECONOMY'
          : this.lineupMetric === 'food'
            ? 'FOOD'
            : this.lineupMetric === 'ind'
              ? 'INDUSTRY'
              : this.lineupMetric === 'stab'
                ? 'STABILITY'
                : 'LITERACY';

    for (const col of this.lineupColumns) {
      const m = models.find((x) => x.id === col.id);
      if (!m) continue;
      const era = m.eras[Math.min(Math.max(0, eraIndex), Math.max(0, m.eras.length - 1))] ?? m.eras[0];
      if (!era) continue;
      const overrideVal =
        this.lineupScoreOverrides && typeof this.lineupScoreOverrides[col.id] === 'number'
          ? this.lineupScoreOverrides[col.id]
          : null;
      const val = overrideVal !== null ? overrideVal : this.getLineupMetricValue(era);
      col.tgtHeight = Math.max(0.28, (Math.min(100, Math.max(0, val)) / 100) * 5.0);
      const valText =
        overrideVal !== null || this.lineupMetric === 'avg'
          ? val.toFixed(1)
          : `${Math.round(val)}`;
      const key = `${col.name}|${valText}|${metricLabel}|${this.lightingPreset}`;
      if (col.lastValueKey !== key) {
        col.lastValueKey = key;
        this.drawLineupLabel(col.labelCanvas, `${col.name} · ${metricLabel}`, valText, col.color);
        col.labelTex.needsUpdate = true;
      }
      col.labelSprite.visible = !this.hideLineupLabels;
    }
  }

  public setLineupMetric(metric: LineupMetric): void {
    this.lineupMetric = metric;
    this.syncLineupTargets(this.currentModels, this.streetEraIndex);
  }

  public setHideLineupLabels(hide: boolean): void {
    this.hideLineupLabels = hide;
    for (const col of this.lineupColumns) {
      col.labelSprite.visible = !hide;
    }
  }

  public setLineupScoreOverrides(scores: Record<string, number> | null): void {
    this.lineupScoreOverrides = scores;
    this.syncLineupTargets(this.currentModels, this.streetEraIndex);
  }

  public setLightingPreset(preset: LightingPreset): void {
    this.lightingPreset = preset;
    const isDay = preset === 'daylight';

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.setHex(isDay ? 0xdfe7f0 : 0x05080f);
      this.scene.fog.density = isDay ? 0.0085 : 0.0145;
    }
    this.scene.background = new THREE.Color(isDay ? 0xdbe6f2 : 0x05080f);
    this.renderer.setClearColor(isDay ? 0xdbe6f2 : 0x05080f, 1);

    if (this.atmosphere) {
      this.atmosphere.mesh.visible = !isDay;
    }
    if (this.starsPoints) {
      this.starsPoints.visible = !isDay;
    }
    if (this.dustPoints) {
      this.dustPoints.visible = !isDay;
    }
    if (this.hemiLight) {
      this.hemiLight.color.setHex(isDay ? 0xffffff : 0xb8d4f8);
      this.hemiLight.groundColor.setHex(isDay ? 0xd6cfc2 : 0x05080f);
      this.hemiLight.intensity = isDay ? 1.25 : 0.62;
    }
    if (this.keyLight) {
      this.keyLight.color.setHex(isDay ? 0xfff8eb : 0xffe8c8);
      this.keyLight.intensity = isDay ? 2.75 : 2.65;
    }
    if (this.fillLight) {
      this.fillLight.color.setHex(isDay ? 0xe0f2fe : 0xfef3c7);
      this.fillLight.intensity = isDay ? 0.7 : 0.36;
    }
    if (this.floorMat) {
      this.floorMat.color.setHex(isDay ? 0xebe6dc : 0xffffff);
      this.floorMat.roughness = isDay ? 0.96 : 0.9;
    }
    if (this.lineupScene && this.lineupScene.fog instanceof THREE.FogExp2) {
      this.lineupScene.background = new THREE.Color(isDay ? 0xe8edf3 : 0x05080f);
      this.lineupScene.fog.color.setHex(isDay ? 0xe8edf3 : 0x05080f);
    }
    if (this.lineupFloorMat) {
      this.lineupFloorMat.color.setHex(isDay ? 0xf3efe8 : 0x070b14);
    }
    this.syncLineupTargets(this.currentModels, this.streetEraIndex);
  }

  private drawHorizonTickPill(
    canvas: HTMLCanvasElement,
    text: string,
    state: 'past' | 'active' | 'future',
  ): void {
    const ctx = canvas.getContext('2d')!;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    if (!text) return;

    const bg =
      state === 'active'
        ? 'rgba(24, 18, 8, 0.94)'
        : state === 'past'
          ? 'rgba(10, 17, 32, 0.9)'
          : 'rgba(8, 13, 25, 0.78)';
    const border =
      state === 'active'
        ? '#fbbf24'
        : state === 'past'
          ? 'rgba(148, 163, 184, 0.58)'
          : 'rgba(71, 85, 105, 0.45)';
    const fg =
      state === 'active' ? '#fef08a' : state === 'past' ? '#f1f5f9' : '#94a3b8';

    ctx.beginPath();
    ctx.roundRect(4, 4, w - 8, h - 8, (h - 8) / 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = state === 'active' ? 2.5 : 1.5;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.fillStyle = fg;
    ctx.font = `${state === 'active' ? '700' : '600'} 25px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, w / 2, h / 2 + 1, w - 18);
  }

  private getHorizonTickLabels(): string[] {
    const n = Math.max(2, this.currentModels[0]?.eras.length || this.region.eras.length || 8);
    const regionFallbackTicks = this.region.eras.map((e, idx) => {
      const years = e.yearRange.match(/\d{4}/g);
      if (years && years.length > 0) {
        return idx === this.region.eras.length - 1 ? years[years.length - 1] : years[0];
      }
      return `E${idx + 1}`;
    });
    const labels: string[] = [];
    for (let idx = 0; idx < n; idx++) {
      const raw = this.knownEraLabels[idx] || '';
      const clean = raw.replace(/·.*$/, '').trim();
      const years = clean.match(/\d{4}/g);
      if (years && years.length > 0) {
        labels.push(idx === n - 1 ? years[years.length - 1] : years[0]);
      } else if (regionFallbackTicks[idx]) {
        labels.push(regionFallbackTicks[idx]);
      } else {
        labels.push(`E${idx + 1}`);
      }
    }
    return labels;
  }

  private updateHorizonYearLabels(overrideActiveIdx?: number): void {
    const labels = this.getHorizonTickLabels();
    if (this.horizonEraPillPlanes.length !== labels.length) {
      this.rebuildHorizonArch();
      return;
    }
    const highlightedIdx =
      typeof overrideActiveIdx === 'number' ? overrideActiveIdx : this.streetEraIndex;
    for (let i = 0; i < this.horizonEraPillPlanes.length; i++) {
      const plane = this.horizonEraPillPlanes[i];
      const text = labels[i] ?? '';
      const state: 'past' | 'active' | 'future' =
        i === highlightedIdx ? 'active' : i < highlightedIdx ? 'past' : 'future';
      const key = `${text}|${state}`;
      if (plane.lastKey === key) continue;
      plane.lastKey = key;
      this.drawHorizonTickPill(plane.canvas, text, state);
      plane.tex.needsUpdate = true;
      plane.mesh.scale.setScalar(state === 'active' ? 1.12 : 1.0);
    }
  }

  private disposeHorizonArch(): void {
    if (!this.horizonArchGroup) return;
    this.scene.remove(this.horizonArchGroup);
    this.horizonArchGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
        const renderable = obj as THREE.Mesh | THREE.Line;
        renderable.geometry?.dispose();
        if (Array.isArray(renderable.material)) {
          renderable.material.forEach((m) => m.dispose());
        } else {
          renderable.material?.dispose();
        }
      } else if ((obj as THREE.Sprite).isSprite) {
        const spr = obj as THREE.Sprite;
        (spr.material as THREE.SpriteMaterial).map?.dispose();
        (spr.material as THREE.SpriteMaterial).dispose();
      }
    });
    for (const pill of this.horizonEraPillPlanes) {
      pill.tex.dispose();
    }
    this.horizonArchGroup = null;
    this.horizonProgressArc = null;
    this.horizonProgressMat = null;
    this.horizonBead = null;
    this.horizonBeadMat = null;
    this.horizonBeadHalo = null;
    this.horizonBeadRing = null;
    this.horizonTickMats = [];
    this.horizonEraPillPlanes = [];
  }

  private rebuildHorizonArch(): void {
    this.disposeHorizonArch();
    this.buildHorizonArch();
  }

  private buildHorizonArch(): void {
    const group = new THREE.Group();
    const rx = 13.6;
    const ry = 3.15;
    // Anchored cleanly behind all 4 slabs so the full 1947–2026 curve & ticks fit in 16:9
    group.position.set(0, -0.34, -10.8);

    const buildEllipseCurve = (scaleX: number, scaleY: number) => {
      const pts: THREE.Vector3[] = [];
      const segs = 112;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const a = Math.PI * (1 - t); // PI (left) -> 0 (right)
        pts.push(new THREE.Vector3(Math.cos(a) * rx * scaleX, Math.sin(a) * ry * scaleY, 0));
      }
      return new THREE.CatmullRomCurve3(pts);
    };

    // Clean thin structural outer arch track
    const trackGeo = new THREE.TubeGeometry(buildEllipseCurve(1, 1), 112, 0.042, 8, false);
    const trackMat = new THREE.MeshStandardMaterial({
      color: 0x334155,
      emissive: 0x1e293b,
      emissiveIntensity: 0.48,
      roughness: 0.5,
      metalness: 0.65,
      fog: false,
    });
    group.add(new THREE.Mesh(trackGeo, trackMat));

    // Delicate inner hairline rail
    const innerGeo = new THREE.TubeGeometry(buildEllipseCurve(0.968, 0.92), 112, 0.018, 6, false);
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      emissive: 0x334155,
      emissiveIntensity: 0.3,
      roughness: 0.45,
      metalness: 0.7,
      transparent: true,
      opacity: 0.5,
      fog: false,
    });
    group.add(new THREE.Mesh(innerGeo, innerMat));

    // Thin crisp glowing progress arc driven via setDrawRange across 1947–2026
    const progGeo = new THREE.TubeGeometry(buildEllipseCurve(1, 1), 112, 0.062, 8, false);
    const progMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.45,
      roughness: 0.2,
      metalness: 0.6,
      fog: false,
    });
    const progMesh = new THREE.Mesh(progGeo, progMat);
    const totalIndices = progGeo.index ? progGeo.index.count : progGeo.attributes.position.count;
    progGeo.setDrawRange(0, 0);
    group.add(progMesh);

    // Compact base anchor collars
    const baseGeo = new THREE.CylinderGeometry(0.22, 0.32, 0.28, 16);
    const baseMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.65,
      metalness: 0.45,
      fog: false,
    });
    const leftBase = new THREE.Mesh(baseGeo, baseMat);
    leftBase.position.set(-rx, 0.14, 0);
    const rightBase = new THREE.Mesh(baseGeo, baseMat);
    rightBase.position.set(rx, 0.14, 0);
    group.add(leftBase, rightBase);

    // Bright glowing playhead dot + halo + ring synced to the active era
    const beadGeo = new THREE.SphereGeometry(0.16, 16, 16);
    const beadMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfde047,
      emissiveIntensity: 2.3,
      roughness: 0.15,
      metalness: 0.25,
      fog: false,
    });
    const bead = new THREE.Mesh(beadGeo, beadMat);
    bead.position.set(-rx, 0, 0.02);
    group.add(bead);

    const beadRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.25, 0.022, 8, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.85,
        fog: false,
      }),
    );
    beadRing.position.copy(bead.position);
    group.add(beadRing);

    const haloTex = createParticleSprite();
    const beadHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.92,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    beadHalo.scale.set(1.25, 1.25, 1);
    beadHalo.position.copy(bead.position);
    group.add(beadHalo);

    // Compact era tick bars & high-contrast year pills across 1947–2026
    const labels = this.getHorizonTickLabels();
    this.horizonArchEraCount = Math.max(2, labels.length);
    const tickGeo = new THREE.BoxGeometry(0.048, 0.28, 0.05);
    const tickMats: THREE.MeshStandardMaterial[] = [];
    const pillGeo = new THREE.PlaneGeometry(1.12, 0.36);

    const eraPillPlanes = labels.map((labelText, i) => {
      const t = i / (this.horizonArchEraCount - 1);
      const a = Math.PI * (1 - t); // PI (left) -> 0 (right)
      const px = Math.cos(a) * rx;
      const py = Math.sin(a) * ry;
      const nx = Math.cos(a) / rx;
      const ny = Math.sin(a) / ry;
      const nLen = Math.hypot(nx, ny) || 1;
      const ux = nx / nLen;
      const uy = ny / nLen;

      const tickMat = new THREE.MeshStandardMaterial({
        color: 0x94a3b8,
        emissive: 0x334155,
        emissiveIntensity: 0.35,
        roughness: 0.4,
        metalness: 0.65,
        fog: false,
      });
      const tick = new THREE.Mesh(tickGeo, tickMat);
      tick.position.set(px + ux * 0.2, py + uy * 0.2, 0);
      tick.rotation.z = Math.atan2(uy, ux) - Math.PI / 2;
      group.add(tick);
      tickMats.push(tickMat);

      const canvas = document.createElement('canvas');
      canvas.width = 144;
      canvas.height = 48;
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.98,
        fog: false,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(pillGeo, mat);
      const endLiftY = i === 0 || i === this.horizonArchEraCount - 1 ? 0.42 : 0;
      const pillOff = i === 0 || i === this.horizonArchEraCount - 1 ? 0.68 : 0.58;
      mesh.position.set(px + ux * pillOff, py + uy * pillOff + endLiftY, 0.08);
      group.add(mesh);

      return { canvas, tex, mat, mesh, lastKey: '' };
    });

    this.horizonArchGroup = group;
    this.horizonProgressArc = progMesh;
    this.horizonProgressMat = progMat;
    this.horizonProgressTotalIndices = totalIndices;
    this.horizonBead = bead;
    this.horizonBeadMat = beadMat;
    this.horizonBeadHalo = beadHalo;
    this.horizonBeadRing = beadRing;
    this.horizonTickMats = tickMats;
    this.horizonEraPillPlanes = eraPillPlanes;
    this.scene.add(group);
    this.updateHorizonYearLabels();
  }

  private updateHorizonArch(elapsed: number, delta = 0.016): void {
    if (!this.horizonArchGroup || !this.horizonProgressArc || !this.horizonBead) return;
    // Keep horizon arch visible on overview or while rewinding to Turn 0,
    // but hide when zoomed into a single mapEvent hero slab or explicitly suppressed.
    const showArch =
      this.stageMode === 'map' &&
      this.isolatedFactionId === null &&
      !this.mapEventFocusActive &&
      !this.hideHorizonArchOverride &&
      (this.focus === 'all' || this.horizonRewindActive);
    this.horizonArchGroup.visible = showArch;
    if (!showArch) return;

    this.horizonArchGroup.position.x = this.heroCamTarget.x;

    const eraCount = Math.max(2, this.horizonArchEraCount);
    let activeIdx = Math.max(0, Math.min(eraCount - 1, this.streetEraIndex));

    if (this.horizonRewindActive) {
      this.horizonRewindElapsed += Math.max(0, delta);
      const u = THREE.MathUtils.clamp(
        this.horizonRewindElapsed / Math.max(0.2, this.horizonRewindDuration),
        0,
        1,
      );
      this.horizonPlayheadT = THREE.MathUtils.lerp(
        this.horizonRewindStartT,
        0,
        easeInOutCubic(u),
      );
      activeIdx = Math.max(
        0,
        Math.min(eraCount - 1, Math.round(this.horizonPlayheadT * (eraCount - 1))),
      );
      this.updateHorizonYearLabels(activeIdx);
    } else {
      this.updateHorizonYearLabels();
      const intraFrac =
        this.eraProgress < 0.98 && activeIdx < eraCount - 1 ? this.eraProgress * 0.55 : 0;
      const targetT = THREE.MathUtils.clamp((activeIdx + intraFrac) / (eraCount - 1), 0, 1);
      this.horizonPlayheadT =
        delta > 0 ? THREE.MathUtils.damp(this.horizonPlayheadT, targetT, 6.8, delta) : targetT;
    }

    const clamped = THREE.MathUtils.clamp(this.horizonPlayheadT, 0, 1);
    const drawCount = Math.floor((this.horizonProgressTotalIndices * clamped) / 3) * 3;
    this.horizonProgressArc.geometry.setDrawRange(0, Math.max(0, drawCount));

    const angle = Math.PI * (1 - clamped); // PI (left) -> 0 (right)
    const bx = Math.cos(angle) * 13.6;
    const by = Math.sin(angle) * 3.15;
    this.horizonBead.position.set(bx, by, 0.02);
    this.horizonBeadHalo?.position.set(bx, by, 0.02);
    this.horizonBeadRing?.position.set(bx, by, 0.02);

    const pulse = 0.5 + 0.5 * Math.sin(elapsed * (this.horizonRewindActive ? 9.0 : 4.5));
    if (this.horizonProgressMat) {
      this.horizonProgressMat.emissiveIntensity = 1.25 + pulse * 0.45;
    }
    if (this.horizonBeadMat) {
      this.horizonBeadMat.emissiveIntensity = 2.0 + pulse * 0.9;
    }
    this.horizonBead.scale.setScalar(1.0 + pulse * (this.horizonRewindActive ? 0.28 : 0.16));
    if (this.horizonBeadHalo) {
      const hs = (this.horizonRewindActive ? 1.45 : 1.15) + pulse * 0.35;
      this.horizonBeadHalo.scale.set(hs, hs, 1);
    }
    if (this.horizonBeadRing) {
      this.horizonBeadRing.scale.setScalar(0.95 + pulse * 0.2);
    }

    for (let i = 0; i < this.horizonTickMats.length; i++) {
      const tickT = i / (eraCount - 1);
      const isCurrent = i === activeIdx;
      const lit = tickT <= clamped + 0.015;
      const mat = this.horizonTickMats[i];
      if (isCurrent) {
        mat.color.setHex(0xfef08a);
        mat.emissive.setHex(0xf59e0b);
        mat.emissiveIntensity = 1.3 + pulse * 0.45;
      } else if (lit) {
        mat.color.setHex(0xfde68a);
        mat.emissive.setHex(0xd97706);
        mat.emissiveIntensity = 0.75;
      } else {
        mat.color.setHex(0x64748b);
        mat.emissive.setHex(0x1e293b);
        mat.emissiveIntensity = 0.25;
      }
    }
  }

  private clearSlabs(): void {
    for (const slab of this.slabs) {
      this.scene.remove(slab.root);
      slab.root.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
          const renderable = obj as THREE.Mesh | THREE.Line;
          renderable.geometry?.dispose();
          if (Array.isArray(renderable.material)) {
            renderable.material.forEach((m) => m.dispose());
          } else {
            renderable.material?.dispose();
          }
        }
      });
      slab.calloutTex.dispose();
    }
    this.slabs = [];
  }

  public loadEpisode(
    models: ModelLane[],
    initialEraIndex = 0,
    sharedWorld?: SharedWorldData,
    worldConfig?: WorldConfig,
    regionOverride?: RegionConfig,
    eraLabelsOverride?: string[],
  ): void {
    if (regionOverride) {
      this.region = regionOverride;
    }
    if (eraLabelsOverride && eraLabelsOverride.length > 0) {
      this.knownEraLabels = [...eraLabelsOverride];
      this.currentEraLabel = eraLabelsOverride[initialEraIndex] ?? eraLabelsOverride[0];
    } else if (regionOverride) {
      this.knownEraLabels = regionOverride.eras.map((e) => e.yearRange);
      this.currentEraLabel = regionOverride.geo.sceneLabels.firstEraFallback;
    }

    this.currentModels = models;
    this.streetEraIndex = Math.max(0, Math.floor(Number.isFinite(initialEraIndex) ? initialEraIndex : 0));
    this.spotlightOverride = null;
    this.lineupScoreOverrides = null;
    this.clearSlabs();
    this.buildSlabs(models, this.streetEraIndex);
    this.rebuildHorizonArch();
    const rect = this.container.getBoundingClientRect();
    const aspect = Math.max(rect.width || this.container.clientWidth || 1280, 320) / Math.max(rect.height || this.container.clientHeight || 720, 240);
    this.buildLineupScene(models, this.streetEraIndex, aspect);
    this.officesWorld.setModels(models);

    const resolvedWorld = normalizeWorldConfig(worldConfig, sharedWorld) ?? BENGAL_WORLD_CONFIG;
    this.sharedWorldStage.loadWorldConfig(resolvedWorld, this.streetEraIndex);

    const initModel = models[0];
    if (initModel) {
      this.streetModelId = initModel.id;
      const safeEra = initModel.eras[this.streetEraIndex] ?? initModel.eras[0];
      this.streetWorld.syncState(
        initModel.id,
        this.streetEraIndex,
        safeEra,
        this.getGroundKind(this.stageMode),
      );
    }
    this.setFocus('all');
  }

  public setRegion(region: RegionConfig): void {
    if (this.region.id === region.id) return;
    this.region = region;
    this.knownEraLabels = region.eras.map((e) => e.yearRange);
    this.currentEraLabel = region.geo.sceneLabels.firstEraFallback;
    this.rebuildHorizonArch();
    this.clearSlabs();
    this.buildSlabs(this.currentModels, this.streetEraIndex);
  }

  public setShotProgress(progress: number | null): void {
    this.shotProgress =
      progress !== null && Number.isFinite(progress)
        ? Math.max(0, Math.min(1, progress))
        : null;
  }

  public setShotClock(progress: number | null, elapsedSec: number, durationSec: number): void {
    this.setShotProgress(progress);
    this.shotElapsedSec = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
    this.shotDurationSec = Number.isFinite(durationSec) && durationSec > 0 ? durationSec : 4;
  }

  public setRenderPaused(paused: boolean): void {
    if (this.renderPaused === paused) return;
    this.renderPaused = paused;
    if (!paused) {
      // Flush accumulated wall delta so camera/scene doesn't jump on Beat B -> Beat A cut
      this.clock.getDelta();
    }
  }

  public setProjectedOverlayCallback(
    cb:
      | ((
          projectPct: (px: number, py: number, liftY?: number) => { x: number; y: number; visible: boolean },
          clashPoint: { x: number; y: number; visible: boolean } | null,
        ) => void)
      | null,
  ): void {
    this.onPostRenderProjection = cb;
  }

  private emitProjectedOverlay(): void {
    if (!this.onPostRenderProjection) return;
    this.camera.updateMatrixWorld();
    const heroSlab = this.resolveActiveTheaterSlab();
    const slabX = heroSlab ? heroSlab.root.position.x : 0;
    const slabY = heroSlab ? heroSlab.root.position.y : 0;

    const projectPct = (px: number, py: number, liftY = 0.34) => {
      const lx = (Math.max(0, Math.min(100, px)) / 100 - 0.5) * 5.2;
      const lz = (Math.max(0, Math.min(100, py)) / 100 - 0.5) * 5.4;
      this._projTmp.set(slabX + lx, slabY + liftY, lz);
      this._projTmp.project(this.camera);
      return {
        x: ((this._projTmp.x + 1) * 0.5) * 100,
        y: ((1 - this._projTmp.y) * 0.5) * 100,
        visible: this._projTmp.z >= -1 && this._projTmp.z <= 1,
      };
    };

    let clashPoint: { x: number; y: number; visible: boolean } | null = null;
    if (this.miniBattle.getAnchorWorldPos(this._projClashTmp)) {
      this._projClashTmp.project(this.camera);
      clashPoint = {
        x: ((this._projClashTmp.x + 1) * 0.5) * 100,
        y: ((1 - this._projClashTmp.y) * 0.5) * 100,
        visible: this._projClashTmp.z >= -1 && this._projClashTmp.z <= 1,
      };
    }

    this.onPostRenderProjection(projectPct, clashPoint);
  }

  public setIsolatedFaction(factionId: string | null, isLineup: boolean): void {
    const clean =
      !isLineup &&
      factionId &&
      factionId !== 'all' &&
      factionId !== 'split' &&
      this.slabs.some((s) => s.id === factionId)
        ? factionId
        : null;
    this.isolatedFactionId = clean;
    this.applyMapCameraTarget();
    this.syncAsianTheaterAnchor();
  }

  public setRegionStates(states: RegionStatesSpec | null): void {
    this.activeRegionStates = states;
    this.syncAsianTheaterAnchor();
  }

  public setClashBattle(clash: ClashSpec | null, domain: ClashDomain): void {
    this.activeClashSpec = clash;
    this.activeClashDomain = domain;
    const heroSlab = this.resolveActiveTheaterSlab();
    const anchorX = heroSlab ? heroSlab.root.position.x : 0;
    this.miniBattle.setBattle(clash, domain, anchorX);
    this.droneFocalWorldXZ = clash ? this.miniBattle.getFocusWorldXZ() : null;
    this.syncAsianTheaterAnchor();
  }

  public triggerShotCameraSwoop(opts?: { durationSec?: number; droneView?: boolean }): void {
    if (this.stageMode !== 'map' || this.focus === 'split') return;
    if (opts?.durationSec && Number.isFinite(opts.durationSec)) {
      this.shotDurationSec = Math.max(0.5, opts.durationSec);
    }
    this.userControlling = false;
    this.droneCamEaseOutCubic = true;

    const heroSlab = this.resolveActiveTheaterSlab();
    const slabX = heroSlab ? heroSlab.root.position.x : 0;

    if (this.activeClashSpec && this.droneFocalWorldXZ) {
      const [fx, fz] = this.droneFocalWorldXZ;
      const isDrone = Boolean(opts?.droneView ?? this.activeClashSpec.droneView);
      const isWideDomain = this.activeClashDomain === 'orbital' || this.activeClashDomain === 'migration';
      // Start slightly pulled-out wide for theater context, then dive low & close-in over battle
      this.camPosStart.set(fx + 1.4, isWideDomain ? 7.2 : 6.1, fz + (isWideDomain ? 7.2 : 5.6));
      this.camTargetStart.set(fx, 0.22, fz);
      this.camPosTarget.set(
        fx + (isDrone ? 0.55 : 0.9),
        isWideDomain ? 5.1 : isDrone ? 3.25 : 3.85,
        fz + (isWideDomain ? 4.9 : isDrone ? 2.65 : 3.45),
      );
      this.camTargetTarget.set(fx, 0.24, fz);
    } else if (heroSlab && (this.isolatedFactionId || (this.focus !== 'all' && this.focus !== 'split'))) {
      // Pull out slightly then dive smoothly onto active faction's Asian Theater board
      this.camPosStart.set(slabX + 1.85, 6.8, 9.6);
      this.camTargetStart.set(slabX + 0.15, 0.35, 0.05);
      this.camPosTarget.set(slabX + 0.95, 4.95, 7.15);
      this.camTargetTarget.set(slabX + 0.1, 0.38, 0.1);
    } else {
      // Wide multi-board swoop
      this.camPosStart.copy(this.heroCamPos).add(_v3A.set(0, 1.35, 2.2));
      this.camTargetStart.copy(this.heroCamTarget);
      this.camPosTarget.copy(this.heroCamPos);
      this.camTargetTarget.copy(this.heroCamTarget);
    }

    this.camPosCurrent.copy(this.camPosStart);
    this.camTargetCurrent.copy(this.camTargetStart);
    this.camTransitionT = 0;
    this.camTransitionDuration = 0.38;
  }

  public triggerMicroShake(intensity = 1.0): void {
    this.shakeTimer = 0.22;
    this.shakeIntensity = Math.max(0.35, Math.min(1.5, intensity));
  }

  private resolveActiveTheaterSlab(): SlabController | undefined {
    const id =
      this.isolatedFactionId ??
      (this.focus !== 'all' && this.focus !== 'split' ? this.focus : null) ??
      (this.mapEventFocusHint && this.mapEventFocusHint !== 'all' && this.mapEventFocusHint !== 'split'
        ? this.mapEventFocusHint
        : null);
    if (id) {
      return this.slabs.find((s) => s.id === id) ?? this.slabs[0];
    }
    return this.slabs[0];
  }

  private syncAsianTheaterAnchor(): void {
    const isIndia = this.region.id === 'india';
    const heroSlab = this.resolveActiveTheaterSlab();
    const shouldShow =
      isIndia &&
      this.stageMode === 'map' &&
      Boolean(
        this.isolatedFactionId ||
          this.activeClashSpec ||
          this.mapEventFocusActive ||
          (this.activeRegionStates && Object.keys(this.activeRegionStates).length > 0),
      );
    this.asianTheater.setAnchor(heroSlab ? heroSlab.root.position.x : 0, shouldShow);
  }

  public setEraProgress(progress: number): void {
    this.eraProgress = Number.isFinite(progress)
      ? Math.max(0, Math.min(1, progress))
      : 1;
  }

  private buildSlabs(models: ModelLane[], initialEraIndex: number): void {
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    const shadowTex = createContactShadowTexture();
    this.neighborLabelTexes = this.region.geo.neighborShapes.map((n) =>
      createRegionLabelTexture(n.label),
    );
    this.disposableTextures.push(shadowTex, ...this.neighborLabelTexes);

    const isFour = models.length >= 4;
    const spacing = isFour ? 5.85 : 6.9;
    const startX = -((models.length - 1) * spacing) / 2;

    models.forEach((model, idx) => {
      const xPos = startX + idx * spacing;
      const terrainTex = createTerrainTexture(model.id, maxAniso);
      this.disposableTextures.push(terrainTex);

      const ctrl = this.createSingleSlab(model, xPos, terrainTex, shadowTex);
      const safeIdx = Math.max(
        0,
        Math.min(model.eras.length - 1, Number.isFinite(initialEraIndex) ? Math.floor(initialEraIndex) : 0),
      );
      const initialEra = model.eras[safeIdx] || model.eras[0];
      if (initialEra) {
        this.applyEraImmediate(ctrl, initialEra);
      }
      this.slabs.push(ctrl);
      this.scene.add(ctrl.root);
    });

    // Compute exact overview camera framing from Box3 across all slabs so nothing clips in 16:9
    this.updateHeroOverviewCamera();
  }

  private heroCamPos = new THREE.Vector3(0, 8.8, 17.5);
  private heroCamTarget = new THREE.Vector3(0, 0.15, 0.05);

  private computeSlabsBodyBox(): THREE.Box3 {
    const box = new THREE.Box3();
    for (const slab of this.slabs) {
      slab.root.updateMatrixWorld(true);
      const sx = slab.root.position.x;
      // Expand by all physical slab geometry (exclude floating calloutSprite)
      slab.root.traverse((obj) => {
        if (obj === slab.calloutSprite) return;
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (!mesh.visible) return;
          box.expandByObject(mesh);
        }
      });
      // Reserve worst-case late-era building/slab footprint so 4 slabs never clip in late eras
      box.expandByPoint(_v3A.set(sx - 2.35, -0.48, -2.75));
      box.expandByPoint(_v3A.set(sx + 2.55, 2.55, 3.45));
    }
    return box;
  }

  private updateHeroOverviewCamera(snap = true): void {
    if (this.slabs.length === 0) return;
    const box = this.computeSlabsBodyBox();
    if (box.isEmpty()) return;

    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const aspect = Math.max(1.2, this.camera.aspect || 16 / 9);
    const vFov = THREE.MathUtils.degToRad(this.camera.fov);
    const tanHalfV = Math.tan(vFov / 2);
    const tanHalfH = tanHalfV * aspect;

    const isFour = this.slabs.length >= 4;
    const elevAngle = THREE.MathUtils.degToRad(isFour ? 32 : 28);
    // Unit vector from target to camera (straight on in X, elevated in Y/Z)
    const dirY = Math.sin(elevAngle);
    const dirZ = Math.cos(elevAngle);

    const targetX = center.x;
    const targetY = 0.28;
    const targetZ = center.z;

    // ~10% horizontal & ~11% vertical breathing room inside 16:9 viewport
    const safeH = isFour ? 0.8 : 0.82;
    const safeV = isFour ? 0.78 : 0.78;
    const xs = [box.min.x, box.max.x];
    const ys = [box.min.y, box.max.y];
    const zs = [box.min.z, box.max.z];

    let reqDist = 14.0;
    for (const cx of xs) {
      for (const cy of ys) {
        for (const cz of zs) {
          const rx = cx - targetX;
          const ry = cy - targetY;
          const rz = cz - targetZ;
          const towardsCam = ry * dirY + rz * dirZ;
          const upOff = ry * dirZ - rz * dirY;
          const dH = Math.abs(rx) / (safeH * tanHalfH) + towardsCam;
          const dV = Math.abs(upOff) / (safeV * tanHalfV) + towardsCam;
          if (dH > reqDist) reqDist = dH;
          if (dV > reqDist) reqDist = dV;
        }
      }
    }

    // Extra breathing buffer for subtle camera drift
    const dist = Math.max(14.0, Math.min(52, reqDist + (isFour ? 1.1 : 0.65)));

    this.heroCamTarget.set(targetX, targetY, targetZ);
    this.heroCamPos.set(
      targetX,
      targetY + dirY * dist,
      targetZ + dirZ * dist,
    );
    this.controls.maxDistance = Math.max(34, dist + 14);

    if (this.focus === 'all' || this.focus === 'split') {
      this.camPosTarget.copy(this.heroCamPos);
      this.camTargetTarget.copy(this.heroCamTarget);
      if (snap) {
        this.camPosCurrent.copy(this.heroCamPos);
        this.camPosStart.copy(this.heroCamPos);
        this.camTargetCurrent.copy(this.heroCamTarget);
        this.camTargetStart.copy(this.heroCamTarget);
        this.camera.position.copy(this.heroCamPos);
        this.controls.target.copy(this.heroCamTarget);
      }
    }
  }

  private createSingleSlab(
    model: ModelLane,
    xPos: number,
    terrainTex: THREE.CanvasTexture,
    shadowTex: THREE.CanvasTexture,
  ): SlabController {
    const root = new THREE.Group();
    root.position.set(xPos, 0, 0);
    root.userData.slabId = model.id;

    const accentColor = new THREE.Color(model.color);
    const accentHex = accentColor.getHex();

    // Soft radial contact shadow beneath West Bengal + Bangladesh landmass
    const contactShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(5.9, 6.8),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      }),
    );
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.set(0.35, -0.365, -0.05);
    root.add(contactShadow);

    // 1. Accurate Extruded Primary Region Silhouette (3 geological layers)
    const wbShape = createShapeFromXZ(this.region.geo.primaryOutlineXZ);

    const plinthGeo = new THREE.ExtrudeGeometry(wbShape, {
      depth: 0.3,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    plinthGeo.rotateX(-Math.PI / 2);
    const plinthMesh = new THREE.Mesh(
      plinthGeo,
      new THREE.MeshStandardMaterial({
        color: model.id === 'real' ? 0x57534e : 0x131824,
        roughness: model.id === 'real' ? 0.88 : 0.52,
        metalness: model.id === 'real' ? 0.08 : 0.42,
      }),
    );
    plinthMesh.position.y = -0.34;
    plinthMesh.castShadow = true;
    plinthMesh.receiveShadow = true;
    plinthMesh.userData.slabId = model.id;
    root.add(plinthMesh);

    if (model.id === 'real') {
      // Museum-style stone pedestal beneath Real History benchmark slab
      const museumBase = new THREE.Mesh(
        new THREE.BoxGeometry(5.6, 0.22, 6.2),
        new THREE.MeshStandardMaterial({
          color: 0x44403c,
          roughness: 0.9,
          metalness: 0.05,
        }),
      );
      museumBase.position.set(0.25, -0.46, 0.05);
      museumBase.receiveShadow = true;
      museumBase.userData.slabId = model.id;
      root.add(museumBase);

      const trimBorder = new THREE.Mesh(
        new THREE.BoxGeometry(5.72, 0.05, 6.32),
        new THREE.MeshStandardMaterial({
          color: 0xa8a29e,
          roughness: 0.72,
          metalness: 0.14,
        }),
      );
      trimBorder.position.set(0.25, -0.36, 0.05);
      root.add(trimBorder);

      // "BENCHMARK (EST.)" museum plaque
      const pCanvas = document.createElement('canvas');
      pCanvas.width = 512;
      pCanvas.height = 96;
      const pCtx = pCanvas.getContext('2d')!;
      pCtx.fillStyle = '#292524';
      pCtx.fillRect(0, 0, 512, 96);
      pCtx.strokeStyle = '#a8a29e';
      pCtx.lineWidth = 6;
      pCtx.strokeRect(4, 4, 504, 88);
      pCtx.fillStyle = '#e7e5e4';
      pCtx.font = 'bold 34px "JetBrains Mono", monospace';
      pCtx.textAlign = 'center';
      pCtx.textBaseline = 'middle';
      pCtx.fillText('BENCHMARK (EST.)', 256, 48);
      const pTex = new THREE.CanvasTexture(pCanvas);
      pTex.colorSpace = THREE.SRGBColorSpace;
      this.disposableTextures.push(pTex);
      const plaque = new THREE.Mesh(
        new THREE.PlaneGeometry(2.5, 0.46),
        new THREE.MeshBasicMaterial({ map: pTex, transparent: true }),
      );
      plaque.rotation.x = -Math.PI / 5;
      plaque.position.set(0.25, -0.18, 3.35);
      root.add(plaque);
    }

    const strataGeo = new THREE.ExtrudeGeometry(wbShape, {
      depth: 0.075,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    strataGeo.rotateX(-Math.PI / 2);
    const strataMesh = new THREE.Mesh(
      strataGeo,
      new THREE.MeshStandardMaterial({ color: 0x6b3e2e, roughness: 0.85, metalness: 0.05 }),
    );
    strataMesh.position.y = -0.02;
    strataMesh.castShadow = true;
    strataMesh.receiveShadow = true;
    root.add(strataMesh);

    const topGeo = new THREE.ExtrudeGeometry(wbShape, {
      depth: 0.11,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    });
    topGeo.rotateX(-Math.PI / 2);
    const landMat = new THREE.MeshStandardMaterial({
      map: terrainTex,
      roughness: 0.85,
      metalness: 0.03,
      flatShading: true,
    });
    const landMesh = new THREE.Mesh(topGeo, landMat);
    landMesh.position.y = 0.08;
    landMesh.castShadow = true;
    landMesh.receiveShadow = true;
    landMesh.userData.slabId = model.id;
    root.add(landMesh);

    // 2. Dimmed, Translucent Neighbor Landmasses + Dynamic Labels from RegionConfig
    this.region.geo.neighborShapes.forEach((neighbor, nIdx) => {
      const nbShape = createShapeFromXZ(neighbor.polygonXZ);
      const nbGeo = new THREE.ExtrudeGeometry(nbShape, {
        depth: 0.18,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 1,
      });
      nbGeo.rotateX(-Math.PI / 2);
      const nbMat = new THREE.MeshStandardMaterial({
        color: this.region.theme.neighborColor,
        roughness: 0.72,
        metalness: 0.15,
        transparent: true,
        opacity: 0.56,
      });
      const nbMesh = new THREE.Mesh(nbGeo, nbMat);
      nbMesh.position.set(neighbor.offsetX ?? 0.06, neighbor.offsetY ?? -0.26, 0);
      nbMesh.receiveShadow = true;
      root.add(nbMesh);

      const labelTex = this.neighborLabelTexes[nIdx];
      if (labelTex) {
        const nbLabel = new THREE.Mesh(
          new THREE.PlaneGeometry(1.75, 0.44),
          new THREE.MeshBasicMaterial({
            map: labelTex,
            transparent: true,
            depthWrite: false,
          }),
        );
        nbLabel.rotation.x = -Math.PI / 2;
        nbLabel.rotation.z = neighbor.labelRotationZ ?? Math.PI / 2.4;
        nbLabel.position.set(neighbor.labelPosXZ[0], -0.04, neighbor.labelPosXZ[1]);
        root.add(nbLabel);
      }
    });

    // 3. Soft Illuminated Primary Outline Coastline Glow & Crisis Rim
    const coastPts = this.region.geo.primaryOutlineXZ.map(([px, pz]) => new THREE.Vector3(px, -0.22, pz));
    const coastCurve = new THREE.CatmullRomCurve3(coastPts, true);
    const coastGeo = new THREE.TubeGeometry(coastCurve, 110, 0.042, 6, true);
    const coastGlowMat = new THREE.MeshStandardMaterial({
      color: accentHex,
      emissive: accentHex,
      emissiveIntensity: 1.2,
      roughness: 0.3,
    });
    root.add(new THREE.Mesh(coastGeo, coastGlowMat));

    const crisisGeo = new THREE.TubeGeometry(coastCurve, 110, 0.048, 6, true);
    const crisisRimMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0,
      transparent: true,
      opacity: 0,
      roughness: 0.25,
    });
    const crisisHalo = new THREE.Mesh(crisisGeo, crisisRimMat);
    crisisHalo.position.y = 0.24;
    root.add(crisisHalo);

    // 4. Mountain Peaks & Foothills (North / Himalayas)
    const hillMat = new THREE.MeshStandardMaterial({ color: 0x28563c, roughness: 0.88, flatShading: true });
    const peakMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.78, flatShading: true });
    const snowMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65, flatShading: true });

    const lm = this.region.geo.landmarks;
    const [dx, dz] = lm.darjeeling;
    const [kx, kz] = lm.kalimpong;
    const peaks =
      this.region.geo.mountainPeaks && this.region.geo.mountainPeaks.length > 0
        ? this.region.geo.mountainPeaks
        : [
            { x: dx - 0.12, z: dz + 0.05, r: 0.24, h: 0.44 },
            { x: dx + 0.12, z: dz - 0.02, r: 0.28, h: 0.56 },
            { x: kx + 0.08, z: kz + 0.06, r: 0.25, h: 0.42 },
            { x: kx + 0.52, z: kz + 0.3, r: 0.28, h: 0.28 },
            { x: kx + 0.98, z: kz + 0.42, r: 0.24, h: 0.22 },
          ];
    for (const pk of peaks) {
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(pk.r, pk.h, 6), pk.h > 0.38 ? peakMat : hillMat);
      mtn.position.set(pk.x, 0.2 + pk.h / 2, pk.z);
      mtn.castShadow = true;
      mtn.receiveShadow = true;
      root.add(mtn);
      if (pk.h > 0.38) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(pk.r * 0.42, pk.h * 0.35, 6), snowMat);
        cap.position.set(pk.x, 0.2 + pk.h * 0.84, pk.z);
        root.add(cap);
      }
    }

    // 5. Sunken Glossy Primary River + Estuary Shelf
    const riverPts = this.region.geo.riverPointsXZ.map(
      ([rx, rz]) => new THREE.Vector3(rx, this.region.geo.riverElevationY, rz),
    );
    const riverCurve = new THREE.CatmullRomCurve3(riverPts);
    const bedGeo = new THREE.TubeGeometry(riverCurve, 48, 0.12, 6, false);
    bedGeo.scale(1, 0.1, 1);
    const bedMesh = new THREE.Mesh(
      bedGeo,
      new THREE.MeshStandardMaterial({ color: this.region.theme.riverBedColor, roughness: 0.8 }),
    );
    bedMesh.position.y = 0.185;
    root.add(bedMesh);

    const waterMat = new THREE.MeshPhysicalMaterial({
      color: this.region.theme.waterColor,
      roughness: 0.09,
      metalness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.92,
    });
    const riverGeo = new THREE.TubeGeometry(riverCurve, 48, 0.095, 6, false);
    riverGeo.scale(1, 0.12, 1);
    const riverMesh = new THREE.Mesh(riverGeo, waterMat);
    riverMesh.position.y = 0.196;
    riverMesh.receiveShadow = true;
    root.add(riverMesh);

    // 6. Circular Brass-Rimmed Leader Podium (SW corner)
    const podiumRoot = new THREE.Group();
    const slateMat = new THREE.MeshStandardMaterial({ color: 0x151a26, roughness: 0.45, metalness: 0.35 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a84f, roughness: 0.24, metalness: 0.9 });
    const { leaderGroup, coreMat: leaderCoreMat, halo: leaderHalo } = buildLeaderFigure(
      model.id,
      accentHex,
    );

    const podBase = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.6, 0.15, 24), slateMat);
    podBase.position.y = 0.075;
    podBase.castShadow = true;
    podiumRoot.add(podBase);

    const podBrass = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.04, 10, 28), brassMat);
    podBrass.rotation.x = Math.PI / 2;
    podBrass.position.y = 0.15;
    podiumRoot.add(podBrass);

    const podLed = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.018, 8, 24), leaderCoreMat);
    podLed.rotation.x = Math.PI / 2;
    podLed.position.y = 0.21;
    podiumRoot.add(podLed);

    leaderGroup.position.y = 0.21;
    podiumRoot.add(leaderGroup);
    const [podX, podZ] = this.region.geo.podiumPosXZ ?? [-1.92, 2.38];
    podiumRoot.position.set(podX, -0.36, podZ);
    podiumRoot.userData.slabId = model.id;
    root.add(podiumRoot);

    // 7. Primary Capital Core & Port Pad
    const [kolX, kolZ] = lm.kolkata;
    const [halX, halZ] = lm.haldia;
    const concreteMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.76, metalness: 0.16 });

    const kolPad = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.03, 0.54), concreteMat);
    kolPad.position.set(kolX, 0.21, kolZ);
    kolPad.receiveShadow = true;
    root.add(kolPad);

    const civicMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.62, metalness: 0.18 });
    for (const [ox, oz, ch] of [
      [-0.1, -0.1, 0.15],
      [0.12, -0.08, 0.21],
      [-0.08, 0.12, 0.16],
      [0.12, 0.1, 0.19],
    ]) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, ch, 0.12), civicMat);
      b.position.set(kolX + ox, 0.21 + ch / 2, kolZ + oz);
      b.castShadow = true;
      root.add(b);
    }

    const halPad = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.04, 0.48), concreteMat);
    halPad.position.set(halX - 0.1, 0.21, halZ);
    halPad.receiveShadow = true;
    root.add(halPad);

    const halCoping = new THREE.Mesh(
      new THREE.BoxGeometry(0.58, 0.045, 0.045),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.6 }),
    );
    halCoping.position.set(halX - 0.1, 0.215, halZ + 0.23);
    root.add(halCoping);

    // 8. Industry: Primary & Secondary Steel Mills (sawtooth halls + hazard stacks + doctrine accents)
    const steelMills: THREE.Group[] = [];
    const furnaceMats: THREE.MeshStandardMaterial[] = [];
    const millWindowMats: THREE.MeshStandardMaterial[] = [];
    const smokePuffs: SmokePuff[] = [];
    const smokeMat = new THREE.MeshStandardMaterial({
      color: model.id === 'grok' ? 0x94a3b8 : 0xdbeafe,
      roughness: 1,
      transparent: true,
      opacity: 0.5,
      flatShading: true,
    });
    const smokeGeo = new THREE.IcosahedronGeometry(0.068, 0);
    const chimneyMult = model.id === 'grok' ? 1.45 : 1.0;

    for (const [mx, mz] of [lm.durgapur, lm.asansol]) {
      const mill = buildSteelMill(0.84, chimneyMult, model.id, furnaceMats, millWindowMats);
      mill.position.set(mx, 0.21, mz);
      root.add(mill);
      steelMills.push(mill);

      for (let p = 0; p < 5; p++) {
        const puff = new THREE.Mesh(smokeGeo, smokeMat.clone());
        root.add(puff);
        smokePuffs.push({
          mesh: puff,
          origin: new THREE.Vector3(mx + 0.14, 0.72 * chimneyMult + 0.12, mz - 0.06),
          phase: p * 0.2 + Math.random() * 0.1,
          speed: 0.32 + Math.random() * 0.12,
          driftX: 0.16 + Math.random() * 0.08,
          driftZ: -0.1 + Math.random() * 0.06,
        });
      }
    }

    // Tech Hub Glass Skyline + Fiber-Optic Highway to North Hub
    const [slX, slZ] = lm.saltLake;
    const [silX, silZ] = lm.siliguri;
    const techTowers: THREE.Group[] = [];
    const techWindowMats: THREE.MeshStandardMaterial[] = [];
    const towerAccent = model.id === 'chatgpt' ? 0xe0f2fe : accentHex;

    for (const [ox, oz, h] of [
      [0.14, -0.12, 0.78],
      [0.36, -0.22, 1.06],
      [0.3, 0.08, 0.66],
    ]) {
      const tower = buildTechTower(h, towerAccent, this.isSoftwareGl, techWindowMats);
      tower.position.set(slX + ox, 0.21, slZ + oz);
      root.add(tower);
      techTowers.push(tower);
    }

    const fiberCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(slX + 0.2, 0.23, slZ),
      new THREE.Vector3(lm.durgapur[0] * 0.25 + 0.35, 0.23, 0.35),
      new THREE.Vector3(0.28, 0.23, -0.65),
      new THREE.Vector3(0.05, 0.23, -1.65),
      new THREE.Vector3(silX, 0.24, silZ),
    ]);
    const fiberColor =
      model.id === 'chatgpt'
        ? 0x38bdf8
        : model.id === 'claude'
          ? 0xf59e0b
          : model.id === 'real'
            ? 0x94a3b8
            : 0xef4444;
    const fiberRouteMat = new THREE.MeshStandardMaterial({
      color: fiberColor,
      emissive: fiberColor,
      emissiveIntensity: 0.25,
      roughness: 0.25,
    });
    root.add(new THREE.Mesh(new THREE.TubeGeometry(fiberCurve, 40, 0.024, 5, false), fiberRouteMat));

    const fiberPulses: FiberPulse[] = [];
    const pulseGeo = new THREE.SphereGeometry(0.048, 8, 8);
    for (let i = 0; i < 3; i++) {
      const orb = new THREE.Mesh(pulseGeo, fiberRouteMat);
      root.add(orb);
      fiberPulses.push({ mesh: orb, phase: i / 3, speed: 0.32 });
    }

    // 9. Delta / Food: Sandbar Islands, Lush Palm/Mangroves, Embankments, Farmland Strips & Claude Lanterns
    const denseMangroves = model.id === 'claude';
    const sandbarMat = new THREE.MeshStandardMaterial({ color: 0xc2a878, roughness: 0.92, flatShading: true });
    for (const [sx, sz] of lm.deltaSpots) {
      const sandbar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.26, 0.045, 7), sandbarMat);
      sandbar.scale.set(1.25, 1, 0.82);
      sandbar.position.set(sx, 0.2, sz);
      sandbar.receiveShadow = true;
      root.add(sandbar);

      const cl = buildPalmMangroveCluster(denseMangroves);
      cl.position.set(sx, 0.215, sz);
      cl.rotation.y = sx * 2.2;
      root.add(cl);
    }

    const embankments = new THREE.Group();
    const embMat = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 });
    for (let i = 0; i < 4; i++) {
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.075), embMat);
      wall.position.set(0.18 + i * 0.26, 0.24, 2.72 - i * 0.05);
      wall.castShadow = true;
      embankments.add(wall);
    }
    root.add(embankments);

    const farmlandMat = new THREE.MeshStandardMaterial({ color: 0x4d8c2a, roughness: 0.88, flatShading: true });
    for (const [fx, fz, rotY] of [
      [-0.45, 1.32, 0.18],
      [-0.12, 1.62, -0.14],
      [0.32, 1.95, 0.1],
      [-0.78, 1.24, 0.28],
    ]) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.14), farmlandMat);
      strip.position.set(fx, 0.208, fz);
      strip.rotation.y = rotY;
      strip.receiveShadow = true;
      root.add(strip);
    }

    const paddyMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.82, flatShading: true });
    const paddyPlots: THREE.Mesh[] = [];
    const paddyCoords: [number, number][] = [
      [-0.25, -0.35],
      [0.22, -0.45],
      [-0.65, 0.15],
      [-0.18, 0.12],
      [0.55, 0.05],
      [-0.82, 0.78],
      [-0.36, 0.72],
    ];
    for (const [px, pz] of paddyCoords) {
      const plot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.05, 0.32), paddyMat);
      plot.position.set(px, 0.22, pz);
      plot.castShadow = true;
      plot.receiveShadow = true;
      root.add(plot);
      paddyPlots.push(plot);
    }

    // Warm village lantern points (prominent on Claude)
    const lanternPoints: THREE.Mesh[] = [];
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0xf59e0b,
      emissiveIntensity: model.id === 'claude' ? 1.8 : 0.25,
    });
    for (const [lx, lz] of [
      [-0.45, -0.25],
      [0.35, -0.2],
      [-0.55, 0.5],
      [0.55, 1.4],
    ]) {
      const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.036, 6, 6), lanternMat);
      lantern.position.set(lx, 0.28, lz);
      lantern.visible = model.id === 'claude';
      root.add(lantern);
      lanternPoints.push(lantern);
    }

    // Low-poly steel/concrete river bridge spanning mid-river (unlocks with Economy/Industry >= 48)
    const bridgeLampMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    });
    const bridgeGroup = buildSlabRiverBridge(model.id, bridgeLampMat);
    const bridgePt = riverCurve.getPointAt(0.54);
    const bridgeTan = riverCurve.getTangentAt(0.54);
    bridgeGroup.position.set(bridgePt.x, 0.19, bridgePt.z);
    bridgeGroup.rotation.y = Math.atan2(bridgeTan.x, bridgeTan.z);
    bridgeGroup.visible = false;
    root.add(bridgeGroup);

    // 10. Economy: Haldia Port Cranes + Containers + Moving Hooghly Barges
    const portCranes: THREE.Group[] = [];
    const craneTurrets: THREE.Object3D[] = [];
    const craneBeaconMats: THREE.MeshStandardMaterial[] = [];
    const containerStacks: THREE.Group[] = [];
    for (const [cx, cz] of [
      [halX - 0.04, halZ + 0.08],
      [halX - 0.28, halZ + 0.04],
    ]) {
      const { crane, turret } = buildPortCrane(model.id, craneBeaconMats);
      crane.position.set(cx, 0.23, cz);
      root.add(crane);
      portCranes.push(crane);
      craneTurrets.push(turret);

      const stack = buildContainerStack(model.id);
      stack.position.set(cx - 0.04, 0.23, cz - 0.24);
      root.add(stack);
      containerStacks.push(stack);
    }

    const barges: BargeActor[] = [];
    for (let b = 0; b < 2; b++) {
      const barge = buildCargoBarge(accentHex);
      root.add(barge);
      barges.push({
        group: barge,
        t: b === 0 ? 0.25 : 0.72,
        speed: 0.06 + b * 0.018,
        direction: b === 0 ? 1 : -1,
      });
    }

    // 11. Crisis / Low Stability (< 35)
    const unrestRings: THREE.Mesh[] = [];
    for (let r = 0; r < 2; r++) {
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.22, 0.3, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(kolX, 0.24, kolZ);
      root.add(ring);
      unrestRings.push(ring);
    }

    const unrestBeacon = new THREE.Group();
    unrestBeacon.position.set(kolX, 0.22, kolZ);
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.024, 0.56, 6),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.4 }),
    );
    pole.position.y = 0.28;
    unrestBeacon.add(pole);
    const unrestLightMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0,
    });
    const bulb = new THREE.Mesh(new THREE.OctahedronGeometry(0.07, 0), unrestLightMat);
    bulb.position.y = 0.58;
    unrestBeacon.add(bulb);
    root.add(unrestBeacon);

    const warningHazeMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const warningHaze = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5),
      warningHazeMat,
    );
    warningHaze.position.set(kolX, 0.21, kolZ);
    root.add(warningHaze);

    const crisisBadge = buildCrisisBadge();
    crisisBadge.position.set(kolX, 1.48, kolZ);
    crisisBadge.visible = false;
    root.add(crisisBadge);

    // 12. Fortified Border Wall precisely along region border polyline
    const wallGroup = new THREE.Group();
    const wallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72, metalness: 0.28 });
    const searchlights: THREE.Group[] = [];
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.2,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    const borderPts = this.region.geo.borderPolylineXZ;
    for (let i = 0; i < borderPts.length - 1; i++) {
      const [x1, z1] = borderPts[i];
      const [x2, z2] = borderPts[i + 1];
      const dxB = x2 - x1;
      const dzB = z2 - z1;
      const segLen = Math.hypot(dxB, dzB);
      if (segLen < 0.05) continue;

      const seg = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.28, segLen + 0.04), wallMat);
      seg.position.set((x1 + x2) / 2, 0.32, (z1 + z2) / 2);
      seg.rotation.y = Math.atan2(dxB, dzB);
      seg.castShadow = true;
      wallGroup.add(seg);

      // Watchtower & sweeping spotlight every 4th border vertex
      if (i % 4 === 2) {
        const wt = buildBorderWatchtower();
        wt.position.set(x1, 0.21, z1);
        wallGroup.add(wt);

        const conePivot = new THREE.Group();
        conePivot.position.set(x1, 0.82, z1);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.95, 10, 1, true), coneMat);
        cone.rotation.z = Math.PI / 2.5;
        cone.position.set(-0.4, -0.24, 0);
        conePivot.add(cone);
        wallGroup.add(conePivot);
        searchlights.push(conePivot);
      }
    }
    root.add(wallGroup);

    // 12b. Procedural Timelapse Railways (Line + setDrawRange) & InstancedMesh Cities from RegionConfig
    const railLines: Array<{ line: THREE.Line; totalVerts: number; startEra: number }> = [];
    const corridors = this.region.railCorridors ?? [];
    const railColor = model.id === 'real' ? 0xa8a29e : accentHex;
    const railMat = new THREE.LineBasicMaterial({
      color: railColor,
      transparent: true,
      opacity: model.id === 'real' ? 0.65 : 0.9,
    });
    for (const corr of corridors) {
      if (!corr.pointsXZ || corr.pointsXZ.length < 2) continue;
      const pts3 = corr.pointsXZ.map(([px, pz]) => new THREE.Vector3(px, 0.235, pz));
      const curve = new THREE.CatmullRomCurve3(pts3);
      const sampled = curve.getPoints(36);
      const geo = new THREE.BufferGeometry().setFromPoints(sampled);
      geo.setDrawRange(0, sampled.length);
      const line = new THREE.Line(geo, railMat);
      root.add(line);
      railLines.push({ line, totalVerts: sampled.length, startEra: corr.startEra });
    }

    const citySeeds: Array<{
      x: number;
      z: number;
      w: number;
      d: number;
      targetH: number;
      startEra: number;
      growthRate: number;
    }> = [];
    const nodes = this.region.cityNodes ?? [];
    nodes.forEach((node, nIdx) => {
      const [nx, nz] = node.xz;
      const count = 8;
      for (let b = 0; b < count; b++) {
        const angle = (b / count) * Math.PI * 2 + nIdx * 0.65;
        const radius = 0.08 + ((b * 17 + nIdx * 7) % 10) * 0.018;
        citySeeds.push({
          x: nx + Math.cos(angle) * radius,
          z: nz + Math.sin(angle) * radius,
          w: 0.042 + ((b + nIdx) % 3) * 0.014,
          d: 0.042 + ((b * 2 + nIdx) % 3) * 0.012,
          targetH: 0.08 + ((b * 13 + nIdx * 5) % 9) * 0.024,
          startEra: node.startEra + (b >= 4 ? 1 : 0),
          growthRate: node.growthRate,
        });
      }
    });

    let cityMesh: THREE.InstancedMesh | null = null;
    if (citySeeds.length > 0) {
      const bGeo = new THREE.BoxGeometry(1, 1, 1);
      bGeo.translate(0, 0.5, 0);
      const bMat = new THREE.MeshStandardMaterial({
        color: model.id === 'real' ? 0x9ca3af : model.id === 'claude' ? 0xe7d3b0 : 0xcbd5e1,
        roughness: 0.62,
        metalness: model.id === 'chatgpt' ? 0.35 : 0.16,
      });
      cityMesh = new THREE.InstancedMesh(bGeo, bMat, citySeeds.length);
      cityMesh.castShadow = !this.isSoftwareGl;
      cityMesh.receiveShadow = true;
      cityMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      root.add(cityMesh);
    }

    // 12c. Interactive Neighbor Border Event Layer (1947 / 1971 / 1996 / 2000s–2026)
    const cutoffPts = this.region.geo.borderPolylineXZ.map(
      ([bx, bz]) => new THREE.Vector3(bx, 0.255, bz),
    );
    const cutoffGeo = new THREE.BufferGeometry().setFromPoints(cutoffPts);
    const cutoffMat = new THREE.LineDashedMaterial({
      color: 0xef4444,
      dashSize: 0.14,
      gapSize: 0.1,
      transparent: true,
      opacity: 0.85,
    });
    const borderCutoffLine = new THREE.Line(cutoffGeo, cutoffMat);
    borderCutoffLine.computeLineDistances();
    borderCutoffLine.visible = false;
    root.add(borderCutoffLine);

    const borderFlowDots: THREE.Mesh[] = [];
    const flowGeo = new THREE.ConeGeometry(0.055, 0.14, 5);
    flowGeo.rotateZ(Math.PI / 2);
    const flowMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    for (let f = 0; f < 4; f++) {
      const arrow = new THREE.Mesh(flowGeo, flowMat);
      arrow.position.set(1.25 - f * 0.14, 0.29, 1.15 + f * 0.11);
      arrow.visible = false;
      root.add(arrow);
      borderFlowDots.push(arrow);
    }

    const riverSplitMat = new THREE.MeshBasicMaterial({
      color: model.id === 'chatgpt' || model.id === 'claude' ? 0x38bdf8 : 0xf59e0b,
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    const riverSplitMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.55, 0.08),
      riverSplitMat,
    );
    riverSplitMesh.rotation.x = -Math.PI / 2;
    riverSplitMesh.position.set(-0.02, 0.26, -0.51);
    riverSplitMesh.visible = false;
    root.add(riverSplitMesh);

    const freightPulseMat = new THREE.MeshBasicMaterial({
      color: model.id === 'grok' ? 0xef4444 : 0x22c55e,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const freightPulseMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.08, 0.16, 20),
      freightPulseMat,
    );
    freightPulseMesh.rotation.x = -Math.PI / 2;
    freightPulseMesh.position.set(0.97, 0.27, 1.52);
    freightPulseMesh.visible = false;
    root.add(freightPulseMesh);

    // 12d. Interactive Frontier Border Status Layers (e.g., Pakistan LoC & Himalayan LAC)
    const frontierLayers: SlabController['frontierLayers'] = [];
    for (const fb of this.region.geo.frontierBorders ?? []) {
      if (!fb.pointsXZ || fb.pointsXZ.length < 2) continue;
      const pts3 = fb.pointsXZ.map(([fx, fz]) => new THREE.Vector3(fx, 0.27, fz));
      const fGeo = new THREE.BufferGeometry().setFromPoints(pts3);
      const fMat = new THREE.LineBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
      });
      const fLine = new THREE.Line(fGeo, fMat);
      root.add(fLine);

      const beaconMat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.9,
      });
      const beacons: THREE.Mesh[] = [];
      const bGeo = new THREE.SphereGeometry(0.055, 8, 8);
      for (let idx = 1; idx < pts3.length; idx += 2) {
        const b = new THREE.Mesh(bGeo, beaconMat);
        b.position.copy(pts3[idx]).setY(0.32);
        b.visible = false;
        root.add(b);
        beacons.push(b);
      }

      frontierLayers.push({
        id: fb.id,
        line: fLine,
        mat: fMat,
        beaconMat,
        beacons,
        statusByEra: fb.statusByEra,
      });
    }

    // 13. Floating 3D Callout Pill Sprite (max 1 compact tag per slab)
    const calloutCanvas = document.createElement('canvas');
    calloutCanvas.width = 320;
    calloutCanvas.height = 96;
    const calloutTex = new THREE.CanvasTexture(calloutCanvas);
    calloutTex.colorSpace = THREE.SRGBColorSpace;
    const calloutMat = new THREE.SpriteMaterial({
      map: calloutTex,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      fog: false,
    });
    const calloutSprite = new THREE.Sprite(calloutMat);
    calloutSprite.position.set(0.05, 2.7, -0.2);
    calloutSprite.scale.set(1.85, 0.44, 1);
    calloutSprite.renderOrder = 30;
    root.add(calloutSprite);

    // 14. Per-Slab Dynamic Weather Rigs & Mood Lighting
    const slabLight = new THREE.PointLight(0xfff7ed, 2.1, 11, 1.5);
    slabLight.position.set(0, 3.1, 0.55);
    root.add(slabLight);

    const boomLight = new THREE.PointLight(0xf59e0b, 0, 9.5, 1.6);
    boomLight.position.set(-1.4, 2.0, -2.4);
    root.add(boomLight);

    // Drought / Low Food (< 40) warm dusty amber haze + drifting dust motes
    const droughtHazeMat = new THREE.MeshBasicMaterial({
      color: 0xd97706,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const droughtHaze = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.55, 0.72, 20, 1, true), droughtHazeMat);
    droughtHaze.position.set(-0.15, 0.58, 0.25);
    droughtHaze.visible = false;
    root.add(droughtHaze);

    const droughtMotes: THREE.Mesh[] = [];
    const moteGeo = new THREE.IcosahedronGeometry(0.045, 0);
    const moteMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    });
    for (let dm = 0; dm < 10; dm++) {
      const mote = new THREE.Mesh(moteGeo, moteMat);
      mote.position.set(
        -1.3 + (dm % 5) * 0.65,
        0.42 + (dm % 3) * 0.22,
        -1.6 + Math.floor(dm / 5) * 2.3,
      );
      mote.visible = false;
      root.add(mote);
      droughtMotes.push(mote);
    }

    // Super-Cyclone / Storm Clouds + Slanting Rain Streaks
    const stormClouds = new THREE.Group();
    const stormCloudMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.92,
      flatShading: true,
      transparent: true,
      opacity: 0.88,
    });
    const cloudCoords: [number, number, number, number][] = [
      [-0.7, 2.35, -0.4, 0.44],
      [0.15, 2.45, 0.15, 0.52],
      [0.75, 2.32, 0.95, 0.42],
      [-0.35, 2.38, 1.35, 0.46],
      [0.4, 2.42, -1.25, 0.4],
    ];
    for (const [cx, cy, cz, cr] of cloudCoords) {
      const puff = new THREE.Mesh(new THREE.DodecahedronGeometry(cr, 0), stormCloudMat);
      puff.scale.set(1.45, 0.62, 1.25);
      puff.position.set(cx, cy, cz);
      stormClouds.add(puff);
    }
    stormClouds.visible = false;
    root.add(stormClouds);

    const rainCount = 46;
    const rainPositions = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) {
      const rx = -1.6 + Math.random() * 3.2;
      const ry = 0.28 + Math.random() * 2.1;
      const rz = -2.2 + Math.random() * 4.4;
      rainPositions[i * 6] = rx;
      rainPositions[i * 6 + 1] = ry;
      rainPositions[i * 6 + 2] = rz;
      rainPositions[i * 6 + 3] = rx - 0.08; // Slanting wind angle
      rainPositions[i * 6 + 4] = ry - 0.28;
      rainPositions[i * 6 + 5] = rz + 0.04;
    }
    const rainGeo = new THREE.BufferGeometry();
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
    const rainMat = new THREE.LineBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    const rainLines = new THREE.LineSegments(rainGeo, rainMat);
    rainLines.visible = false;
    root.add(rainLines);

    const shortLabel = formatShortModelLabel(model.id, model.name);

    return {
      id: model.id,
      shortLabel,
      accentHex,
      accentCss: model.color,
      root,
      landMat,
      leaderGroup,
      leaderCoreMat,
      leaderHalo,
      coastGlowMat,
      crisisRimMat,
      crisisBadge,
      warningHazeMat,
      warningHaze,
      unrestRings,
      unrestBeacon,
      unrestLightMat,
      steelMills,
      furnaceMats,
      millWindowMats,
      techTowers,
      techWindowMats,
      fiberRouteMat,
      fiberPulses,
      fiberCurve,
      smokePuffs,
      paddyPlots,
      paddyMat,
      farmlandMat,
      embankments,
      lanternPoints,
      portCranes,
      craneTurrets,
      craneBeaconMats,
      containerStacks,
      barges,
      riverCurve,
      bridgeGroup,
      bridgeLampMat,
      wallGroup,
      searchlights,
      railLines,
      cityMesh,
      citySeeds,
      borderCutoffLine,
      borderFlowDots,
      riverSplitMat,
      riverSplitMesh,
      freightPulseMat,
      freightPulseMesh,
      frontierLayers,
      calloutSprite,
      calloutCanvas,
      calloutTex,
      calloutBaseW: 1.85,
      calloutBaseH: 0.44,
      slabLight,
      boomLight,
      droughtHaze,
      droughtHazeMat,
      droughtMotes,
      stormClouds,
      stormCloudMat,
      rainLines,
      rainPositions,
      rainMat,
      isStormEra: false,
      dimFactor: 1,
      hoverLift: 0,
      hoverScale: 1,
      curInd: 30,
      curFood: 30,
      curEcon: 30,
      curStab: 50,
      curLit: 40,
      curWall: 0,
      curCrisis: 0,
      tgtInd: 30,
      tgtFood: 30,
      tgtEcon: 30,
      tgtStab: 50,
      tgtLit: 40,
      tgtWall: 0,
      tgtCrisis: 0,
      springTimer: 1,
      prevInd: 30,
      prevEcon: 30,
      prevWall: 0,
    };
  }

  private applyEraImmediate(ctrl: SlabController, era: EraEntry): void {
    this.setEraTargets(ctrl, era);
    ctrl.curInd = ctrl.tgtInd;
    ctrl.curFood = ctrl.tgtFood;
    ctrl.curEcon = ctrl.tgtEcon;
    ctrl.curStab = ctrl.tgtStab;
    ctrl.curLit = ctrl.tgtLit;
    ctrl.curWall = ctrl.tgtWall;
    ctrl.curCrisis = ctrl.tgtCrisis;
    ctrl.prevInd = ctrl.tgtInd;
    ctrl.prevEcon = ctrl.tgtEcon;
    ctrl.prevWall = ctrl.tgtWall;
    ctrl.springTimer = 1;
    this.updateSlabVisuals(ctrl, 0, 0);
  }

  private setEraTargets(ctrl: SlabController, era: EraEntry): void {
    ctrl.prevInd = ctrl.curInd;
    ctrl.prevEcon = ctrl.curEcon;
    ctrl.prevWall = ctrl.curWall;
    ctrl.tgtInd = era.ind;
    ctrl.tgtFood = era.food;
    ctrl.tgtEcon = era.econ;
    ctrl.tgtStab = era.stab;
    ctrl.tgtLit = era.lit;
    ctrl.tgtWall = era.wall ? 1 : 0;
    ctrl.tgtCrisis = era.status === 'Crisis' ? 1 : 0;
    ctrl.isStormEra =
      /2014|2026/i.test(this.currentEraLabel) ||
      era.status === 'Crisis' ||
      /cyclone/i.test(era.crisis);
    ctrl.springTimer = 0;

    const prevW = ctrl.calloutCanvas.width;
    const ratio = drawCalloutTexture(
      ctrl.calloutCanvas,
      formatCalloutLabel(ctrl.shortLabel, era),
      ctrl.accentCss,
      era.status === 'Crisis',
    );
    if (ctrl.calloutCanvas.width !== prevW) {
      ctrl.calloutTex.dispose();
      const freshTex = new THREE.CanvasTexture(ctrl.calloutCanvas);
      freshTex.colorSpace = THREE.SRGBColorSpace;
      ctrl.calloutTex = freshTex;
      (ctrl.calloutSprite.material as THREE.SpriteMaterial).map = freshTex;
      (ctrl.calloutSprite.material as THREE.SpriteMaterial).needsUpdate = true;
    } else {
      ctrl.calloutTex.needsUpdate = true;
    }
    const isFour = this.slabs.length >= 4 || this.currentModels.length >= 4;
    const baseH = isFour ? 0.42 : 0.4;
    const maxW = isFour ? 2.65 : 2.95;
    const w = Math.min(maxW, baseH * ratio);
    const h = w / Math.max(0.5, ratio);
    ctrl.calloutBaseW = w;
    ctrl.calloutBaseH = h;
    ctrl.calloutSprite.scale.set(w, h, 1);
  }

  private getGroundKind(mode: StageMode): GroundSceneKind {
    if (mode === 'port' || mode === 'factory' || mode === 'delta') return mode;
    return 'street';
  }

  public updateEpisodeEra(
    models: ModelLane[],
    eraIndex: number,
    eraLabel?: string,
    eraLabelsOverride?: string[],
  ): void {
    this.currentModels = models;
    const safeIdx = Number.isFinite(eraIndex) ? Math.max(0, Math.floor(eraIndex)) : 0;
    this.streetEraIndex = safeIdx;
    if (eraLabelsOverride && eraLabelsOverride.length > 0) {
      this.knownEraLabels = [...eraLabelsOverride];
    }
    if (eraLabel) {
      this.currentEraLabel = eraLabel;
      this.knownEraLabels[safeIdx] = eraLabel;
    }

    let minStab = 100;
    let sumEcon = 0;
    let count = 0;
    models.forEach((m, idx) => {
      const ctrl = this.slabs[idx];
      const clampedIdx = m.eras.length > 0 ? Math.min(m.eras.length - 1, safeIdx) : 0;
      const era = m.eras[clampedIdx] ?? m.eras[0];
      if (era) {
        minStab = Math.min(minStab, era.stab);
        sumEcon += era.econ;
        count += 1;
        if (ctrl) this.setEraTargets(ctrl, era);
      }
    });
    this.lowestStability = count > 0 ? minStab : 50;
    const avgEcon = count > 0 ? sumEcon / count : 50;

    this.sharedWorldStage.syncEra(safeIdx, avgEcon, this.lowestStability);
    if ((this.focus === 'all' || this.focus === 'split') && !this.mapEventFocusActive) {
      this.updateHeroOverviewCamera(false);
    }

    const streetModel = models.find((m) => m.id === this.streetModelId) || models[0];
    if (streetModel) {
      const clampedIdx = streetModel.eras.length > 0 ? Math.min(streetModel.eras.length - 1, safeIdx) : 0;
      const era = streetModel.eras[clampedIdx] || streetModel.eras[0];
      this.streetWorld.syncState(
        streetModel.id,
        clampedIdx,
        era,
        this.getGroundKind(this.stageMode),
      );
    }
    this.syncLineupTargets(models, safeIdx);
    this.updateHorizonYearLabels(safeIdx);
  }

  public setRecordingCaptureMode(active: boolean): void {
    this.recordingCaptureActive = active;
    const targetPr = active || this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2);
    this.renderer.setPixelRatio(targetPr);
    const rect = this.container.getBoundingClientRect();
    const width = Math.max(rect.width || this.container.clientWidth || 1280, 320);
    const height = Math.max(rect.height || this.container.clientHeight || 720, 240);
    this.renderer.setSize(width, height);
  }

  public setStageMode(mode: StageMode): void {
    if (mode === 'street' || mode === 'port' || mode === 'factory' || mode === 'delta') {
      const streetModel =
        this.currentModels.find((m) => m.id === this.streetModelId) || this.currentModels[0];
      if (streetModel) {
        const clampedIdx =
          streetModel.eras.length > 0
            ? Math.max(0, Math.min(streetModel.eras.length - 1, this.streetEraIndex))
            : 0;
        const era = streetModel.eras[clampedIdx] || streetModel.eras[0];
        this.streetWorld.syncState(
          streetModel.id,
          clampedIdx,
          era,
          this.getGroundKind(mode),
        );
      }
    }

    if (mode === this.stageMode) {
      this.pendingStageMode = null;
      return;
    }

    if (!this.isSoftwareGl && this.transitionCtx) {
      this.pendingStageMode = mode;
    } else {
      this.stageMode = mode;
      this.pendingStageMode = null;
    }
  }

  public setSpeedMultiplier(mult: number): void {
    this.speedMult = mult;
  }

  public loadWorldConfig(worldConfig: WorldConfig): void {
    this.sharedWorldStage.loadWorldConfig(worldConfig, this.streetEraIndex);
  }

  public setWorldStyleMode(mode: WorldStyleMode): void {
    this.sharedWorldStage.setStyleMode(mode);
  }

  public getActiveHotspots(): WorldConfigHotspot[] {
    return this.sharedWorldStage.getActiveHotspots();
  }

  public getActiveConflicts(): WorldConflictEvent[] {
    return this.sharedWorldStage.getActiveConflicts();
  }

  public focusHotspot(hotspotId: string): WorldConfigHotspot | null {
    return this.sharedWorldStage.focusHotspot(hotspotId);
  }

  public focusConflict(conflictId: string): WorldConflictEvent | null {
    return this.sharedWorldStage.focusConflict(conflictId);
  }

  public focusTerritory(territoryId: string | null): SharedWorldInspection | null {
    this.sharedWorldStage.focusTerritory(territoryId);
    return territoryId ? this.sharedWorldStage.getInspection(territoryId) : null;
  }

  public getTerritoryInspection(territoryId: string | null): SharedWorldInspection | null {
    return territoryId ? this.sharedWorldStage.getInspection(territoryId) : null;
  }

  public setSpotlight(modelId: string | null): void {
    this.spotlightOverride = modelId;
  }

  public triggerHorizonRewind(durationMs?: number): void {
    const eraCount = Math.max(2, this.horizonArchEraCount);
    const fallbackStart = Math.max(0.45, this.streetEraIndex / (eraCount - 1));
    this.horizonRewindStartT =
      this.horizonPlayheadT > 0.08 ? this.horizonPlayheadT : fallbackStart;
    this.horizonRewindElapsed = 0;
    const rawSec =
      typeof durationMs === 'number' && Number.isFinite(durationMs)
        ? (durationMs / 1000) * 0.75
        : 1.6;
    this.horizonRewindDuration = THREE.MathUtils.clamp(rawSec, 0.9, 2.5);
    this.horizonRewindActive = true;
  }

  public clearHorizonRewind(): void {
    this.horizonRewindActive = false;
  }

  public triggerColdOpenCamera(
    camHint?: string,
    focusHint?: CameraFocus,
    isRewind = false,
  ): void {
    this.stageMode = 'map';
    this.userControlling = false;
    const resolvedFocus: CameraFocus =
      isRewind
        ? 'all'
        : focusHint && typeof focusHint === 'string' && focusHint.trim()
          ? (focusHint.trim() as CameraFocus)
          : this.focus;
    this.focus = resolvedFocus;
    this.coldOpenActive = true;
    this.coldOpenCamFocus = resolvedFocus;
    this.camTransitionDuration = isRewind ? 0.45 : 0.34;

    const camKey = (camHint || 'push').toLowerCase();
    const isTight =
      !isRewind && /push|zoom|dolly|macro|closeup|hero|punch/.test(camKey);
    const slab =
      resolvedFocus !== 'all' && resolvedFocus !== 'split'
        ? this.slabs.find((s) => s.id === resolvedFocus)
        : undefined;

    if (slab && Number.isFinite(slab.root.position.x)) {
      const x = slab.root.position.x;
      const punchPos = _v3A.set(x + 0.78, isTight ? 4.2 : 4.7, isTight ? 5.85 : 6.8);
      const punchTarget = _v3B.set(x + 0.08, 0.55, 0.12);
      // Snappy documentary cut jump partway toward the target, then push in
      this.camPosCurrent.lerp(punchPos, 0.42);
      this.camTargetCurrent.lerp(punchTarget, 0.42);
      this.camPosStart.copy(this.camPosCurrent);
      this.camTargetStart.copy(this.camTargetCurrent);
      this.camPosTarget.copy(punchPos);
      this.camTargetTarget.copy(punchTarget);
      this.coldOpenPushZSpeed = -0.58;
      this.coldOpenPushYSpeed = -0.22;
    } else if (isRewind) {
      // Wide establishing hero cut so the full 1947–2026 Horizon Arch rewind sweep is crisp
      this.camPosStart.copy(this.camPosCurrent);
      this.camTargetStart.copy(this.camTargetCurrent);
      this.camPosTarget.copy(this.heroCamPos);
      this.camTargetTarget.copy(this.heroCamTarget);
      this.coldOpenPushZSpeed = -0.38;
      this.coldOpenPushYSpeed = -0.14;
    } else {
      // Snappy push-in across the 4-slab overview stage
      const zoomFactor = isTight ? 0.74 : 0.85;
      _v3A.subVectors(this.heroCamPos, this.heroCamTarget).multiplyScalar(zoomFactor).add(this.heroCamTarget);
      this.camPosCurrent.lerp(_v3A, 0.35);
      this.camTargetCurrent.lerp(this.heroCamTarget, 0.35);
      this.camPosStart.copy(this.camPosCurrent);
      this.camTargetStart.copy(this.camTargetCurrent);
      this.camPosTarget.copy(_v3A);
      this.camTargetTarget.copy(this.heroCamTarget);
      this.coldOpenPushZSpeed = -0.82;
      this.coldOpenPushYSpeed = -0.28;
    }

    this.camTransitionT = 0;
  }

  public clearColdOpenCamera(): void {
    this.coldOpenActive = false;
    this.coldOpenCamFocus = null;
    this.coldOpenPushZSpeed = 0;
    this.coldOpenPushYSpeed = 0;
    this.camTransitionDuration = 1.1;
  }

  public setHideHorizonArch(hide: boolean): void {
    this.hideHorizonArchOverride = hide;
  }

  private resolveMapEventHeroSlab(): SlabController | undefined {
    const candidateId =
      this.mapEventFocusHint &&
      this.mapEventFocusHint !== 'all' &&
      this.mapEventFocusHint !== 'split'
        ? this.mapEventFocusHint
        : this.focus !== 'all' && this.focus !== 'split'
          ? this.focus
          : 'real';
    return this.slabs.find((s) => s.id === candidateId) ?? this.slabs[this.slabs.length - 1] ?? this.slabs[0];
  }

  private applyMapCameraTarget(): void {
    if (this.mapEventFocusActive) {
      const heroSlab = this.resolveMapEventHeroSlab();
      for (const s of this.slabs) {
        const keepVisible = !heroSlab || s.id === heroSlab.id;
        s.root.visible = keepVisible;
        s.calloutSprite.visible = false;
      }
      if (heroSlab && Number.isFinite(heroSlab.root.position.x)) {
        const hx = heroSlab.root.position.x;
        this.camPosTarget.set(hx + 0.24, 7.65, 5.75);
        this.camTargetTarget.set(hx + 0.24, 0.22, -0.08);
        return;
      }
    } else if (this.isolatedFactionId !== null) {
      for (const s of this.slabs) {
        const keepVisible = s.id === this.isolatedFactionId;
        s.root.visible = keepVisible;
        s.calloutSprite.visible = false;
      }
    } else {
      for (const s of this.slabs) {
        s.root.visible = true;
        s.calloutSprite.visible = true;
      }
    }

    if (this.focus === 'all' || this.focus === 'split') {
      this.camPosTarget.copy(this.heroCamPos);
      this.camTargetTarget.copy(this.heroCamTarget);
      return;
    }

    const slab = this.slabs.find((s) => s.id === this.focus);
    if (slab && Number.isFinite(slab.root.position.x)) {
      const x = slab.root.position.x;
      this.camPosTarget.set(x + 1.15, 5.2, 7.6);
      this.camTargetTarget.set(x + 0.1, 0.45, 0.15);
    } else {
      this.camPosTarget.copy(this.heroCamPos);
      this.camTargetTarget.copy(this.heroCamTarget);
    }
  }

  public setMapEventFocus(active: boolean, focusHint?: CameraFocus | null): void {
    const nextHint = focusHint ?? null;
    if (this.mapEventFocusActive === active && this.mapEventFocusHint === nextHint) {
      return;
    }
    this.mapEventFocusActive = active;
    this.mapEventFocusHint = nextHint;
    this.userControlling = false;
    this.camPosStart.copy(this.camPosCurrent);
    this.camTargetStart.copy(this.camTargetCurrent);
    this.camTransitionT = 0;
    this.camTransitionDuration = active ? 0.85 : 0.95;
    this.applyMapCameraTarget();
  }

  public setFocus(focus: CameraFocus): void {
    const safeFocus = typeof focus === 'string' && focus.trim() ? focus.trim() : 'all';
    if (this.coldOpenActive && this.coldOpenCamFocus === safeFocus) {
      return;
    }
    this.clearColdOpenCamera();
    this.focus = safeFocus;
    this.userControlling = false;

    if (
      safeFocus === 'chatgpt' ||
      safeFocus === 'claude' ||
      safeFocus === 'grok' ||
      safeFocus === 'real'
    ) {
      this.streetModelId = safeFocus;
      const m = this.currentModels.find((x) => x.id === safeFocus);
      if (m) {
        const clampedIdx =
          m.eras.length > 0 ? Math.max(0, Math.min(m.eras.length - 1, this.streetEraIndex)) : 0;
        const era = m.eras[clampedIdx] || m.eras[0];
        this.streetWorld.syncState(
          m.id,
          clampedIdx,
          era,
          this.getGroundKind(this.stageMode),
        );
      }
    }

    this.camPosStart.copy(this.camPosCurrent);
    this.camTargetStart.copy(this.camTargetCurrent);
    this.camTransitionT = 0;
    this.applyMapCameraTarget();
  }

  private updateSlabVisuals(ctrl: SlabController, elapsed: number, delta: number): void {
    if (delta > 0 && ctrl.springTimer < 1) {
      ctrl.springTimer = Math.min(1, ctrl.springTimer + delta / 0.85);
    }
    const springFactor = easeOutBack(ctrl.springTimer);

    // Strict Single-Faction Isolation: completely hide non-active slabs (show all ONLY in lineup / multi-faction overview)
    const isIsolatedOut =
      this.stageMode === 'map' &&
      this.isolatedFactionId !== null &&
      this.isolatedFactionId !== ctrl.id;
    ctrl.root.visible = !isIsolatedOut;
    if (isIsolatedOut) {
      ctrl.calloutSprite.visible = false;
      return;
    }

    // Active Speaker Lift & Spotlight Dimming
    const activeSpeaker =
      this.isolatedFactionId ??
      (this.focus === 'chatgpt' ||
      this.focus === 'claude' ||
      this.focus === 'grok' ||
      this.focus === 'real'
        ? this.focus
        : null);
    const activeSpotlight = this.spotlightOverride ?? activeSpeaker;
    const targetDim = activeSpotlight && activeSpotlight !== ctrl.id ? 0.56 : 1.0;
    ctrl.dimFactor = delta > 0 ? THREE.MathUtils.damp(ctrl.dimFactor, targetDim, 5.0, delta) : targetDim;
    const dim = ctrl.dimFactor;

    const isSpeakerSlab = activeSpeaker !== null && activeSpeaker === ctrl.id;
    const isSpotlightedSlab = activeSpotlight !== null && activeSpotlight === ctrl.id;
    const targetHoverLift = isSpeakerSlab ? 0.24 : activeSpeaker ? -0.04 : 0;
    const targetHoverScale = isSpeakerSlab ? 1.06 : activeSpeaker ? 0.965 : 1.0;
    ctrl.hoverLift =
      delta > 0 ? THREE.MathUtils.damp(ctrl.hoverLift, targetHoverLift, 5.2, delta) : targetHoverLift;
    ctrl.hoverScale =
      delta > 0 ? THREE.MathUtils.damp(ctrl.hoverScale, targetHoverScale, 5.2, delta) : targetHoverScale;
    ctrl.root.position.y = Number.isFinite(ctrl.hoverLift) ? ctrl.hoverLift : 0;
    ctrl.root.scale.setScalar(Number.isFinite(ctrl.hoverScale) ? ctrl.hoverScale : 1);

    // Floating callout sprite shown only on multi-slab overview (never on single-faction Beat A)
    ctrl.calloutSprite.visible =
      !this.mapEventFocusActive &&
      this.isolatedFactionId === null &&
      !this.activeClashSpec;
    ctrl.calloutSprite.position.x = 0.05;
    ctrl.calloutSprite.position.y = 2.85 + Math.sin(elapsed * 1.9 + ctrl.root.position.x) * 0.05;
    (ctrl.calloutSprite.material as THREE.SpriteMaterial).opacity =
      activeSpotlight && activeSpotlight !== ctrl.id ? 0.5 : 1.0;

    // Leader idle breathing & aura rotation
    ctrl.leaderGroup.position.y = 0.21 + Math.sin(elapsed * 2.1 + ctrl.root.position.x) * 0.022;
    ctrl.leaderHalo.rotation.z = elapsed * 0.8;
    ctrl.leaderHalo.rotation.y = elapsed * 0.65;
    ctrl.leaderCoreMat.emissiveIntensity = (1.15 + Math.sin(elapsed * 2.8) * 0.25) * dim;

    // Weather Conditions per Slab
    const isDrought = ctrl.curFood < 40;
    const isStorm = ctrl.isStormEra || ctrl.curCrisis > 0.25;
    const isIndustrialBoom = ctrl.curInd >= 75 && ctrl.curEcon >= 75;

    // Terrain color tint (drought brown-amber + Claude stress + spotlight dim)
    if (isDrought) {
      _colorA.setHex(0xc29b68);
    } else if (ctrl.id === 'claude' && ctrl.curStab < 30) {
      _colorA.setHex(0xb8b2a2);
    } else {
      _colorA.setHex(0xffffff);
    }
    _colorA.multiplyScalar(dim);
    ctrl.landMat.color.copy(_colorA);

    // Local Slab Mood Light
    if (isStorm) {
      ctrl.slabLight.color.setHex(0x64748b);
      ctrl.slabLight.intensity = 1.4 * dim;
    } else if (isDrought) {
      ctrl.slabLight.color.setHex(0xf59e0b);
      ctrl.slabLight.intensity = 2.4 * dim;
    } else if (isIndustrialBoom) {
      ctrl.slabLight.color.setHex(0xfdba74);
      ctrl.slabLight.intensity = 2.85 * dim;
    } else {
      ctrl.slabLight.color.setHex(0xfff7ed);
      ctrl.slabLight.intensity = 2.0 * dim;
    }

    // Industrial Boom Sunset Rim Glow
    ctrl.boomLight.intensity = isIndustrialBoom
      ? (2.6 + Math.sin(elapsed * 1.4) * 0.35) * dim
      : 0;

    // Drought Dusty Amber Haze (softly glowing ONLY when spotlighted; never clutter resting slabs)
    const showDroughtHaze = isSpotlightedSlab && isDrought;
    ctrl.droughtHaze.visible = showDroughtHaze;
    ctrl.droughtHazeMat.opacity = showDroughtHaze ? 0.06 * dim : 0;
    ctrl.droughtMotes.forEach((m, i) => {
      m.visible = isDrought;
      if (!isDrought) return;
      m.position.x = -1.2 + ((i * 0.55 + elapsed * 0.22) % 2.4);
      m.position.y = 0.42 + Math.sin(elapsed * 1.8 + i) * 0.12;
    });

    // Storm Clouds + Slanting Rain Streaks
    ctrl.stormClouds.visible = isStorm;
    ctrl.rainLines.visible = isStorm;
    if (isStorm) {
      ctrl.stormClouds.position.x = Math.sin(elapsed * 0.55 + ctrl.root.position.x) * 0.18;
      ctrl.stormCloudMat.opacity = 0.85 * dim;
      ctrl.rainMat.opacity = 0.52 * dim;
      const rainCount = ctrl.rainPositions.length / 6;
      const fall = delta > 0 ? delta * 3.8 : 0;
      for (let i = 0; i < rainCount; i++) {
        let x1 = ctrl.rainPositions[i * 6] - fall * 0.28;
        let y1 = ctrl.rainPositions[i * 6 + 1] - fall;
        const z1 = ctrl.rainPositions[i * 6 + 2];
        if (y1 < 0.25) {
          y1 = 2.3;
          x1 = -1.6 + Math.random() * 3.2;
        }
        ctrl.rainPositions[i * 6] = x1;
        ctrl.rainPositions[i * 6 + 1] = y1;
        ctrl.rainPositions[i * 6 + 3] = x1 - 0.08;
        ctrl.rainPositions[i * 6 + 4] = y1 - 0.28;
        ctrl.rainPositions[i * 6 + 5] = z1 + 0.04;
      }
      ctrl.rainLines.geometry.attributes.position.needsUpdate = true;
    }

    // 1. Industry: Steel Mills + Furnace Cores + Smoke + Salt Lake Skyscrapers + Fiber Lines
    const indSpring = THREE.MathUtils.lerp(ctrl.prevInd, ctrl.tgtInd, springFactor);
    const indNorm = THREE.MathUtils.clamp(indSpring / 100, 0, 1.08);
    ctrl.steelMills.forEach((mill, idx) => {
      const threshold = idx * 0.22;
      const f = THREE.MathUtils.clamp((indNorm - threshold) / 0.36, 0.001, 1.16);
      const baseScale = idx === 0 ? 0.84 : 0.78;
      mill.scale.set(baseScale, baseScale * f, baseScale);
      mill.visible = f > 0.05;
    });
    ctrl.furnaceMats.forEach((fm, idx) => {
      fm.emissiveIntensity = (0.9 + indNorm * 1.5 + Math.sin(elapsed * 4.5 + idx) * 0.35) * dim;
    });
    ctrl.millWindowMats.forEach((wm, idx) => {
      wm.emissiveIntensity =
        (0.42 + indNorm * 1.25 + Math.sin(elapsed * 2.4 + idx) * 0.14) * dim;
    });

    const techNorm = THREE.MathUtils.clamp((indSpring - 46) / 42, 0.001, 1.12);
    const litBoost = THREE.MathUtils.clamp(ctrl.curLit / 100, 0.2, 1.2);
    ctrl.techTowers.forEach((tower, idx) => {
      const stagger = THREE.MathUtils.clamp((techNorm - idx * 0.1) / 0.72, 0.001, 1.14);
      tower.scale.set(1, stagger, 1);
      tower.visible = stagger > 0.04;
    });
    ctrl.techWindowMats.forEach((mat) => {
      mat.emissiveIntensity =
        (0.35 + techNorm * 1.2) *
        (ctrl.id === 'chatgpt' ? 1.2 + litBoost * 0.4 : 1.0) *
        (isIndustrialBoom ? 1.25 : 1.0) *
        dim;
    });

    const fiberActive = ctrl.curEcon >= 45 || ctrl.curInd >= 50;
    ctrl.fiberRouteMat.emissiveIntensity = fiberActive
      ? (0.7 + techNorm * 1.1 + (isIndustrialBoom ? 0.55 : 0) + Math.sin(elapsed * 4.0) * 0.25) * dim
      : 0.06 * dim;
    ctrl.fiberPulses.forEach((fp) => {
      fp.mesh.visible = fiberActive;
      if (!fiberActive) return;
      const rawT = elapsed * fp.speed + fp.phase;
      const t = THREE.MathUtils.clamp(((rawT % 1) + 1) % 1, 0.001, 0.999);
      ctrl.fiberCurve.getPointAt(t, _v3A);
      fp.mesh.position.copy(_v3A);
    });

    const smokeActive = ctrl.curInd >= 26;
    ctrl.smokePuffs.forEach((puff) => {
      puff.mesh.visible = smokeActive;
      if (!smokeActive) return;
      const rawCycle = elapsed * puff.speed + puff.phase;
      const cycle = ((rawCycle % 1) + 1) % 1;
      puff.mesh.position.set(
        puff.origin.x + cycle * puff.driftX,
        puff.origin.y + cycle * 0.85,
        puff.origin.z + cycle * puff.driftZ,
      );
      const sc = (0.4 + cycle * 1.0) * (0.6 + Math.min(1, indNorm) * 0.6);
      puff.mesh.scale.setScalar(sc);
      const mat = puff.mesh.material as THREE.MeshStandardMaterial;
      mat.opacity = Math.sin(cycle * Math.PI) * (ctrl.id === 'grok' ? 0.56 : 0.44);
    });

    // 2. Food & Sundarbans: Golden Paddy Fields + Dynamic Delta Farmland Strips
    const foodNorm = THREE.MathUtils.clamp(ctrl.curFood / 100, 0, 1);
    if (ctrl.curFood < 40) {
      _colorA.setHex(0x6e623d);
      _colorB.setHex(0x8c7d44);
      ctrl.paddyMat.color.lerpColors(_colorA, _colorB, ctrl.curFood / 40);
    } else if (ctrl.curFood < 65) {
      _colorA.setHex(0x529936);
      _colorB.setHex(0xa3be2f);
      ctrl.paddyMat.color.lerpColors(_colorA, _colorB, (ctrl.curFood - 40) / 25);
    } else {
      _colorA.setHex(0xa3be2f);
      _colorB.setHex(0xeab308);
      ctrl.paddyMat.color.lerpColors(_colorA, _colorB, (ctrl.curFood - 65) / 35);
    }
    _colorA.setHex(0x7c6a3e);
    _colorB.setHex(0x16a34a);
    ctrl.farmlandMat.color.lerpColors(_colorA, _colorB, foodNorm).multiplyScalar(dim);

    ctrl.paddyPlots.forEach((plot, idx) => {
      const f = THREE.MathUtils.clamp((foodNorm - idx * 0.03) / 0.42, 0.25, 1.2);
      plot.scale.set(1, 0.48 + f * 0.85, 1);
    });
    ctrl.embankments.scale.y = THREE.MathUtils.clamp(0.4 + foodNorm * 1.05, 0.4, 1.45);

    // 3. Economy: Rotating Cranes + Beacon Lights + Containers + Moving Barges + River Bridge
    const econSpring = THREE.MathUtils.lerp(ctrl.prevEcon, ctrl.tgtEcon, springFactor);
    const econNorm = THREE.MathUtils.clamp(econSpring / 100, 0, 1.08);
    const avgInfra = (ctrl.curEcon + ctrl.curInd) * 0.5;
    ctrl.bridgeGroup.visible = avgInfra >= 48;
    if (ctrl.bridgeGroup.visible) {
      const bridgeScale = THREE.MathUtils.clamp((avgInfra - 46) / 14, 0.15, 1.0);
      ctrl.bridgeGroup.scale.set(1, bridgeScale, 1);
      ctrl.bridgeLampMat.emissiveIntensity =
        (0.55 + THREE.MathUtils.clamp((avgInfra - 48) / 40, 0, 1) * 1.4) * dim;
    }

    ctrl.portCranes.forEach((crane, idx) => {
      const threshold = 0.22 + idx * 0.2;
      const f = THREE.MathUtils.clamp((econNorm - threshold) / 0.28, 0.001, 1.12);
      crane.scale.setScalar(f);
      crane.visible = f > 0.05;
    });
    ctrl.craneBeaconMats.forEach((bm, idx) => {
      bm.emissiveIntensity =
        (0.35 + econNorm * 0.95 + indNorm * 0.65 + Math.sin(elapsed * 3.1 + idx) * 0.18) * dim;
    });
    ctrl.craneTurrets.forEach((turret, idx) => {
      turret.rotation.y = Math.sin(elapsed * 0.65 + idx * 1.8) * 0.55;
    });

    ctrl.containerStacks.forEach((stack, idx) => {
      const threshold = 0.26 + idx * 0.18;
      const f = THREE.MathUtils.clamp((econNorm - threshold) / 0.25, 0.001, 1.12);
      stack.scale.set(1, f, 1);
      stack.visible = f > 0.05;
    });

    ctrl.barges.forEach((barge, idx) => {
      const active = idx === 0 ? ctrl.curEcon >= 25 : ctrl.curEcon >= 52;
      barge.group.visible = active;
      if (!active) return;
      if (delta > 0) {
        const nextT =
          barge.t + delta * barge.speed * (0.55 + Math.min(1, econNorm) * 0.85) * barge.direction;
        barge.t = ((nextT % 1) + 1) % 1;
      }
      const t = THREE.MathUtils.clamp(barge.t, 0.001, 0.999);
      ctrl.riverCurve.getPointAt(t, _v3A);
      ctrl.riverCurve.getTangentAt(t, _v3B);
      barge.group.position.set(_v3A.x, 0.215, _v3A.z);
      if (barge.direction < 0) _v3B.negate();
      barge.group.rotation.y = Math.atan2(_v3B.x, _v3B.z);
    });

    // 4. Crisis & Low Stability (< 35)
    const unrestActive = ctrl.curStab < 35 || ctrl.curCrisis > 0.15;
    const unrestStrength = unrestActive ? THREE.MathUtils.clamp((38 - ctrl.curStab) / 18, 0.45, 1) : 0;

    ctrl.unrestBeacon.visible = unrestStrength > 0.05;
    ctrl.unrestLightMat.emissiveIntensity =
      unrestStrength * (1.25 + Math.sin(elapsed * 7.5) * 0.8);

    // Resting warning dome haze hidden unless this slab is actively spotlighted
    const showWarningHaze = isSpotlightedSlab && unrestActive;
    ctrl.warningHaze.visible = showWarningHaze;
    ctrl.warningHazeMat.opacity = showWarningHaze
      ? (0.08 + Math.sin(elapsed * 3.0) * 0.02) * unrestStrength
      : 0;
    ctrl.warningHazeMat.color.setHex(ctrl.curCrisis > 0.4 ? 0xef4444 : 0xf59e0b);

    ctrl.unrestRings.forEach((ring, idx) => {
      const mat = ring.material as THREE.MeshBasicMaterial;
      if (!unrestActive) {
        mat.opacity = 0;
        ring.visible = false;
        return;
      }
      ring.visible = true;
      const rawPhase = elapsed * 0.85 + idx * 0.5;
      const phase = ((rawPhase % 1) + 1) % 1;
      const s = 0.5 + phase * 2.15;
      ring.scale.set(s, s, 1);
      mat.opacity = (1 - phase) * 0.75 * unrestStrength;
    });

    const crisisPulse = 0.65 + Math.sin(elapsed * 5.2) * 0.35;
    ctrl.crisisRimMat.opacity = ctrl.curCrisis * 0.94 * dim;
    ctrl.crisisRimMat.emissiveIntensity = ctrl.curCrisis * (1.5 + crisisPulse * 1.1) * dim;
    ctrl.coastGlowMat.emissiveIntensity =
      (1.05 + (isIndustrialBoom ? 0.55 : 0) + Math.sin(elapsed * 1.8) * 0.15) * dim;

    ctrl.crisisBadge.visible = ctrl.curCrisis > 0.2;
    if (ctrl.crisisBadge.visible) {
      ctrl.crisisBadge.position.y = 1.44 + Math.sin(elapsed * 3.0) * 0.08;
      ctrl.crisisBadge.rotation.y = elapsed * 1.6;
      ctrl.crisisBadge.scale.setScalar(ctrl.curCrisis);
    }

    // 5. Fortified Border Wall along East West Bengal-Bangladesh Border
    const wallSpring = THREE.MathUtils.lerp(ctrl.prevWall, ctrl.tgtWall, springFactor);
    ctrl.wallGroup.visible = wallSpring > 0.02;
    if (ctrl.wallGroup.visible) {
      ctrl.wallGroup.scale.set(1, THREE.MathUtils.clamp(wallSpring, 0.01, 1.15), 1);
      ctrl.searchlights.forEach((sl, idx) => {
        sl.rotation.y = Math.sin(elapsed * 1.25 + idx * 1.7) * 0.65;
      });
    }

    // 6. Procedural Timelapse Railways (setDrawRange) & InstancedMesh Cities
    const timelinePos = this.streetEraIndex + this.eraProgress;
    for (const rl of ctrl.railLines) {
      const t = THREE.MathUtils.clamp((timelinePos - rl.startEra + 0.15) / 1.15, 0, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      const drawCount = Math.max(0, Math.floor(eased * rl.totalVerts));
      rl.line.geometry.setDrawRange(0, drawCount);
      rl.line.visible = drawCount >= 2;
    }

    if (ctrl.cityMesh && ctrl.citySeeds.length > 0) {
      const infraBoost = 0.65 + ((ctrl.curEcon + ctrl.curInd) / 200) * 1.05;
      for (let i = 0; i < ctrl.citySeeds.length; i++) {
        const seed = ctrl.citySeeds[i];
        const rawT = THREE.MathUtils.clamp((timelinePos - seed.startEra + 0.25) / 1.35, 0, 1);
        const eased = 1 - Math.pow(1 - rawT, 3);
        const h = Math.max(0.0001, seed.targetH * eased * seed.growthRate * infraBoost);
        this._cityDummy.position.set(seed.x, 0.21, seed.z);
        this._cityDummy.scale.set(
          eased > 0.02 ? seed.w : 0.0001,
          h,
          eased > 0.02 ? seed.d : 0.0001,
        );
        this._cityDummy.rotation.set(0, 0, 0);
        this._cityDummy.updateMatrix();
        ctrl.cityMesh.setMatrixAt(i, this._cityDummy.matrix);
      }
      ctrl.cityMesh.instanceMatrix.needsUpdate = true;
    }

    // 7. Interactive Neighbor Border Event Layer (West Bengal 1947 / 1971 / 1996 / 2000s–2026)
    const isBengalBorder = this.region.id === 'westBengal';
    ctrl.borderCutoffLine.visible = isBengalBorder && this.streetEraIndex === 0;
    const showFlow = isBengalBorder && this.streetEraIndex === 2;
    ctrl.borderFlowDots.forEach((dot, idx) => {
      dot.visible = showFlow;
      if (showFlow) {
        const cyc = ((elapsed * 0.55 + idx * 0.25) % 1 + 1) % 1;
        dot.position.x = 1.32 - cyc * 0.58;
        dot.position.z = 1.12 + idx * 0.14;
      }
    });
    ctrl.riverSplitMesh.visible = isBengalBorder && this.streetEraIndex === 5;
    if (ctrl.riverSplitMesh.visible) {
      const pulse = 0.85 + Math.sin(elapsed * 3.8) * 0.25;
      ctrl.riverSplitMesh.scale.set(pulse, 1 + Math.sin(elapsed * 3.8) * 0.35, 1);
      ctrl.riverSplitMat.opacity = 0.55 + Math.sin(elapsed * 3.8) * 0.3;
    }
    ctrl.freightPulseMesh.visible = isBengalBorder && this.streetEraIndex >= 6;
    if (ctrl.freightPulseMesh.visible) {
      const s = 0.8 + ((elapsed * 0.85) % 1) * 1.15;
      ctrl.freightPulseMesh.scale.setScalar(s);
      ctrl.freightPulseMat.opacity = Math.max(0.15, 0.9 - ((elapsed * 0.85) % 1) * 0.75);
      ctrl.freightPulseMat.color.setHex(ctrl.tgtWall > 0.5 ? 0xef4444 : 0x22c55e);
    }

    // 7b. Continental Frontier Borders (Pakistan LoC & Himalayan LAC status by era)
    for (const fl of ctrl.frontierLayers) {
      const st =
        fl.statusByEra[Math.min(fl.statusByEra.length - 1, Math.max(0, this.streetEraIndex))] ??
        'normal';
      if (st === 'conflict') {
        fl.mat.color.setHex(0xef4444);
        fl.mat.opacity = 0.95 * dim;
        fl.beaconMat.color.setHex(0xef4444);
        fl.beaconMat.opacity = 0.95 * dim;
        fl.beacons.forEach((b) => {
          b.visible = true;
          b.scale.setScalar(1.18);
        });
      } else if (st === 'tension') {
        fl.mat.color.setHex(0xf59e0b);
        fl.mat.opacity = 0.78 * dim;
        fl.beaconMat.color.setHex(0xf59e0b);
        fl.beaconMat.opacity = 0.82 * dim;
        fl.beacons.forEach((b) => {
          b.visible = true;
          b.scale.setScalar(0.92);
        });
      } else {
        fl.mat.color.setHex(0x38bdf8);
        fl.mat.opacity = 0.38 * dim;
        fl.beacons.forEach((b) => {
          b.visible = false;
        });
      }
    }
  }

  public resize(): void {
    if (this.disposed) return;
    const rect = this.container.getBoundingClientRect();
    const width = Math.max(rect.width || this.container.clientWidth || 1280, 320);
    const height = Math.max(rect.height || this.container.clientHeight || 720, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    if (this.lineupCamera) {
      this.lineupCamera.aspect = width / height;
      this.lineupCamera.updateProjectionMatrix();
    }
    this.renderer.setPixelRatio(
      this.recordingCaptureActive || this.isSoftwareGl
        ? 1
        : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(width, height);
    this.transitionCanvas.width = Math.round(width);
    this.transitionCanvas.height = Math.round(height);
    if ((this.focus === 'all' || this.focus === 'split') && !this.mapEventFocusActive) {
      this.updateHeroOverviewCamera(false);
    }
  }

  private bindEvents(): void {
    const onResize = () => this.resize();

    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => {
        this.resize();
      });
      this.resizeObserver.observe(this.container);
    }

    const onPointerDown = (e: PointerEvent) => {
      this.pointerDownPos.set(e.clientX, e.clientY);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (this.stageMode !== 'world') return;
      const rect = this.renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );
      const hit = this.sharedWorldStage.pickTerritory(ndc);
      this.sharedWorldStage.setHovered(hit?.territoryId ?? null);
      this.renderer.domElement.style.cursor = hit ? 'pointer' : 'default';
      if (hit && this.onInspectTerritory) {
        this.onInspectTerritory(hit);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (dist > 6) return;

      const rect = this.renderer.domElement.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1,
      );

      if (this.stageMode === 'world') {
        const hit = this.sharedWorldStage.pickTerritory(ndc);
        this.sharedWorldStage.focusTerritory(hit?.territoryId ?? null);
        if (this.onInspectTerritory) {
          this.onInspectTerritory(hit);
        }
        return;
      }

      if (this.stageMode !== 'map' || this.focus === 'split' || !this.onSelectSlab) return;
      this.raycaster.setFromCamera(ndc, this.camera);
      const hits = this.raycaster.intersectObjects(
        this.slabs.map((s) => s.root),
        true,
      );
      if (hits.length > 0) {
        let obj: THREE.Object3D | null = hits[0].object;
        while (obj && !obj.userData.slabId) obj = obj.parent;
        if (obj?.userData.slabId) {
          this.onSelectSlab(obj.userData.slabId as CameraFocus);
        }
      }
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      this.contextLost = true;
      console.warn('[DioramaStage] WebGL context lost — preserving scene state for recovery.');
    };

    const onContextRestored = () => {
      this.contextLost = false;
      console.warn('[DioramaStage] WebGL context restored.');
    };

    window.addEventListener('resize', onResize);
    this.renderer.domElement.addEventListener('pointerdown', onPointerDown);
    this.renderer.domElement.addEventListener('pointermove', onPointerMove);
    this.renderer.domElement.addEventListener('pointerup', onPointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    this.cleanupListeners = () => {
      window.removeEventListener('resize', onResize);
      this.resizeObserver?.disconnect();
      this.resizeObserver = null;
      this.renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      this.renderer.domElement.removeEventListener('pointermove', onPointerMove);
      this.renderer.domElement.removeEventListener('pointerup', onPointerUp);
      this.renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      this.renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
    };
  }

  private cleanupListeners: () => void = () => {};

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private renderScene(delta: number, elapsed: number, anyCrisis: boolean): void {
    const size = this.renderer.getSize(_v2);
    const width = Math.max(1, size.x);
    const height = Math.max(1, size.y);

    if (this.stageMode === 'offices') {
      this.officesWorld.render(
        this.renderer,
        width,
        height,
        elapsed,
        delta,
        this.focus,
        this.shotProgress,
      );
      return;
    }

    if (this.stageMode === 'world') {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, width, height);
      this.sharedWorldStage.update(delta, elapsed, width / height, this.speedMult, this.shotProgress);
      this.renderer.render(this.sharedWorldStage.scene, this.sharedWorldStage.camera);
      return;
    }

    if (
      this.stageMode === 'street' ||
      this.stageMode === 'port' ||
      this.stageMode === 'factory' ||
      this.stageMode === 'delta'
    ) {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, width, height);
      const m = this.currentModels.find((x) => x.id === this.streetModelId) || this.currentModels[0];
      const era = m?.eras[this.streetEraIndex] || m?.eras[0];
      if (era) {
        this.streetWorld.update(delta, elapsed, era, width / height, this.speedMult, this.shotProgress);
      }
      this.renderer.render(this.streetWorld.scene, this.streetWorld.camera);
      return;
    }

    if (this.stageMode === 'lineup' && this.lineupScene && this.lineupCamera) {
      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, width, height);

      const hasShotClock = this.shotProgress !== null;
      const p = hasShotClock ? this.shotProgress! : 0;
      const easeP = hasShotClock ? easeInOutCubic(p) : 0;
      const pushOut = hasShotClock ? 1 - Math.pow(1 - p, 2) : 0;

      // Smooth cinematic orbital sweep + gentle push-in around bar cluster
      const sweepAngle = hasShotClock
        ? THREE.MathUtils.lerp(-0.34, 0.34, easeP)
        : Math.sin(elapsed * 0.25) * 0.28;
      const radius = hasShotClock
        ? THREE.MathUtils.lerp(13.8, 11.4, pushOut)
        : 13.0 + Math.sin(elapsed * 0.2) * 0.4;
      const goalX = Math.sin(sweepAngle) * radius;
      const goalZ = Math.cos(sweepAngle) * radius;
      const goalY = hasShotClock
        ? THREE.MathUtils.lerp(4.65, 3.65, easeP) + Math.cos(elapsed * 0.26) * 0.04
        : 4.2 + Math.cos(elapsed * 0.22) * 0.14;
      const goalFov = hasShotClock
        ? THREE.MathUtils.lerp(33.5, 30.2, pushOut)
        : 32.0 + Math.sin(elapsed * 0.18) * 0.35;

      this.lineupCamCurrent.x = THREE.MathUtils.damp(this.lineupCamCurrent.x, goalX, 3.6, delta);
      this.lineupCamCurrent.y = THREE.MathUtils.damp(this.lineupCamCurrent.y, goalY, 3.6, delta);
      this.lineupCamCurrent.z = THREE.MathUtils.damp(this.lineupCamCurrent.z, goalZ, 3.6, delta);
      this.lineupCamera.position.copy(this.lineupCamCurrent);

      const nextFov = THREE.MathUtils.damp(this.lineupCamera.fov, goalFov, 3.6, delta);
      if (Math.abs(nextFov - this.lineupCamera.fov) > 0.002 || Math.abs(this.lineupCamera.aspect - width / height) > 0.001) {
        this.lineupCamera.fov = nextFov;
        this.lineupCamera.aspect = width / height;
        this.lineupCamera.updateProjectionMatrix();
      }
      this.lineupCamera.lookAt(0, 1.85, 0);

      for (const col of this.lineupColumns) {
        col.curHeight = THREE.MathUtils.damp(col.curHeight, col.tgtHeight, 5.2, delta);
        col.bar.scale.y = col.curHeight;
        col.bar.position.y = 0.16 + col.curHeight / 2;
        col.cap.position.y = 0.16 + col.curHeight + 0.045;
        col.labelSprite.position.y = 0.16 + col.curHeight + 0.72;
        col.labelSprite.visible = !this.hideLineupLabels;
      }

      this.renderer.render(this.lineupScene, this.lineupCamera);
      return;
    }

    // Map Mode (Split-Screen or Full)
    if (this.focus === 'split' && this.slabs.length >= 3) {
      const slabCount = this.slabs.length;
      const subW = Math.floor(width / slabCount);
      this.renderer.setScissorTest(true);
      this.splitCamera.aspect = subW / height;
      this.splitCamera.updateProjectionMatrix();

      const hasSplitClock = this.shotProgress !== null;
      const splitP = hasSplitClock ? this.shotProgress! : 0;
      const splitMono = hasSplitClock
        ? 0.45 * (1 - Math.pow(1 - splitP, 2)) + 0.55 * splitP
        : 0;

      this.slabs.forEach((slab, idx) => {
        const vx = idx * subW;
        const vw = idx === slabCount - 1 ? width - vx : subW;
        this.renderer.setViewport(vx, 0, vw, height);
        this.renderer.setScissor(vx, 0, vw, height);

        const sx = Number.isFinite(slab.root.position.x) ? slab.root.position.x : 0;
        const sy = Number.isFinite(slab.root.position.y) ? slab.root.position.y : 0;
        const breath = Math.sin(elapsed * 0.55 + idx * 1.4) * 0.08 + (hasSplitClock ? 0.14 * Math.sin(splitMono * Math.PI * 0.5) : 0);

        this.splitCamera.position.set(
          sx + 0.95 + breath,
          6.15 + sy - (hasSplitClock ? 0.12 * splitMono : 0) + Math.cos(elapsed * 0.4 + idx) * 0.04,
          (slabCount >= 4 ? 9.4 : 8.15) - (hasSplitClock ? 0.55 * splitMono : 0),
        );
        this.splitCamera.lookAt(sx + 0.05, 0.35 + sy * 0.5, 0.12);
        this.renderer.render(this.scene, this.splitCamera);
      });

      this.renderer.setScissorTest(false);
      this.renderer.setViewport(0, 0, width, height);
      return;
    }

    this.renderer.setScissorTest(false);
    this.renderer.setViewport(0, 0, width, height);

    if (!this.userControlling) {
      this.camera.position.copy(this.camPosCurrent);
    }
    void anyCrisis;
    this.renderer.render(this.scene, this.camera);
  }

  private resolveCalloutLayout(): void {
    if (this.stageMode !== 'map' || this.focus === 'split' || this.slabs.length === 0) return;
    this.camera.updateMatrixWorld();
    const viewW = Math.max(320, this.container.clientWidth || 1280);
    const viewH = Math.max(240, this.container.clientHeight || 720);
    const minGapY = (12 * 2) / viewH; // >= 12px gap in NDC Y
    const minGapX = (10 * 2) / viewW;
    const safeX = 0.94; // safe horizontal viewport margin (NDC)
    const safeTopY = 0.85;
    const maxTagPx = 190;

    // Camera right & up vectors for estimating projected sprite half-extents
    this._calloutRight.set(1, 0, 0).applyQuaternion(this.camera.quaternion).normalize();
    this._calloutUp.set(0, 1, 0).applyQuaternion(this.camera.quaternion).normalize();

    const rects: Array<{
      ctrl: SlabController;
      cx: number;
      cy: number;
      ndcZ: number;
      halfW: number;
      halfH: number;
      origX: number;
      origY: number;
    }> = [];

    for (const ctrl of this.slabs) {
      if (!ctrl.root.visible || !ctrl.calloutSprite.visible) continue;
      ctrl.calloutSprite.scale.set(ctrl.calloutBaseW, ctrl.calloutBaseH, 1);
      ctrl.root.updateMatrixWorld(true);
      ctrl.calloutSprite.getWorldPosition(this._calloutProj);

      const baseHalfWorldW = (ctrl.calloutBaseW * ctrl.root.scale.x) / 2;
      const baseHalfWorldH = (ctrl.calloutBaseH * ctrl.root.scale.y) / 2;

      this._calloutEdge.copy(this._calloutProj).addScaledVector(this._calloutRight, baseHalfWorldW);
      this._calloutEdge.project(this.camera);
      const edgeX = this._calloutEdge.x;

      this._calloutEdge.copy(this._calloutProj).addScaledVector(this._calloutUp, baseHalfWorldH);
      this._calloutEdge.project(this.camera);
      const edgeY = this._calloutEdge.y;

      this._calloutProj.project(this.camera);
      if (this._calloutProj.z < -1 || this._calloutProj.z > 1) continue;

      let halfW = Math.abs(edgeX - this._calloutProj.x);
      let halfH = Math.abs(edgeY - this._calloutProj.y);

      // Strictly cap rendered screen width per tag at <= 160px
      const screenPxW = halfW * viewW;
      if (screenPxW > maxTagPx && screenPxW > 1) {
        const shrink = maxTagPx / screenPxW;
        ctrl.calloutSprite.scale.set(ctrl.calloutBaseW * shrink, ctrl.calloutBaseH * shrink, 1);
        halfW *= shrink;
        halfH *= shrink;
      }

      // Clamp horizontally inside safe viewport margin so leftmost/rightmost tags never clip
      let cx = this._calloutProj.x;
      if (cx - halfW < -safeX) cx = -safeX + halfW;
      if (cx + halfW > safeX) cx = safeX - halfW;

      rects.push({
        ctrl,
        cx,
        cy: this._calloutProj.y,
        ndcZ: this._calloutProj.z,
        halfW,
        halfH,
        origX: this._calloutProj.x,
        origY: this._calloutProj.y,
      });
    }

    // Sort left-to-right and resolve any overlapping pairs across 2 passes
    rects.sort((a, b) => a.cx - b.cx);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
          const a = rects[i];
          const b = rects[j];
          const overlapX = a.halfW + b.halfW + minGapX - Math.abs(a.cx - b.cx);
          const overlapY = a.halfH + b.halfH + minGapY - Math.abs(a.cy - b.cy);
          if (overlapX > 0 && overlapY > 0) {
            b.cy = a.cy + a.halfH + b.halfH + minGapY;
          }
        }
        if (rects[i].cy + rects[i].halfH > safeTopY) {
          rects[i].cy = safeTopY - rects[i].halfH;
        }
      }
    }

    // Apply only the adjusted screen-space positions back into each slab's local space
    for (const r of rects) {
      if (Math.abs(r.cx - r.origX) > 0.0005 || Math.abs(r.cy - r.origY) > 0.0005) {
        this._calloutProj.set(r.cx, r.cy, r.ndcZ).unproject(this.camera);
        r.ctrl.root.worldToLocal(this._calloutProj);
        r.ctrl.calloutSprite.position.x = this._calloutProj.x;
        r.ctrl.calloutSprite.position.y = this._calloutProj.y;
      }
    }
  }

  private startLoop(): void {
    const tick = () => {
      if (this.disposed) return;

      try {
        if (!this.contextLost && !this.renderPaused) {
          const rawDelta = this.clock.getDelta();
          const delta = Number.isFinite(rawDelta) ? Math.min(Math.max(rawDelta, 0), 0.05) : 0.016;
          const rawElapsed = this.clock.getElapsedTime();
          const elapsed = Number.isFinite(rawElapsed) ? rawElapsed : 0;

          if (this.stageMode === 'map' && this.lightingPreset === 'dark') {
            this.atmosphere?.update(elapsed, this.lowestStability);
            const fog = this.scene.fog as THREE.FogExp2;
            const crisisNorm = THREE.MathUtils.clamp((45 - this.lowestStability) / 25, 0, 1);
            _colorA.setHex(0x070b15);
            _colorB.setHex(0x1b0b12);
            fog.color.lerpColors(_colorA, _colorB, crisisNorm);
            fog.density = THREE.MathUtils.lerp(0.014, 0.022, crisisNorm);
            if (this.rimLight) {
              this.rimLight.color.setHex(crisisNorm > 0.45 ? 0xf87171 : 0x60a5fa);
            }

            if (this.dustPoints && this.dustPositions) {
              const count = this.dustPositions.length / 3;
              for (let i = 0; i < count; i++) {
                this.dustPositions[i * 3 + 1] += delta * 0.11;
                this.dustPositions[i * 3] += Math.sin(elapsed * 0.4 + i) * delta * 0.04;
                if (this.dustPositions[i * 3 + 1] > 6.8) {
                  this.dustPositions[i * 3 + 1] = 0.25;
                }
              }
              this.dustPoints.geometry.attributes.position.needsUpdate = true;
            }
          }

          let anyCrisis = false;
          for (const ctrl of this.slabs) {
            ctrl.curInd = THREE.MathUtils.damp(ctrl.curInd, ctrl.tgtInd, 4.2, delta);
            ctrl.curFood = THREE.MathUtils.damp(ctrl.curFood, ctrl.tgtFood, 4.2, delta);
            ctrl.curEcon = THREE.MathUtils.damp(ctrl.curEcon, ctrl.tgtEcon, 4.2, delta);
            ctrl.curStab = THREE.MathUtils.damp(ctrl.curStab, ctrl.tgtStab, 4.2, delta);
            ctrl.curLit = THREE.MathUtils.damp(ctrl.curLit, ctrl.tgtLit, 4.2, delta);
            ctrl.curWall = THREE.MathUtils.damp(ctrl.curWall, ctrl.tgtWall, 5.5, delta);
            ctrl.curCrisis = THREE.MathUtils.damp(ctrl.curCrisis, ctrl.tgtCrisis, 5.0, delta);
            if (ctrl.curCrisis > 0.35) anyCrisis = true;
            this.updateSlabVisuals(ctrl, elapsed, delta);
          }

          // Update Full Asian Theater 3D map & Live Miniature 3D Battles
          this.syncAsianTheaterAnchor();
          const factionColors: Record<string, string> = {};
          for (const m of this.currentModels) {
            factionColors[m.id.toLowerCase()] = m.color;
            factionColors[m.name.toLowerCase()] = m.color;
          }
          this.asianTheater.applyRegionStates(this.activeRegionStates, factionColors, elapsed);
          this.asianTheater.update(delta);
          this.miniBattle.update(this.shotProgress ?? 0.5, this.shotElapsedSec || elapsed);

          if (this.stageMode === 'map' && !this.userControlling && this.focus !== 'split') {
            // Hybrid monotonic progression (ease-out + steady linear tail) so long holds never stall
            const hasShotClock = this.shotProgress !== null;
            const p = hasShotClock ? this.shotProgress! : 0;
            const shotMonoProgress = hasShotClock
              ? 0.45 * (1 - Math.pow(1 - p, 2)) + 0.55 * p
              : 0;
            // On long shots (> 6s), alternate subtle punch-in & banking angle shift every ~4.0s
            const isLongShot = this.shotDurationSec > 6.0;
            const beatIdx = isLongShot ? Math.floor(this.shotElapsedSec / 4.0) : 0;
            const beatSign = beatIdx % 2 === 0 ? 1 : -1;
            const beatPunch = isLongShot && beatIdx > 0 ? (beatIdx % 2 === 1 ? -0.75 : -0.35) : 0;

            const targetFov = hasShotClock
              ? 35.0 -
                (this.activeClashSpec ? 2.4 : this.focus === 'all' ? 1.55 : 1.35) * shotMonoProgress +
                (isLongShot && beatIdx % 2 === 1 ? -1.4 : 0)
              : 35.0 + Math.sin(elapsed * 0.2) * 0.3;

            const nextFov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4.2, delta);
            if (Math.abs(nextFov - this.camera.fov) > 0.002) {
              this.camera.fov = nextFov;
              this.camera.updateProjectionMatrix();
            }

            if (this.camTransitionT < 1 && delta > 0) {
              this.camTransitionT = Math.min(
                1,
                this.camTransitionT + delta / Math.max(0.18, this.camTransitionDuration),
              );
              // Snappy 0.38s ease-out cubic swoop on shot entry
              const ease = this.droneCamEaseOutCubic
                ? 1 - Math.pow(1 - this.camTransitionT, 3)
                : easeInOutCubic(this.camTransitionT);
              this.camPosCurrent.lerpVectors(this.camPosStart, this.camPosTarget, ease);
              this.camTargetCurrent.lerpVectors(this.camTargetStart, this.camTargetTarget, ease);
            } else if (this.coldOpenActive) {
              const pushScale = hasShotClock ? shotMonoProgress : 1;
              const goalZ = Math.max(
                5.2,
                this.camPosTarget.z + this.coldOpenPushZSpeed * 2.2 * pushScale,
              );
              const goalY = Math.max(
                3.4,
                this.camPosTarget.y + this.coldOpenPushYSpeed * 2.2 * pushScale,
              );
              const swayX = Math.sin(elapsed * 0.36) * 0.14;
              this.camPosCurrent.x = THREE.MathUtils.damp(
                this.camPosCurrent.x,
                this.camPosTarget.x + swayX,
                4.5,
                delta,
              );
              this.camPosCurrent.y = THREE.MathUtils.damp(this.camPosCurrent.y, goalY, 4.5, delta);
              this.camPosCurrent.z = THREE.MathUtils.damp(this.camPosCurrent.z, goalZ, 4.5, delta);
              this.camTargetCurrent.lerp(this.camTargetTarget, 1 - Math.exp(-5.2 * delta));
            } else if (this.activeClashSpec && this.droneFocalWorldXZ) {
              // Low-altitude continuous banking drone orbit around live 3D battle
              const tDrive = hasShotClock ? this.shotElapsedSec : elapsed;
              const orbitAngle =
                (this.activeClashSpec.droneView ? 0.28 : 0.2) * Math.sin(tDrive * 0.55) +
                beatSign * (beatIdx > 0 ? 0.34 : 0);
              const baseDx = this.camPosTarget.x - this.camTargetTarget.x;
              const baseDz = this.camPosTarget.z - this.camTargetTarget.z;
              const radius = Math.max(1.8, Math.hypot(baseDx, baseDz) - 0.55 * shotMonoProgress + beatPunch * 0.45);
              const baseAng = Math.atan2(baseDx, baseDz);
              const curAng = baseAng + orbitAngle;
              const goalX = this.camTargetTarget.x + Math.sin(curAng) * radius;
              const goalZ = this.camTargetTarget.z + Math.cos(curAng) * radius;
              const goalY = Math.max(2.35, this.camPosTarget.y - 0.35 * shotMonoProgress + Math.sin(tDrive * 0.7) * 0.14);

              this.camPosCurrent.x = THREE.MathUtils.damp(this.camPosCurrent.x, goalX, 4.4, delta);
              this.camPosCurrent.y = THREE.MathUtils.damp(this.camPosCurrent.y, goalY, 4.4, delta);
              this.camPosCurrent.z = THREE.MathUtils.damp(this.camPosCurrent.z, goalZ, 4.4, delta);
              this.camTargetCurrent.lerp(this.camTargetTarget, 1 - Math.exp(-5.0 * delta));
            } else if (this.mapEventFocusActive) {
              // Single hero map framing with smooth ease-in/out pan + push-in tied to shotProgress (0..1)
              const easeInOut = hasShotClock ? easeInOutCubic(p) : 0;
              const panX = hasShotClock
                ? 0.44 * Math.sin((easeInOut - 0.5) * Math.PI * 0.85) +
                  Math.sin(elapsed * 0.34) * 0.09 +
                  beatSign * (beatIdx > 0 ? 0.48 : 0)
                : Math.sin(elapsed * 0.25) * 0.2;
              const dollyZ = hasShotClock ? -1.05 * easeInOut + beatPunch : Math.sin(elapsed * 0.2) * 0.18;
              const dollyY = hasShotClock ? -0.48 * easeInOut + beatPunch * 0.3 : Math.cos(elapsed * 0.18) * 0.08;

              const safeGoalZ = Math.max(4.0, this.camPosTarget.z + dollyZ);
              const safeGoalY = Math.max(4.8, this.camPosTarget.y + dollyY);

              this.camPosCurrent.x = THREE.MathUtils.damp(
                this.camPosCurrent.x,
                this.camPosTarget.x + panX,
                4.2,
                delta,
              );
              this.camPosCurrent.y = THREE.MathUtils.damp(
                this.camPosCurrent.y,
                safeGoalY,
                4.2,
                delta,
              );
              this.camPosCurrent.z = THREE.MathUtils.damp(
                this.camPosCurrent.z,
                safeGoalZ,
                4.2,
                delta,
              );
              this.camTargetCurrent.lerp(this.camTargetTarget, 1 - Math.exp(-4.6 * delta));
            } else {
              // Continuous low-altitude glide & banking orbit (never static; shifts every ~4s on >6s shots)
              const tDrive = hasShotClock ? this.shotElapsedSec : elapsed;
              const orbitX = hasShotClock
                ? (this.focus === 'all' ? 0.72 : 0.55) * Math.sin(shotMonoProgress * Math.PI * 0.65) +
                  Math.sin(tDrive * 0.42) * 0.18 +
                  beatSign * (beatIdx > 0 ? 0.55 : 0)
                : Math.sin(elapsed * 0.28) * (this.focus === 'all' ? 0.48 : 0.32);
              const dollyZ = hasShotClock
                ? (this.focus === 'all' ? -1.2 : -0.88) * shotMonoProgress + beatPunch
                : Math.sin(elapsed * 0.21) * 0.24;
              const dollyY = hasShotClock
                ? (this.focus === 'all' ? -0.3 : -0.24) * shotMonoProgress + beatPunch * 0.25
                : Math.cos(elapsed * 0.19) * 0.08;

              const safeGoalZ = Math.max(4.6, this.camPosTarget.z + dollyZ);
              const safeGoalY = Math.max(3.2, this.camPosTarget.y + dollyY);

              this.camPosCurrent.x = THREE.MathUtils.damp(
                this.camPosCurrent.x,
                this.camPosTarget.x + orbitX,
                3.8,
                delta,
              );
              this.camPosCurrent.y = THREE.MathUtils.damp(
                this.camPosCurrent.y,
                safeGoalY,
                3.8,
                delta,
              );
              this.camPosCurrent.z = THREE.MathUtils.damp(
                this.camPosCurrent.z,
                safeGoalZ,
                3.8,
                delta,
              );
              this.camTargetCurrent.lerp(this.camTargetTarget, 1 - Math.exp(-4.2 * delta));
            }

            // Brief damped micro-shake (2-4px screen equivalent, 0.22s decay) on explosions, border flips, stamps
            this._shakeOffset.set(0, 0, 0);
            if (this.shakeTimer > 0 && delta > 0) {
              this.shakeTimer = Math.max(0, this.shakeTimer - delta);
              const decay = (this.shakeTimer / 0.22) * (this.shakeTimer / 0.22);
              const amp = 0.065 * this.shakeIntensity * decay;
              this._shakeOffset.set(
                Math.sin(elapsed * 68) * amp,
                Math.cos(elapsed * 83) * amp * 0.75,
                Math.sin(elapsed * 54) * amp * 0.4,
              );
            }

            if (
              Number.isFinite(this.camPosCurrent.x) &&
              Number.isFinite(this.camPosCurrent.y) &&
              Number.isFinite(this.camPosCurrent.z)
            ) {
              this.camera.position.copy(this.camPosCurrent).add(this._shakeOffset);
            }
            if (
              Number.isFinite(this.camTargetCurrent.x) &&
              Number.isFinite(this.camTargetCurrent.y) &&
              Number.isFinite(this.camTargetCurrent.z)
            ) {
              this.controls.target.copy(this.camTargetCurrent);
            }
            this.controls.update();
          } else if (this.stageMode === 'map' && this.userControlling) {
            this.camPosCurrent.copy(this.camera.position);
            this.camTargetCurrent.copy(this.controls.target);
            this.controls.dampingFactor = 1 - Math.exp(-4.5 * delta);
            this.controls.update();
          }

          this.updateHorizonArch(elapsed, delta);
          this.resolveCalloutLayout();

          if (this.pendingStageMode !== null) {
            const nextMode = this.pendingStageMode;
            this.pendingStageMode = null;
            if (this.transitionCtx) {
              this.renderScene(delta, elapsed, anyCrisis);
              try {
                const tw = Math.max(1, this.transitionCanvas.width);
                const th = Math.max(1, this.transitionCanvas.height);
                this.transitionCtx.clearRect(0, 0, tw, th);
                this.transitionCtx.drawImage(this.renderer.domElement, 0, 0, tw, th);
                this.transitionCanvas.style.transition = 'none';
                this.transitionCanvas.style.opacity = '1';
                // Trigger composite fade-out over 300ms ease-out starting on the next paint
                void this.transitionCanvas.offsetWidth;
                this.transitionCanvas.style.transition =
                  'opacity 300ms cubic-bezier(0.22, 1, 0.36, 1)';
                this.transitionCanvas.style.opacity = '0';
                if (this.transitionClearTimerId !== null) {
                  window.clearTimeout(this.transitionClearTimerId);
                }
                this.transitionClearTimerId = window.setTimeout(() => {
                  this.transitionClearTimerId = null;
                  if (this.transitionCtx) {
                    this.transitionCtx.clearRect(
                      0,
                      0,
                      this.transitionCanvas.width,
                      this.transitionCanvas.height,
                    );
                  }
                }, 340);
              } catch {
                // Ignore transient crossfade canvas draw error
              }
            }
            this.stageMode = nextMode;
          }

          this.renderScene(delta, elapsed, anyCrisis);
          this.emitProjectedOverlay();
        }
      } catch (err) {
        console.warn('[DioramaStage] Render frame warning:', err);
      }

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };

    if (this.isSoftwareGl) {
      try {
        this.renderScene(0, 0, false);
      } catch (err) {
        console.warn('[DioramaStage] Initial render warning:', err);
      }
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.controls.dispose();
    this.disposeHorizonArch();
    this.disposeLineupScene();
    this.atmosphere?.dispose();
    this.asianTheater.dispose();
    this.miniBattle.dispose();
    this.streetWorld.dispose();
    this.officesWorld.dispose();
    this.sharedWorldStage.dispose();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
        const renderable = obj as THREE.Mesh | THREE.Line;
        renderable.geometry?.dispose();
        if (Array.isArray(renderable.material)) {
          renderable.material.forEach((m) => m.dispose());
        } else {
          renderable.material?.dispose();
        }
      }
    });

    this.disposableGeometries.forEach((g) => g.dispose());
    this.disposableMaterials.forEach((m) => m.dispose());
    this.disposableTextures.forEach((t) => t.dispose());
    this.pmremEnv.dispose();
    this.renderer.dispose();

    if (this.transitionClearTimerId !== null) {
      window.clearTimeout(this.transitionClearTimerId);
      this.transitionClearTimerId = null;
    }
    if (this.transitionCanvas.parentNode === this.container) {
      this.container.removeChild(this.transitionCanvas);
    }

    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
