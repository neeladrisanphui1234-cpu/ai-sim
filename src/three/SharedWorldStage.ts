import * as THREE from 'three';
import {
  SharedWorldOwner,
  SharedWorldRouteType,
  TerritoryEraOverride,
  WorldBiomeTag,
  WorldConfig,
  WorldConfigHotspot,
  WorldConfigRoute,
  WorldConflictEvent,
  WorldStyleMode,
} from '../types/episode';
import { createShapeFromXZ } from './bengalGeo';
import {
  AtmosphereDome,
  createAtmosphereDome,
  createHotspotShockwaveMaterial,
  createRegionLabelTexture,
  drawDynamicCalloutPill,
} from './atmosphereShader';

export interface SharedWorldInspection {
  territoryId: string;
  label: string;
  owner: SharedWorldOwner;
  ownerLabel: string;
  isChokepoint: boolean;
  resourceLabel?: string;
  pill: string;
  statusNote: string;
  isCrisis: boolean;
  role: string;
  activeRoutes: { label: string; type: SharedWorldRouteType }[];
}

interface TerritoryRuntime {
  id: string;
  name: string;
  defaultOwner: SharedWorldOwner;
  factionColor?: string;
  isNeutralZone: boolean;
  resourceLabel?: string;
  role: string;
  eraOverrides?: Record<number, TerritoryEraOverride>;
  centroid: THREE.Vector2;
  topY: number;
  mesh: THREE.Mesh;
  topMat: THREE.MeshStandardMaterial;
  outlineLine: THREE.LineLoop;
  outlineMat: THREE.LineBasicMaterial | THREE.LineDashedMaterial;
  retroStepLine: THREE.LineLoop;
  retroStepMat: THREE.LineBasicMaterial;
  retroMarker: THREE.Mesh | null;
  retroMarkerMat: THREE.MeshBasicMaterial | null;
  hatchedTex: THREE.CanvasTexture | null;
  solidTex: THREE.CanvasTexture;
  retroTex: THREE.CanvasTexture;
  lowBiomeGroup: THREE.Group;
  tallBiomeGroup: THREE.Group;
  fortGroup: THREE.Group;
  blockadeGroup: THREE.Group;
  blockadeMat: THREE.MeshBasicMaterial;
  waterGroup: THREE.Group;
  waterMat: THREE.MeshStandardMaterial;
  pillSprite: THREE.Sprite | null;
  pillCanvas: HTMLCanvasElement | null;
  pillTex: THREE.CanvasTexture | null;
  activeOwner: SharedWorldOwner;
  activePill: string;
  activeStatusNote: string;
  isCrisis: boolean;
  isFortified: boolean;
  hasBlockadeRing: boolean;
  hasWaterShimmer: boolean;
  slideOffset: THREE.Vector3;
  baseHex: number;
}

interface RouteRuntime {
  def: WorldConfigRoute;
  curve: THREE.CatmullRomCurve3;
  group: THREE.Group;
  tubeMesh: THREE.Mesh | null;
  dashedAirLine: THREE.Line | null;
  lineMat: THREE.MeshStandardMaterial;
  airLineMat: THREE.LineDashedMaterial | null;
  movers: THREE.Object3D[];
  activeType: SharedWorldRouteType | null;
}

interface HotspotParticle {
  mesh: THREE.Mesh;
  angle: number;
  radius: number;
  phase: number;
  speed: number;
}

interface HotspotRuntime {
  def: WorldConfigHotspot;
  group: THREE.Group;
  shockwaveMat: THREE.ShaderMaterial;
  beaconMesh: THREE.Mesh;
  particles: HotspotParticle[];
}

interface ConflictProjectile {
  mesh: THREE.Mesh;
  dir: 1 | -1;
  phase: number;
}

interface ConflictSmoke {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  origin: THREE.Vector3;
  phase: number;
}

interface ConflictRuntime {
  def: WorldConflictEvent;
  group: THREE.Group;
  fromT: TerritoryRuntime;
  targetT: TerritoryRuntime | null;
  // Secession
  flagSprite?: THREE.Sprite;
  clashSprite?: THREE.Sprite;
  // Bombardment
  arcCurve?: THREE.CatmullRomCurve3;
  projectiles?: ConflictProjectile[];
  impactFlashes?: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; end: 0 | 1 }[];
  // Civil War
  crackGroup?: THREE.Group;
  halfA?: THREE.Mesh;
  halfB?: THREE.Mesh;
  casualtySprite?: THREE.Sprite;
  // Shared smoke/fire + Merge golden pulse
  smokes?: ConflictSmoke[];
  mergePulseRing?: THREE.Mesh;
  mergePulseMat?: THREE.MeshBasicMaterial;
}

const OWNER_COLORS: Record<SharedWorldOwner, { hex: number; css: string; label: string }> = {
  chatgpt: { hex: 0x3b82f6, css: '#3b82f6', label: 'ChatGPT' },
  claude: { hex: 0xf59e0b, css: '#f59e0b', label: 'Claude' },
  grok: { hex: 0xef4444, css: '#ef4444', label: 'Grok' },
  neutral: { hex: 0xeab308, css: '#eab308', label: 'Neutral / Contested' },
};

const _v3 = new THREE.Vector3();
const _v3Tan = new THREE.Vector3();
const _fogCalmColor = new THREE.Color(0x0b1220);
const _fogCrisisColor = new THREE.Color(0x1f0d15);

function computePolygonCentroid(pts: [number, number][]): THREE.Vector2 {
  let sx = 0;
  let sz = 0;
  for (const [x, z] of pts) {
    sx += x;
    sz += z;
  }
  const n = Math.max(1, pts.length);
  return new THREE.Vector2(sx / n, sz / n);
}

function insetPolygon(pts: [number, number][], factor = 0.962): [number, number][] {
  const c = computePolygonCentroid(pts);
  return pts.map(([x, z]) => [c.x + (x - c.x) * factor, c.y + (z - c.y) * factor]);
}

function createSteppedBorderPoints(
  pts: [number, number][],
  y: number,
  step = 0.2,
): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  if (pts.length < 2) return out;
  const quant = (v: number) => Math.round(v / step) * step;

  for (let i = 0; i < pts.length; i++) {
    const [ax, az] = pts[i];
    const [bx, bz] = pts[(i + 1) % pts.length];
    const dist = Math.hypot(bx - ax, bz - az);
    const segs = Math.max(1, Math.round(dist / step));
    let curX = quant(ax);
    let curZ = quant(az);
    out.push(new THREE.Vector3(curX, y, curZ));

    for (let s = 1; s <= segs; s++) {
      const t = s / segs;
      const nx = quant(ax + (bx - ax) * t);
      const nz = quant(az + (bz - az) * t);
      if (Math.abs(nx - curX) > 0.001) {
        out.push(new THREE.Vector3(nx, y, curZ));
        curX = nx;
      }
      if (Math.abs(nz - curZ) > 0.001) {
        out.push(new THREE.Vector3(curX, y, nz));
        curZ = nz;
      }
    }
  }
  return out;
}

function easeInOutCubic(t: number): number {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function staggeredWindow(progress: number, start: number, end: number): number {
  const t = THREE.MathUtils.clamp((progress - start) / Math.max(0.01, end - start), 0, 1);
  return easeOutBack(t);
}

function createTacticalTileTexture(hexCss: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = hexCss;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(11, 18, 32, 0.25)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 175);
  grad.addColorStop(0, 'rgba(255,255,255,0.1)');
  grad.addColorStop(1, 'rgba(0,0,0,0.22)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createRetroPixelTileTexture(hexCss: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#090f1c';
  ctx.fillRect(0, 0, 128, 128);

  // Crisp retro dithered pixel grid & scanlines
  ctx.fillStyle = hexCss;
  ctx.globalAlpha = 0.28;
  ctx.fillRect(0, 0, 128, 128);
  ctx.globalAlpha = 0.65;
  for (let y = 0; y < 128; y += 8) {
    for (let x = 0; x < 128; x += 8) {
      if ((x / 8 + y / 8) % 2 === 0) {
        ctx.fillRect(x + 1, y + 1, 5, 5);
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(2, 6, 23, 0.72)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 128; i += 16) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function drawRetroMonospacePill(
  canvas: HTMLCanvasElement,
  text: string,
  accentColor: string,
  isCrisis: boolean,
  subLabel?: string,
): number {
  const ctx = canvas.getContext('2d')!;
  const h = canvas.height;
  ctx.font = '700 24px "JetBrains Mono", monospace';
  const mainW = ctx.measureText(`[${text}]`).width;
  let subW = 0;
  if (subLabel) {
    ctx.font = '600 17px "JetBrains Mono", monospace';
    subW = ctx.measureText(`> ${subLabel}`).width;
  }
  const targetW = Math.min(1024, Math.max(320, Math.ceil(Math.max(mainW, subW) + 84)));
  if (canvas.width !== targetW) canvas.width = targetW;
  const w = canvas.width;
  ctx.clearRect(0, 0, w, h);

  const border = isCrisis ? '#ef4444' : accentColor;
  ctx.fillStyle = isCrisis ? 'rgba(38, 6, 10, 0.96)' : 'rgba(4, 10, 20, 0.96)';
  ctx.fillRect(8, 8, w - 16, h - 16);

  ctx.lineWidth = 4;
  ctx.strokeStyle = border;
  ctx.strokeRect(8, 8, w - 16, h - 16);

  // Blink-style square LED block on left
  ctx.fillStyle = border;
  ctx.fillRect(20, 24, 14, h - 48);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isCrisis ? '#fecaca' : '#e2e8f0';
  ctx.font = '700 22px "JetBrains Mono", monospace';
  ctx.fillText(`[${text}]`, 46, subLabel ? h * 0.36 : h * 0.5);

  if (subLabel) {
    ctx.fillStyle = border;
    ctx.font = '600 16px "JetBrains Mono", monospace';
    ctx.fillText(`> ${subLabel}`, 46, h * 0.7);
  }
  return w / h;
}

function createConflictBadgeTexture(
  kind: 'fist_flag' | 'swords' | 'casualty',
  label: string,
  colorCss: string,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);

  if (kind === 'casualty') {
    ctx.fillStyle = 'rgba(32, 6, 10, 0.94)';
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.fillRect(22, 34, 212, 56);
    ctx.strokeRect(22, 34, 212, 56);
    ctx.fillStyle = '#fca5a5';
    ctx.font = '800 24px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 62, 194);
  } else if (kind === 'swords') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
    ctx.beginPath();
    ctx.arc(128, 64, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Crossed blades + spark
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(98, 92);
    ctx.lineTo(158, 36);
    ctx.moveTo(158, 92);
    ctx.lineTo(98, 36);
    ctx.stroke();

    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(128, 64, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Secession flag + raised fist emblem
    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.fillRect(24, 18, 208, 92);
    ctx.strokeStyle = colorCss;
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 18, 208, 92);

    // Flag pole & pennant
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(48, 32, 6, 62);
    ctx.fillStyle = colorCss;
    ctx.beginPath();
    ctx.moveTo(54, 34);
    ctx.lineTo(104, 46);
    ctx.lineTo(54, 58);
    ctx.closePath();
    ctx.fill();

    // Fist/Star symbol + label
    ctx.fillStyle = '#fef08a';
    ctx.font = '800 20px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(label || 'SECEDE', 110, 64, 114);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createHatchedNeutralTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = 'rgba(250, 204, 21, 0.45)';
  ctx.lineWidth = 8;
  for (let i = -256; i < 512; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i + 256, 256);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function buildMiniPlaneMesh(colorHex: number): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.75,
    roughness: 0.3,
  });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 5), mat);
  body.rotation.x = Math.PI / 2;
  g.add(body);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.015, 0.07), mat);
  wing.position.z = -0.02;
  g.add(wing);
  return g;
}

function buildStaggeredBiomeProps(
  biomes: WorldBiomeTag[] | undefined,
  ownerColorHex: number,
): { lowGroup: THREE.Group; tallGroup: THREE.Group } {
  const lowGroup = new THREE.Group();
  const tallGroup = new THREE.Group();
  if (!biomes || biomes.length === 0) return { lowGroup, tallGroup };

  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6, metalness: 0.4 });
  const accentMat = new THREE.MeshStandardMaterial({
    color: ownerColorHex,
    emissive: ownerColorHex,
    emissiveIntensity: 0.4,
    roughness: 0.45,
  });

  if (biomes.includes('industrial')) {
    for (let i = 0; i < 2; i++) {
      const ox = (i - 0.5) * 0.36;
      const hall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.18), darkMetal);
      hall.position.set(ox, 0.07, 0.05);
      hall.castShadow = true;
      lowGroup.add(hall);
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.036, 0.28, 6), accentMat);
      stack.position.set(ox + 0.06, 0.14, -0.03);
      tallGroup.add(stack);
    }
  }
  if (biomes.includes('mountain')) {
    const peakMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, flatShading: true });
    for (const [ox, oz, h] of [
      [-0.22, -0.22, 0.26],
      [0.14, -0.26, 0.32],
    ]) {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, h, 5), peakMat);
      cone.position.set(ox, h / 2, oz);
      cone.castShadow = true;
      tallGroup.add(cone);
    }
  }
  if (biomes.includes('farmland')) {
    const cropMat = new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.82 });
    for (let r = 0; r < 3; r++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.08), cropMat);
      strip.position.set((r - 1) * 0.15, 0.015, 0.18);
      lowGroup.add(strip);
    }
  }
  if (biomes.includes('coast')) {
    const quay = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.05, 0.16), darkMetal);
    quay.position.set(-0.2, 0.025, 0.24);
    lowGroup.add(quay);

    const crane = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.04), accentMat);
    crane.position.set(-0.2, 0.12, 0.24);
    tallGroup.add(crane);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.03, 0.03), accentMat);
    arm.position.set(-0.12, 0.23, 0.24);
    tallGroup.add(arm);
  }
  return { lowGroup, tallGroup };
}

export class SharedWorldStage {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  private worldData: WorldConfig;
  private styleMode: WorldStyleMode = 'table';
  private boardGroup: THREE.Group;
  private atmosphere: AtmosphereDome;
  private rimLight: THREE.DirectionalLight;
  private floorMesh!: THREE.Mesh;
  private floorMat!: THREE.MeshStandardMaterial;
  private tableGridTex!: THREE.CanvasTexture;
  private retroGridTex!: THREE.CanvasTexture;
  private territories: TerritoryRuntime[] = [];
  private routes: RouteRuntime[] = [];
  private hotspots: HotspotRuntime[] = [];
  private conflicts: ConflictRuntime[] = [];
  private territoryMeshes: THREE.Object3D[] = [];
  private raycaster = new THREE.Raycaster();
  private currentEraIndex = 0;
  private eraProgress = 1;
  private statSpeedMult = 1;
  private lowestStability = 50;
  private hoveredId: string | null = null;
  private selectedId: string | null = null;

  // Damped cubic ease-in-out gimbal camera transition state
  private camPosStart = new THREE.Vector3(0.4, 8.8, 10.6);
  private camTargetStart = new THREE.Vector3(0.25, 0.15, 0.0);
  private camPosCurrent = new THREE.Vector3(0.4, 8.8, 10.6);
  private camTargetCurrent = new THREE.Vector3(0.25, 0.15, 0.0);
  private camPosTarget = new THREE.Vector3(0.4, 8.8, 10.6);
  private camTargetTarget = new THREE.Vector3(0.25, 0.15, 0.0);
  private camTransitionT = 1;

  constructor(worldData: WorldConfig, aspect: number) {
    this.worldData = worldData;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0b1220);
    this.scene.fog = new THREE.FogExp2(0x0b1220, 0.019);

    this.camera = new THREE.PerspectiveCamera(36, aspect, 0.2, 160);
    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camTargetCurrent);

    this.atmosphere = createAtmosphereDome(86, 'tactical');
    this.scene.add(this.atmosphere.mesh);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x0b1220, 0.72);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xffedd5, 2.15);
    key.position.set(8, 16, 10);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 2;
    key.shadow.camera.far = 42;
    key.shadow.camera.left = -9;
    key.shadow.camera.right = 9;
    key.shadow.camera.top = 9;
    key.shadow.camera.bottom = -9;
    key.shadow.bias = -0.0005;
    this.scene.add(key);

    this.rimLight = new THREE.DirectionalLight(0x60a5fa, 1.25);
    this.rimLight.position.set(-10, 9, -11);
    this.scene.add(this.rimLight);

    this.buildMatteTabletop();
    this.boardGroup = new THREE.Group();
    this.scene.add(this.boardGroup);

    this.buildWorldBoard(worldData);
    this.syncEra(0);
  }

  private buildMatteTabletop(): void {
    const makeGridTex = (stroke: string, step: number, bg: string, nearest: boolean) => {
      const canvas = document.createElement('canvas');
      canvas.width = 512;
      canvas.height = 512;
      const ctx = canvas.getContext('2d')!;
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, 512, 512);
      ctx.strokeStyle = stroke;
      ctx.lineWidth = nearest ? 2 : 1;
      for (let i = 0; i <= 512; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 512);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(512, i);
        ctx.stroke();
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(6, 6);
      if (nearest) {
        tex.magFilter = THREE.NearestFilter;
        tex.minFilter = THREE.NearestFilter;
      }
      return tex;
    };

    this.tableGridTex = makeGridTex('rgba(148, 163, 184, 0.09)', 32, '#0b1220', false);
    this.retroGridTex = makeGridTex('rgba(56, 189, 248, 0.16)', 32, '#040812', true);

    this.floorMat = new THREE.MeshStandardMaterial({
      map: this.tableGridTex,
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.04,
    });

    this.floorMesh = new THREE.Mesh(new THREE.CircleGeometry(85, 64), this.floorMat);
    this.floorMesh.rotation.x = -Math.PI / 2;
    this.floorMesh.position.y = -0.34;
    this.floorMesh.receiveShadow = true;
    this.scene.add(this.floorMesh);

    const boardBase = new THREE.Mesh(
      new THREE.CylinderGeometry(6.4, 6.5, 0.22, 64),
      new THREE.MeshStandardMaterial({ color: 0x0e172a, roughness: 0.88, metalness: 0.1 }),
    );
    boardBase.position.set(0.35, -0.22, -0.15);
    boardBase.receiveShadow = true;
    this.scene.add(boardBase);

    const brassTrim = new THREE.Mesh(
      new THREE.TorusGeometry(6.42, 0.028, 10, 80),
      new THREE.MeshStandardMaterial({ color: 0xd4a84f, roughness: 0.28, metalness: 0.9 }),
    );
    brassTrim.rotation.x = Math.PI / 2;
    brassTrim.position.set(0.35, -0.11, -0.15);
    this.scene.add(brassTrim);
  }

  public setStyleMode(mode: WorldStyleMode): void {
    if (this.styleMode === mode) return;
    this.styleMode = mode;
    this.floorMat.map = mode === 'retro' ? this.retroGridTex : this.tableGridTex;
    this.floorMat.needsUpdate = true;
    this.applyTerritoryStyles(this.currentEraIndex);
  }

  public getStyleMode(): WorldStyleMode {
    return this.styleMode;
  }

  public loadWorldConfig(worldData: WorldConfig, eraIndex = 0): void {
    this.disposeBoardResources();
    this.worldData = worldData;
    this.selectedId = null;
    this.hoveredId = null;
    this.buildWorldBoard(worldData);
    this.syncEra(eraIndex);
    this.focusTerritory(null);
  }

  private disposeBoardResources(): void {
    while (this.boardGroup.children.length > 0) {
      const child = this.boardGroup.children[0];
      this.boardGroup.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
          const r = obj as THREE.Mesh | THREE.Line;
          r.geometry?.dispose();
          if (Array.isArray(r.material)) r.material.forEach((m) => m.dispose());
          else r.material?.dispose();
        } else if ((obj as THREE.Sprite).isSprite) {
          const sp = obj as THREE.Sprite;
          sp.material.map?.dispose();
          sp.material.dispose();
        }
      });
    }
    this.territories.forEach((t) => {
      t.solidTex.dispose();
      t.retroTex.dispose();
      t.hatchedTex?.dispose();
      t.pillTex?.dispose();
    });
    this.territories = [];
    this.routes = [];
    this.hotspots = [];
    this.conflicts = [];
    this.territoryMeshes = [];
  }

  private buildWorldBoard(data: WorldConfig): void {
    // 1. Neighbor silhouettes (zero Bengal names if preset uses another region)
    for (const neighbor of data.neighbors) {
      if (neighbor.polygon.length < 3) continue;
      const nShape = createShapeFromXZ(neighbor.polygon);
      const nGeo = new THREE.ExtrudeGeometry(nShape, {
        depth: 0.1,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.015,
        bevelSegments: 1,
      });
      nGeo.rotateX(-Math.PI / 2);
      const nMesh = new THREE.Mesh(
        nGeo,
        new THREE.MeshStandardMaterial({
          color: 0x131d31,
          roughness: 0.9,
          metalness: 0.05,
          transparent: true,
          opacity: 0.52,
        }),
      );
      nMesh.position.set(0.06, -0.09, 0);
      nMesh.receiveShadow = true;
      this.boardGroup.add(nMesh);

      const labelTex = createRegionLabelTexture(neighbor.name);
      const c = computePolygonCentroid(neighbor.polygon);
      const labelPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 0.58),
        new THREE.MeshBasicMaterial({ map: labelTex, transparent: true, depthWrite: false }),
      );
      labelPlane.rotation.x = -Math.PI / 2;
      labelPlane.rotation.z = Math.PI / 2.4;
      labelPlane.position.set(c.x + 0.1, 0.04, c.y);
      this.boardGroup.add(labelPlane);
    }

    const hatchedTex = createHatchedNeutralTexture();
    const territoryMap = new Map<string, TerritoryRuntime>();

    // Helper: Thick 3D Table slabs + Retro Stepped Pixel Borders
    const createZoneMesh = (opts: {
      id: string;
      name: string;
      polygon: [number, number][];
      owner: SharedWorldOwner;
      factionColor?: string;
      biomes?: WorldBiomeTag[];
      elevation?: number;
      isNeutralZone: boolean;
      resourceLabel?: string;
      role?: string;
      eraOverrides?: Record<number, TerritoryEraOverride>;
    }) => {
      const insetPts = insetPolygon(opts.polygon, 0.962);
      const centroid = computePolygonCentroid(insetPts);
      const shape = createShapeFromXZ(insetPts);
      const depth = THREE.MathUtils.clamp(opts.elevation ?? 0.2, 0.12, 0.34);

      // Thick 3D extruded territory block (3D Table style intact)
      const tileGeo = new THREE.ExtrudeGeometry(shape, {
        depth,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.022,
        bevelSegments: 1,
      });
      tileGeo.rotateX(-Math.PI / 2);

      const ownerCss = opts.factionColor ?? OWNER_COLORS[opts.owner].css;
      const ownerHex = new THREE.Color(ownerCss).getHex();
      const solidTex = createTacticalTileTexture(ownerCss);
      const retroTex = createRetroPixelTileTexture(ownerCss);
      const topMat = new THREE.MeshStandardMaterial({
        map: opts.isNeutralZone ? hatchedTex : solidTex,
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.08,
      });

      const tileMesh = new THREE.Mesh(tileGeo, topMat);
      tileMesh.position.y = -0.08;
      tileMesh.castShadow = true;
      tileMesh.receiveShadow = true;
      tileMesh.userData.territoryId = opts.id;
      this.boardGroup.add(tileMesh);
      this.territoryMeshes.push(tileMesh);

      const topY = -0.08 + depth + 0.028;

      // 3D Table outline
      const outlinePts = insetPts.map(([px, pz]) => new THREE.Vector3(px, topY + 0.01, pz));
      const outlineGeo = new THREE.BufferGeometry().setFromPoints(outlinePts);
      const outlineMat = opts.isNeutralZone
        ? new THREE.LineDashedMaterial({
            color: 0xfacc15,
            dashSize: 0.16,
            gapSize: 0.1,
            transparent: true,
            opacity: 1,
          })
        : new THREE.LineBasicMaterial({ color: ownerHex, transparent: true, opacity: 1 });

      const outlineLine = new THREE.LineLoop(outlineGeo, outlineMat);
      if (opts.isNeutralZone) outlineLine.computeLineDistances();
      this.boardGroup.add(outlineLine);

      // Retro Tactical crisp stepped pixel-grid border
      const steppedPts = createSteppedBorderPoints(insetPts, topY + 0.018, 0.2);
      const retroStepMat = new THREE.LineBasicMaterial({
        color: opts.isNeutralZone ? 0xfacc15 : ownerHex,
        transparent: true,
        opacity: 1,
      });
      const retroStepLine = new THREE.LineLoop(
        new THREE.BufferGeometry().setFromPoints(steppedPts),
        retroStepMat,
      );
      retroStepLine.visible = false;
      this.boardGroup.add(retroStepLine);

      // Retro Tactical blinking square chokepoint marker
      let retroMarker: THREE.Mesh | null = null;
      let retroMarkerMat: THREE.MeshBasicMaterial | null = null;
      if (opts.isNeutralZone) {
        retroMarkerMat = new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.9,
          side: THREE.DoubleSide,
        });
        retroMarker = new THREE.Mesh(new THREE.RingGeometry(0.24, 0.34, 4), retroMarkerMat);
        retroMarker.rotation.x = -Math.PI / 2;
        retroMarker.rotation.z = Math.PI / 4;
        retroMarker.position.set(centroid.x, topY + 0.04, centroid.y);
        retroMarker.visible = false;
        this.boardGroup.add(retroMarker);
      }

      // Staggered biome mini-props (low pads/crops vs tall cranes/stacks/peaks)
      const { lowGroup: lowBiomeGroup, tallGroup: tallBiomeGroup } = buildStaggeredBiomeProps(
        opts.biomes,
        ownerHex,
      );
      lowBiomeGroup.position.set(centroid.x, topY, centroid.y);
      tallBiomeGroup.position.set(centroid.x, topY, centroid.y);
      this.boardGroup.add(lowBiomeGroup);
      this.boardGroup.add(tallBiomeGroup);

      // Fortification towers + red laser perimeter
      const fortGroup = new THREE.Group();
      fortGroup.position.set(centroid.x, topY, centroid.y);
      const towerMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.5 });
      const laserMat = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 1.9,
      });
      for (const tx of [-0.32, 0.32]) {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.12), towerMat);
        tower.position.set(tx, 0.19, 0);
        tower.castShadow = true;
        fortGroup.add(tower);
        const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), laserMat);
        beacon.position.set(tx, 0.41, 0);
        fortGroup.add(beacon);
      }
      const laserBeam = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.028, 0.028), laserMat);
      laserBeam.position.set(0, 0.33, 0);
      fortGroup.add(laserBeam);
      fortGroup.visible = false;
      this.boardGroup.add(fortGroup);

      // Naval Blockade Ring
      const blockadeGroup = new THREE.Group();
      blockadeGroup.position.set(centroid.x, topY + 0.06, centroid.y);
      const blockadeMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
      });
      const bRing = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.48, 28), blockadeMat);
      bRing.rotation.x = -Math.PI / 2;
      blockadeGroup.add(bRing);
      const patrol = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.07, 0.2),
        new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0xef4444, emissiveIntensity: 1.3 }),
      );
      patrol.position.set(0.43, 0.04, 0);
      blockadeGroup.add(patrol);
      blockadeGroup.visible = false;
      this.boardGroup.add(blockadeGroup);

      // Water-Flow Shimmer & Caution Ring
      const waterGroup = new THREE.Group();
      waterGroup.position.set(centroid.x, topY + 0.03, centroid.y);
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.9,
        roughness: 0.15,
      });
      for (let w = -1; w <= 1; w++) {
        const gate = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 0.08), waterMat);
        gate.position.set(0, 0.025, w * 0.16);
        waterGroup.add(gate);
      }
      const cautionRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.4, 0.022, 8, 28),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xf59e0b, emissiveIntensity: 1.15 }),
      );
      cautionRing.rotation.x = Math.PI / 2;
      waterGroup.add(cautionRing);
      waterGroup.visible = false;
      this.boardGroup.add(waterGroup);

      // Always-facing floating sprite labels on chokepoints & neutral zones
      let pillSprite: THREE.Sprite | null = null;
      let pillCanvas: HTMLCanvasElement | null = null;
      let pillTex: THREE.CanvasTexture | null = null;
      if (opts.isNeutralZone) {
        pillCanvas = document.createElement('canvas');
        pillCanvas.width = 512;
        pillCanvas.height = 112;
        pillTex = new THREE.CanvasTexture(pillCanvas);
        pillTex.colorSpace = THREE.SRGBColorSpace;
        const pillMat = new THREE.SpriteMaterial({
          map: pillTex,
          transparent: true,
          depthTest: false,
        });
        pillSprite = new THREE.Sprite(pillMat);
        pillSprite.position.set(centroid.x, topY + 0.65, centroid.y);
        pillSprite.scale.set(1.7, 0.36, 1);
        pillSprite.renderOrder = 12;
        this.boardGroup.add(pillSprite);
      }

      const rt: TerritoryRuntime = {
        id: opts.id,
        name: opts.name,
        defaultOwner: opts.owner,
        factionColor: opts.factionColor,
        isNeutralZone: opts.isNeutralZone,
        resourceLabel: opts.resourceLabel,
        role: opts.role ?? opts.resourceLabel ?? '',
        eraOverrides: opts.eraOverrides,
        centroid,
        topY,
        mesh: tileMesh,
        topMat,
        outlineLine,
        outlineMat,
        retroStepLine,
        retroStepMat,
        retroMarker,
        retroMarkerMat,
        hatchedTex: opts.isNeutralZone ? hatchedTex : null,
        solidTex,
        retroTex,
        lowBiomeGroup,
        tallBiomeGroup,
        fortGroup,
        blockadeGroup,
        blockadeMat,
        waterGroup,
        waterMat,
        pillSprite,
        pillCanvas,
        pillTex,
        activeOwner: opts.owner,
        activePill: opts.name.toUpperCase(),
        activeStatusNote: opts.role ?? opts.resourceLabel ?? '',
        isCrisis: false,
        isFortified: false,
        hasBlockadeRing: false,
        hasWaterShimmer: false,
        slideOffset: new THREE.Vector3(),
        baseHex: ownerHex,
      };
      this.territories.push(rt);
      territoryMap.set(opts.id, rt);
    };

    for (const t of data.territories) {
      createZoneMesh({
        id: t.id,
        name: t.name,
        polygon: t.polygon,
        owner: t.owner,
        factionColor: t.factionColor,
        biomes: t.biomes,
        elevation: t.elevation,
        isNeutralZone: false,
        role: t.role,
        eraOverrides: t.eraOverrides,
      });
    }

    for (const nz of data.neutralZones) {
      createZoneMesh({
        id: nz.id,
        name: nz.name,
        polygon: nz.polygon,
        owner: 'neutral',
        elevation: nz.elevation,
        isNeutralZone: true,
        resourceLabel: nz.resourceLabel,
        role: nz.role,
        eraOverrides: nz.eraOverrides,
      });
    }

    // Standalone chokepoint pins
    for (const cp of data.chokepoints) {
      if (cp.zoneId && territoryMap.has(cp.zoneId)) continue;
      const pillCanvas = document.createElement('canvas');
      pillCanvas.width = 480;
      pillCanvas.height = 112;
      const ratio = drawDynamicCalloutPill(
        pillCanvas,
        cp.name.toUpperCase(),
        OWNER_COLORS[cp.owner].css,
        false,
        'CHOKEPOINT',
      );
      const pillTex = new THREE.CanvasTexture(pillCanvas);
      pillTex.colorSpace = THREE.SRGBColorSpace;
      const sprite = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: pillTex, transparent: true, depthTest: false }),
      );
      sprite.position.set(cp.pos[0], 0.72, cp.pos[1]);
      sprite.scale.set(0.36 * ratio, 0.36, 1);
      sprite.renderOrder = 12;
      this.boardGroup.add(sprite);
    }

    // 2. Animated Routes (Ground trade/rail/border_wall/blockade + Elevated Dotted Airspace Arcs)
    for (const rDef of data.routes) {
      const fromT = territoryMap.get(rDef.from);
      const toT = territoryMap.get(rDef.to);
      if (!fromT || !toT) continue;

      const p0 = new THREE.Vector3(fromT.centroid.x, fromT.topY + 0.06, fromT.centroid.y);
      const p2 = new THREE.Vector3(toT.centroid.x, toT.topY + 0.06, toT.centroid.y);
      const mid = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5);
      const dist = p0.distanceTo(p2);
      const isAirDefault = rDef.type === 'air';
      mid.y +=
        rDef.type === 'border_wall'
          ? 0.14
          : isAirDefault
            ? 1.15 + dist * 0.25
            : 0.38 + dist * 0.15;

      const curve = new THREE.CatmullRomCurve3([p0, mid, p2]);
      const group = new THREE.Group();

      const lineMat = new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xfacc15,
        emissiveIntensity: 1.1,
        transparent: true,
        opacity: 0.88,
      });

      const tubeGeo = new THREE.TubeGeometry(curve, 36, 0.026, 6, false);
      const tubeMesh = new THREE.Mesh(tubeGeo, lineMat);
      group.add(tubeMesh);

      const airPts = curve.getPoints(44);
      const airGeo = new THREE.BufferGeometry().setFromPoints(airPts);
      const airLineMat = new THREE.LineDashedMaterial({
        color: 0x38bdf8,
        dashSize: 0.14,
        gapSize: 0.11,
      });
      const dashedAirLine = new THREE.Line(airGeo, airLineMat);
      dashedAirLine.computeLineDistances();
      dashedAirLine.visible = false;
      group.add(dashedAirLine);

      const movers: THREE.Object3D[] = [];
      for (let i = 0; i < 3; i++) {
        const mover = isAirDefault
          ? buildMiniPlaneMesh(0x7dd3fc)
          : new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), lineMat);
        group.add(mover);
        movers.push(mover);
      }

      group.visible = false;
      this.boardGroup.add(group);

      this.routes.push({
        def: rDef,
        curve,
        group,
        tubeMesh,
        dashedAirLine,
        lineMat,
        airLineMat,
        movers,
        activeType: null,
      });
    }

    // 3. Localized Animated Hotspots
    for (const hs of data.hotspots) {
      const hsColor =
        hs.type === 'unrest' || hs.type === 'disaster'
          ? 0xef4444
          : hs.type === 'fortify'
            ? 0xf97316
            : 0xfacc15;
      const group = new THREE.Group();
      group.position.set(hs.pos[0], 0.22, hs.pos[1]);

      const shockwaveMat = createHotspotShockwaveMaterial(hsColor);
      const shockPlane = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), shockwaveMat);
      shockPlane.rotation.x = -Math.PI / 2;
      shockPlane.position.y = 0.04;
      group.add(shockPlane);

      const beaconMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshStandardMaterial({
          color: hsColor,
          emissive: hsColor,
          emissiveIntensity: 1.8,
        }),
      );
      beaconMesh.position.y = 0.42;
      group.add(beaconMesh);

      const particles: HotspotParticle[] = [];
      const pGeo = new THREE.IcosahedronGeometry(0.042, 0);
      const pMat = new THREE.MeshBasicMaterial({
        color: hs.type === 'unrest' ? 0xfca5a5 : hs.type === 'disaster' ? 0x93c5fd : 0xfde047,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      for (let i = 0; i < 8; i++) {
        const pm = new THREE.Mesh(pGeo, pMat);
        group.add(pm);
        particles.push({
          mesh: pm,
          angle: (i / 8) * Math.PI * 2,
          radius: 0.14 + (i % 3) * 0.09,
          phase: i * 0.14,
          speed: 0.5 + (i % 2) * 0.25,
        });
      }

      group.visible = false;
      this.boardGroup.add(group);
      this.hotspots.push({ def: hs, group, shockwaveMat, beaconMesh, particles });
    }

    // 4. Civilization-Style Animated Conflict FX (Secession, Bombardment, Civil War, Merge)
    for (const cf of data.conflicts ?? []) {
      const fromT = territoryMap.get(cf.territoryId);
      if (!fromT) continue;
      const targetT = cf.targetTerritoryId ? (territoryMap.get(cf.targetTerritoryId) ?? null) : null;
      const group = new THREE.Group();
      const rt: ConflictRuntime = {
        def: cf,
        group,
        fromT,
        targetT,
        smokes: [],
      };

      const topH = Math.max(fromT.topY, targetT?.topY ?? fromT.topY) + 0.05;

      if (cf.type === 'secession') {
        const flagTex = createConflictBadgeTexture('fist_flag', cf.label ?? 'SECESSION', '#f59e0b');
        const flagSprite = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: flagTex, transparent: true, depthTest: false }),
        );
        flagSprite.position.set(fromT.centroid.x, topH + 0.7, fromT.centroid.y);
        flagSprite.scale.set(1.2, 0.6, 1);
        flagSprite.renderOrder = 15;
        group.add(flagSprite);
        rt.flagSprite = flagSprite;

        const clashTex = createConflictBadgeTexture('swords', '', '#ef4444');
        const clashSprite = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: clashTex, transparent: true, depthTest: false }),
        );
        clashSprite.position.set(fromT.centroid.x + 0.42, topH + 0.36, fromT.centroid.y + 0.32);
        clashSprite.scale.set(0.68, 0.34, 1);
        clashSprite.renderOrder = 16;
        group.add(clashSprite);
        rt.clashSprite = clashSprite;
      } else if (cf.type === 'bombardment') {
        const p0 = new THREE.Vector3(fromT.centroid.x, topH, fromT.centroid.y);
        const p2 = targetT
          ? new THREE.Vector3(targetT.centroid.x, topH, targetT.centroid.y)
          : new THREE.Vector3(fromT.centroid.x + 1.4, topH, fromT.centroid.y + 0.6);
        const mid = new THREE.Vector3().addVectors(p0, p2).multiplyScalar(0.5);
        mid.y += 0.95;

        const arcCurve = new THREE.CatmullRomCurve3([p0, mid, p2]);
        rt.arcCurve = arcCurve;

        // Faint dashed trajectory trace
        const arcLine = new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(arcCurve.getPoints(24)),
          new THREE.LineDashedMaterial({ color: 0xf97316, dashSize: 0.12, gapSize: 0.12, transparent: true, opacity: 0.5 }),
        );
        arcLine.computeLineDistances();
        group.add(arcLine);

        const projectiles: ConflictProjectile[] = [];
        for (let i = 0; i < 4; i++) {
          const dir: 1 | -1 = i % 2 === 0 ? 1 : -1;
          const pMesh = new THREE.Mesh(
            new THREE.BoxGeometry(0.11, 0.06, 0.22),
            new THREE.MeshBasicMaterial({ color: dir === 1 ? 0xfacc15 : 0xef4444 }),
          );
          group.add(pMesh);
          projectiles.push({ mesh: pMesh, dir, phase: i * 0.25 });
        }
        rt.projectiles = projectiles;

        rt.impactFlashes = [];
        [p0, p2].forEach((pt, idx) => {
          const fMat = new THREE.MeshBasicMaterial({
            color: 0xfde047,
            transparent: true,
            opacity: 0.8,
            depthWrite: false,
          });
          const fMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), fMat);
          fMesh.position.copy(pt);
          group.add(fMesh);
          rt.impactFlashes!.push({ mesh: fMesh, mat: fMat, end: idx === 0 ? 0 : 1 });

          for (let s = 0; s < 3; s++) {
            const sMat = new THREE.MeshBasicMaterial({
              color: 0x94a3b8,
              transparent: true,
              opacity: 0.45,
              depthWrite: false,
            });
            const sm = new THREE.Mesh(new THREE.IcosahedronGeometry(0.08, 0), sMat);
            group.add(sm);
            rt.smokes!.push({ mesh: sm, mat: sMat, origin: pt.clone(), phase: s * 0.33 + idx * 0.2 });
          }
        });
      } else if (cf.type === 'civil_war') {
        const cx = fromT.centroid.x;
        const cz = fromT.centroid.y;

        // Glowing jagged fissure crack tearing across territory
        const crackGroup = new THREE.Group();
        crackGroup.position.set(cx, fromT.topY + 0.015, cz);
        const crackPts = [
          new THREE.Vector3(-0.55, 0, -0.45),
          new THREE.Vector3(-0.18, 0, -0.15),
          new THREE.Vector3(-0.28, 0, 0.06),
          new THREE.Vector3(0.15, 0, 0.14),
          new THREE.Vector3(0.08, 0, 0.38),
          new THREE.Vector3(0.55, 0, 0.52),
        ];
        const crackCurve = new THREE.CatmullRomCurve3(crackPts);
        const crackMesh = new THREE.Mesh(
          new THREE.TubeGeometry(crackCurve, 24, 0.036, 5, false),
          new THREE.MeshBasicMaterial({ color: 0xf97316 }),
        );
        crackGroup.add(crackMesh);
        group.add(crackGroup);
        rt.crackGroup = crackGroup;

        // Two distinct colored halves separating slightly along the crack
        const halfMatA = new THREE.MeshBasicMaterial({
          color: 0xef4444,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
        });
        const halfMatB = new THREE.MeshBasicMaterial({
          color: 0x3b82f6,
          transparent: true,
          opacity: 0.42,
          side: THREE.DoubleSide,
        });
        const halfA = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.82), halfMatA);
        halfA.rotation.x = -Math.PI / 2;
        halfA.position.set(cx - 0.32, fromT.topY + 0.012, cz + 0.16);
        group.add(halfA);
        rt.halfA = halfA;

        const halfB = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.82), halfMatB);
        halfB.rotation.x = -Math.PI / 2;
        halfB.position.set(cx + 0.32, fromT.topY + 0.012, cz - 0.16);
        group.add(halfB);
        rt.halfB = halfB;

        // Localized fire/smoke plumes along crack
        for (let s = 0; s < 5; s++) {
          const sMat = new THREE.MeshBasicMaterial({
            color: s % 2 === 0 ? 0xf97316 : 0x64748b,
            transparent: true,
            opacity: 0.6,
            depthWrite: false,
          });
          const sm = new THREE.Mesh(new THREE.IcosahedronGeometry(0.075, 0), sMat);
          const cp = crackPts[s % crackPts.length];
          group.add(sm);
          rt.smokes!.push({
            mesh: sm,
            mat: sMat,
            origin: new THREE.Vector3(cx + cp.x, fromT.topY + 0.04, cz + cp.z),
            phase: s * 0.2,
          });
        }

        // Small rising casualty pill
        const casTex = createConflictBadgeTexture('casualty', cf.casualties ?? '-12K', '#ef4444');
        const casualtySprite = new THREE.Sprite(
          new THREE.SpriteMaterial({ map: casTex, transparent: true, depthTest: false }),
        );
        casualtySprite.position.set(cx, fromT.topY + 0.85, cz);
        casualtySprite.scale.set(1.05, 0.52, 1);
        casualtySprite.renderOrder = 16;
        group.add(casualtySprite);
        rt.casualtySprite = casualtySprite;
      } else if (cf.type === 'merge') {
        const mx = targetT ? (fromT.centroid.x + targetT.centroid.x) * 0.5 : fromT.centroid.x;
        const mz = targetT ? (fromT.centroid.y + targetT.centroid.y) * 0.5 : fromT.centroid.y;
        const pulseMat = new THREE.MeshBasicMaterial({
          color: 0xfacc15,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const pulseRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.62, 32), pulseMat);
        pulseRing.rotation.x = -Math.PI / 2;
        pulseRing.position.set(mx, topH + 0.03, mz);
        group.add(pulseRing);
        rt.mergePulseRing = pulseRing;
        rt.mergePulseMat = pulseMat;
      }

      group.visible = false;
      this.boardGroup.add(group);
      this.conflicts.push(rt);
    }
  }

  private applyTerritoryStyles(eraIndex: number): void {
    const isRetro = this.styleMode === 'retro';

    // Reset slide offsets and apply era overrides + active merge/secession conflicts
    for (const rt of this.territories) {
      rt.slideOffset.set(0, 0, 0);
      const ov = rt.eraOverrides?.[eraIndex];
      const owner = ov?.owner ?? rt.defaultOwner;
      rt.activeOwner = owner;
      rt.isCrisis = Boolean(ov?.isCrisis);
      rt.isFortified = Boolean(ov?.fortified);
      rt.hasBlockadeRing = Boolean(ov?.blockadeRing);
      rt.hasWaterShimmer = Boolean(ov?.waterShimmer);
      rt.activePill =
        ov?.pill ??
        (owner === 'neutral'
          ? rt.resourceLabel || 'CONTESTED'
          : `${OWNER_COLORS[owner].label.toUpperCase()}`);
      rt.activeStatusNote = ov?.statusNote ?? rt.role ?? '';
    }

    // Apply era conflict side-effects (merge flips target to winner; secession slides outward)
    const dissolvedTerritoryIds = new Set<string>();
    for (const cf of this.conflicts) {
      const active = cf.def.era === eraIndex;
      cf.group.visible = active;
      if (!active) continue;

      if (cf.def.type === 'merge' && cf.targetT) {
        const winner = cf.def.newOwner ?? cf.fromT.activeOwner;
        cf.targetT.activeOwner = winner;
        cf.targetT.activePill = `MERGED: ${OWNER_COLORS[winner].label.toUpperCase()}`;
        cf.targetT.activeStatusNote = cf.def.label ?? 'Integrated territory';
        dissolvedTerritoryIds.add(cf.targetT.id);
      } else if (cf.def.type === 'secession') {
        const len = Math.max(0.4, cf.fromT.centroid.length());
        cf.fromT.slideOffset.set(
          (cf.fromT.centroid.x / len) * 0.24,
          0,
          (cf.fromT.centroid.y / len) * 0.24,
        );
        cf.fromT.isCrisis = true;
      }
    }

    for (const rt of this.territories) {
      const owner = rt.activeOwner;
      const ownerCss =
        owner === rt.defaultOwner && rt.factionColor
          ? rt.factionColor
          : OWNER_COLORS[owner].css;
      const ownerHex = new THREE.Color(ownerCss).getHex();
      rt.baseHex = ownerHex;

      if (isRetro) {
        rt.topMat.map = rt.retroTex;
        rt.topMat.color.setHex(ownerHex);
      } else if (owner === 'neutral' && rt.hatchedTex) {
        rt.topMat.map = rt.hatchedTex;
        rt.topMat.color.setHex(0xffffff);
      } else {
        rt.topMat.map = rt.solidTex;
        rt.topMat.color.setHex(ownerHex);
      }
      rt.topMat.needsUpdate = true;

      const borderHex = rt.isCrisis ? 0xef4444 : ownerHex;
      rt.outlineMat.color.setHex(borderHex);
      rt.retroStepMat.color.setHex(borderHex);

      // Merge dissolves the border line between merged territories
      const dissolved = dissolvedTerritoryIds.has(rt.id);
      rt.outlineLine.visible = !isRetro && !dissolved;
      rt.retroStepLine.visible = isRetro && !dissolved;
      if (rt.retroMarker) {
        rt.retroMarker.visible = isRetro;
      }

      rt.fortGroup.visible = rt.isFortified;
      rt.blockadeGroup.visible = rt.hasBlockadeRing;
      rt.waterGroup.visible = rt.hasWaterShimmer;

      if (rt.pillSprite && rt.pillCanvas && rt.pillTex) {
        rt.pillSprite.visible = true;
        const ratio = isRetro
          ? drawRetroMonospacePill(
              rt.pillCanvas,
              rt.name.toUpperCase(),
              ownerCss,
              rt.isCrisis,
              rt.activePill,
            )
          : drawDynamicCalloutPill(
              rt.pillCanvas,
              rt.name.toUpperCase(),
              ownerCss,
              rt.isCrisis,
              rt.activePill,
            );
        rt.pillTex.needsUpdate = true;
        rt.pillSprite.scale.set(0.36 * ratio, 0.36, 1);
      }
    }
  }

  public syncEra(eraIndex: number, avgEcon = 50, lowestStab = 50): void {
    this.currentEraIndex = eraIndex;
    this.eraProgress = 0; // Slow 4.8s staggered timelapse reveal
    this.statSpeedMult = 0.7 + (avgEcon / 100) * 0.9;
    this.lowestStability = lowestStab;

    this.applyTerritoryStyles(eraIndex);

    for (const r of this.routes) {
      const fromEra = r.def.activeFromEra ?? 0;
      const toEra = r.def.activeToEra ?? 99;
      const isActive = eraIndex >= fromEra && eraIndex <= toEra;
      if (!isActive) {
        r.group.visible = false;
        r.activeType = null;
        continue;
      }

      const rType = r.def.eraTypes?.[eraIndex] ?? r.def.type;
      r.activeType = rType;
      r.group.visible = true;

      const isAir = rType === 'air';
      if (r.tubeMesh) r.tubeMesh.visible = !isAir;
      if (r.dashedAirLine) r.dashedAirLine.visible = isAir;

      const colorHex =
        rType === 'trade'
          ? 0xfacc15
          : rType === 'rail'
            ? 0x38bdf8
            : rType === 'air'
              ? 0x7dd3fc
              : rType === 'border_wall'
                ? 0xef4444
                : 0xdc2626;
      r.lineMat.color.setHex(colorHex);
      r.lineMat.emissive.setHex(colorHex);
      if (r.airLineMat) r.airLineMat.color.setHex(colorHex);
    }

    for (const hs of this.hotspots) {
      hs.group.visible = hs.def.era === eraIndex;
    }
  }

  public getActiveHotspots(): WorldConfigHotspot[] {
    return this.hotspots.filter((h) => h.group.visible).map((h) => h.def);
  }

  public getActiveConflicts(): WorldConflictEvent[] {
    return this.conflicts.filter((c) => c.group.visible).map((c) => c.def);
  }

  private setCameraGoal(pos: THREE.Vector3, target: THREE.Vector3): void {
    const validPos =
      Number.isFinite(pos.x) && Number.isFinite(pos.y) && Number.isFinite(pos.z);
    const validTarget =
      Number.isFinite(target.x) && Number.isFinite(target.y) && Number.isFinite(target.z);

    if (!validPos || !validTarget) {
      console.warn('[SharedWorldStage] Non-finite camera goal ignored, resetting to wide view.');
      this.camPosStart.copy(this.camPosCurrent);
      this.camTargetStart.copy(this.camTargetCurrent);
      this.camPosTarget.set(0.4, 8.8, 10.6);
      this.camTargetTarget.set(0.25, 0.15, 0.0);
      this.camTransitionT = 0;
      return;
    }

    this.camPosStart.copy(this.camPosCurrent);
    this.camTargetStart.copy(this.camTargetCurrent);
    this.camPosTarget.copy(pos);
    this.camTargetTarget.copy(target);
    this.camTransitionT = 0;
  }

  public focusTerritory(territoryId: string | null): void {
    if (!territoryId) {
      this.selectedId = null;
      this.setCameraGoal(
        new THREE.Vector3(0.4, 8.8, 10.6),
        new THREE.Vector3(0.25, 0.15, 0.0),
      );
      return;
    }
    const rt = this.territories.find((t) => t.id === territoryId);
    if (rt && Number.isFinite(rt.centroid.x) && Number.isFinite(rt.centroid.y)) {
      this.selectedId = territoryId;
      this.setCameraGoal(
        new THREE.Vector3(rt.centroid.x + 0.85, 5.8, rt.centroid.y + 6.0),
        new THREE.Vector3(rt.centroid.x, 0.2, rt.centroid.y),
      );
    } else {
      console.warn('[SharedWorldStage] Territory not found for focus:', territoryId);
      this.selectedId = null;
      this.setCameraGoal(
        new THREE.Vector3(0.4, 8.8, 10.6),
        new THREE.Vector3(0.25, 0.15, 0.0),
      );
    }
  }

  public focusHotspot(hotspotId: string): WorldConfigHotspot | null {
    const hs = this.hotspots.find((h) => h.def.id === hotspotId);
    if (!hs || !Array.isArray(hs.def.pos) || hs.def.pos.length < 2) {
      console.warn('[SharedWorldStage] Hotspot not found or invalid:', hotspotId);
      this.focusTerritory(null);
      return null;
    }
    const [hx, hz] = hs.def.pos;
    if (!Number.isFinite(hx) || !Number.isFinite(hz)) {
      console.warn('[SharedWorldStage] Hotspot has non-finite coordinates:', hotspotId);
      this.focusTerritory(null);
      return null;
    }
    if (hs.def.territoryId && this.territories.some((t) => t.id === hs.def.territoryId)) {
      this.selectedId = hs.def.territoryId;
    }
    this.setCameraGoal(
      new THREE.Vector3(hx + 0.75, 4.9, hz + 5.1),
      new THREE.Vector3(hx, 0.25, hz),
    );
    return hs.def;
  }

  public focusConflict(conflictId: string): WorldConflictEvent | null {
    const cf = this.conflicts.find((c) => c.def.id === conflictId);
    if (!cf || !cf.fromT) {
      console.warn('[SharedWorldStage] Conflict not found:', conflictId);
      return null;
    }
    this.selectedId = cf.fromT.id;
    const fx = cf.fromT.centroid.x;
    const fz = cf.fromT.centroid.y;
    const txRaw = cf.targetT ? (fx + cf.targetT.centroid.x) * 0.5 : fx;
    const tzRaw = cf.targetT ? (fz + cf.targetT.centroid.y) * 0.5 : fz;
    const tx = Number.isFinite(txRaw) ? txRaw : 0.25;
    const tz = Number.isFinite(tzRaw) ? tzRaw : 0.0;
    this.setCameraGoal(new THREE.Vector3(tx + 0.75, 5.0, tz + 5.2), new THREE.Vector3(tx, 0.25, tz));
    return cf.def;
  }

  public setHovered(territoryId: string | null): void {
    if (this.hoveredId === territoryId) return;
    this.hoveredId = territoryId;
  }

  public pickTerritory(ndc: THREE.Vector2): SharedWorldInspection | null {
    this.raycaster.setFromCamera(ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.territoryMeshes, false);
    if (hits.length === 0) return null;
    const tid = hits[0].object.userData.territoryId as string | undefined;
    if (!tid) return null;
    return this.getInspection(tid);
  }

  public getInspection(territoryId: string): SharedWorldInspection | null {
    const rt = this.territories.find((t) => t.id === territoryId);
    if (!rt) return null;
    const activeRoutes = this.routes
      .filter(
        (r) =>
          r.activeType !== null &&
          (r.def.from === territoryId || r.def.to === territoryId),
      )
      .map((r) => ({
        label: r.def.label ?? `${r.def.from} → ${r.def.to}`,
        type: r.activeType!,
      }));

    return {
      territoryId: rt.id,
      label: rt.name,
      owner: rt.activeOwner,
      ownerLabel: OWNER_COLORS[rt.activeOwner].label,
      isChokepoint: rt.isNeutralZone,
      resourceLabel: rt.resourceLabel,
      pill: rt.activePill,
      statusNote: rt.activeStatusNote,
      isCrisis: rt.isCrisis,
      role: rt.role,
      activeRoutes,
    };
  }

  public update(
    delta: number,
    elapsed: number,
    aspect: number,
    speedMult = 1,
    shotProgress: number | null = null,
  ): void {
    const safeDelta = Number.isFinite(delta) ? Math.min(Math.max(delta, 0), 0.05) : 0.016;
    const safeAspect = Number.isFinite(aspect) && aspect > 0.01 ? aspect : 16 / 9;
    delta = safeDelta;

    if (Math.abs(this.camera.aspect - safeAspect) > 0.005) {
      this.camera.aspect = safeAspect;
      this.camera.updateProjectionMatrix();
    }

    // Slow ~4.8s staggered eraProgress growth (roads -> pads -> towers/skyline)
    if (this.eraProgress < 1 && delta > 0) {
      this.eraProgress = Math.min(1, this.eraProgress + (delta / 4.8) * speedMult);
    }
    const routeReveal = THREE.MathUtils.clamp(this.eraProgress / 0.38, 0.04, 1);
    const lowSpring = staggeredWindow(this.eraProgress, 0.22, 0.65);
    const tallSpring = staggeredWindow(this.eraProgress, 0.48, 1.0);

    // GLSL Atmosphere & Crisis Fog Grading
    this.atmosphere.update(elapsed, this.lowestStability);
    const fog = this.scene.fog as THREE.FogExp2;
    const crisisNorm = THREE.MathUtils.clamp((45 - this.lowestStability) / 25, 0, 1);
    fog.color.lerpColors(_fogCalmColor, _fogCrisisColor, crisisNorm);
    fog.density = THREE.MathUtils.lerp(0.017, 0.029, crisisNorm);
    this.rimLight.color.setHex(crisisNorm > 0.45 ? 0xf87171 : 0x60a5fa);

    const hasShotClock = shotProgress !== null && Number.isFinite(shotProgress);
    const clampedP = hasShotClock ? THREE.MathUtils.clamp(shotProgress!, 0, 1) : 0;
    const shotMono = hasShotClock ? 0.45 * (1 - Math.pow(1 - clampedP, 2)) + 0.55 * clampedP : 0;

    // Damped cubic ease-in-out camera swoop + subtle gimbal breathing/sway + shot distance creep
    if (this.camTransitionT < 1 && delta > 0) {
      this.camTransitionT = Math.min(1, this.camTransitionT + delta / 1.15);
      const ease = easeInOutCubic(this.camTransitionT);
      this.camPosCurrent.lerpVectors(this.camPosStart, this.camPosTarget, ease);
      this.camTargetCurrent.lerpVectors(this.camTargetStart, this.camTargetTarget, ease);
    } else {
      const swayX =
        (hasShotClock ? 0.34 * Math.sin(shotMono * Math.PI * 0.45) : 0) +
        Math.sin(elapsed * 0.36) * 0.24;
      const swayY = (hasShotClock ? -0.14 * shotMono : 0) + Math.cos(elapsed * 0.27) * 0.11;
      const zoomBeat = hasShotClock ? -0.58 * shotMono : Math.sin(elapsed * 0.18) * 0.28;
      this.camPosCurrent.x = THREE.MathUtils.damp(
        this.camPosCurrent.x,
        this.camPosTarget.x + swayX,
        2.8,
        delta,
      );
      this.camPosCurrent.y = THREE.MathUtils.damp(
        this.camPosCurrent.y,
        this.camPosTarget.y + swayY,
        2.8,
        delta,
      );
      this.camPosCurrent.z = THREE.MathUtils.damp(
        this.camPosCurrent.z,
        this.camPosTarget.z + zoomBeat,
        2.8,
        delta,
      );
      const camAlpha = 1 - Math.exp(-3.5 * delta);
      this.camTargetCurrent.lerp(this.camTargetTarget, camAlpha);
    }

    if (
      !Number.isFinite(this.camPosCurrent.x) ||
      !Number.isFinite(this.camPosCurrent.y) ||
      !Number.isFinite(this.camPosCurrent.z)
    ) {
      this.camPosCurrent.set(0.4, 8.8, 10.6);
    }
    if (
      !Number.isFinite(this.camTargetCurrent.x) ||
      !Number.isFinite(this.camTargetCurrent.y) ||
      !Number.isFinite(this.camTargetCurrent.z)
    ) {
      this.camTargetCurrent.set(0.25, 0.15, 0.0);
    }

    this.camera.position.copy(this.camPosCurrent);
    this.camera.lookAt(this.camTargetCurrent);
    this.camera.rotation.z += Math.sin(elapsed * 0.24) * 0.008;

    // Animate territories, staggered props, retro blinking markers & secession slide
    const isRetro = this.styleMode === 'retro';
    for (const rt of this.territories) {
      const isHighlighted = this.selectedId === rt.id || this.hoveredId === rt.id;
      const targetY = isHighlighted ? 0.04 : -0.08;
      rt.mesh.position.y = THREE.MathUtils.damp(rt.mesh.position.y, targetY, 8.0, delta);

      // Smoothly slide outward if active secession conflict
      rt.mesh.position.x = THREE.MathUtils.damp(
        rt.mesh.position.x,
        rt.slideOffset.x * THREE.MathUtils.clamp(this.eraProgress * 1.4, 0, 1),
        5.5,
        delta,
      );
      rt.mesh.position.z = THREE.MathUtils.damp(
        rt.mesh.position.z,
        rt.slideOffset.z * THREE.MathUtils.clamp(this.eraProgress * 1.4, 0, 1),
        5.5,
        delta,
      );
      rt.outlineLine.position.set(rt.mesh.position.x, 0, rt.mesh.position.z);
      rt.retroStepLine.position.set(rt.mesh.position.x, 0, rt.mesh.position.z);

      rt.lowBiomeGroup.scale.set(1, THREE.MathUtils.clamp(lowSpring, 0.04, 1.08), 1);
      rt.tallBiomeGroup.scale.set(1, THREE.MathUtils.clamp(tallSpring, 0.04, 1.08), 1);
      if (rt.fortGroup.visible) {
        rt.fortGroup.scale.set(1, THREE.MathUtils.clamp(tallSpring, 0.04, 1.08), 1);
      }

      if (isRetro && rt.retroMarker && rt.retroMarkerMat) {
        const blink = Math.floor(elapsed * 3.2 + rt.centroid.x) % 2 === 0;
        rt.retroMarkerMat.opacity = blink ? 0.95 : 0.2;
      }

      if (rt.blockadeGroup.visible) {
        rt.blockadeGroup.rotation.y = elapsed * 1.15;
        rt.blockadeMat.opacity = 0.65 + Math.sin(elapsed * 5.0) * 0.25;
      }
      if (rt.waterGroup.visible) {
        rt.waterMat.emissiveIntensity = 0.75 + Math.sin(elapsed * 4.2) * 0.45;
      }
      if (rt.pillSprite && rt.pillSprite.visible) {
        rt.pillSprite.position.y = rt.topY + 0.65 + Math.sin(elapsed * 2.1 + rt.centroid.x) * 0.035;
      }
    }

    // Animate route ribbons & movers (stage 1 reveal)
    for (const r of this.routes) {
      if (!r.group.visible || !r.activeType) continue;
      if (r.tubeMesh && r.tubeMesh.visible) {
        r.tubeMesh.scale.setScalar(routeReveal);
      }
      const baseSpeed =
        r.activeType === 'air'
          ? 0.42
          : r.activeType === 'rail'
            ? 0.52
            : r.activeType === 'trade'
              ? 0.32
              : 0.22;
      const speed = baseSpeed * this.statSpeedMult;
      r.movers.forEach((mover, idx) => {
        const rawT = elapsed * speed + idx / r.movers.length;
        const t = THREE.MathUtils.clamp(((rawT % 1) + 1) % 1, 0.001, 0.999);
        r.curve.getPointAt(t, _v3);
        r.curve.getTangentAt(t, _v3Tan);
        mover.position.copy(_v3);
        mover.rotation.y = Math.atan2(_v3Tan.x, _v3Tan.z);
      });
    }

    // Animate localized Major-Event Hotspots
    for (const hs of this.hotspots) {
      if (!hs.group.visible) continue;
      hs.shockwaveMat.uniforms.uTime.value = elapsed;
      hs.shockwaveMat.uniforms.uIntensity.value = hs.def.intensity;
      hs.beaconMesh.rotation.y = elapsed * 2.2;
      hs.beaconMesh.position.y = 0.42 + Math.sin(elapsed * 3.5) * 0.06;

      for (const p of hs.particles) {
        const cyc = ((elapsed * p.speed + p.phase) % 1 + 1) % 1;
        p.mesh.position.set(
          Math.cos(p.angle + elapsed * 0.8) * (p.radius + cyc * 0.16),
          0.12 + cyc * 0.78,
          Math.sin(p.angle + elapsed * 0.8) * (p.radius + cyc * 0.16),
        );
        p.mesh.scale.setScalar(1 - cyc * 0.65);
      }
    }

    // Animate Civilization-Style Conflict FX
    for (const cf of this.conflicts) {
      if (!cf.group.visible) continue;

      if (cf.def.type === 'secession') {
        const flash = Math.sin(elapsed * 10) > 0 ? 0xfef08a : 0xef4444;
        cf.fromT.outlineMat.color.setHex(flash);
        cf.fromT.retroStepMat.color.setHex(flash);
        if (cf.flagSprite) {
          cf.flagSprite.position.y =
            cf.fromT.topY + 0.55 + Math.min(0.45, this.eraProgress * 0.5) + Math.sin(elapsed * 3.2) * 0.05;
        }
        if (cf.clashSprite) {
          const s = 0.6 + Math.abs(Math.sin(elapsed * 6.5)) * 0.22;
          cf.clashSprite.scale.set(s * 1.6, s * 0.8, 1);
        }
      } else if (cf.def.type === 'bombardment' && cf.arcCurve && cf.projectiles) {
        cf.projectiles.forEach((pr) => {
          const raw = ((elapsed * 0.95 + pr.phase) % 1 + 1) % 1;
          const t = pr.dir === 1 ? raw : 1 - raw;
          const safeT = THREE.MathUtils.clamp(t, 0.005, 0.995);
          cf.arcCurve!.getPointAt(safeT, _v3);
          cf.arcCurve!.getTangentAt(safeT, _v3Tan);
          pr.mesh.position.copy(_v3);
          pr.mesh.rotation.y = Math.atan2(_v3Tan.x, _v3Tan.z);
        });
        cf.impactFlashes?.forEach((fl) => {
          const cyc = ((elapsed * 1.9 + fl.end * 0.5) % 1 + 1) % 1;
          const burst = Math.max(0, 1 - cyc * 3.2);
          fl.mesh.scale.setScalar(0.3 + burst * 1.6);
          fl.mat.opacity = burst * 0.9;
        });
      } else if (cf.def.type === 'civil_war') {
        const splitAmt = Math.sin(elapsed * 2.2) * 0.04 + 0.09;
        if (cf.halfA) {
          cf.halfA.position.x = cf.fromT.centroid.x - 0.28 - splitAmt;
          cf.halfA.position.z = cf.fromT.centroid.y + 0.14 + splitAmt * 0.5;
        }
        if (cf.halfB) {
          cf.halfB.position.x = cf.fromT.centroid.x + 0.28 + splitAmt;
          cf.halfB.position.z = cf.fromT.centroid.y - 0.14 - splitAmt * 0.5;
        }
        if (cf.casualtySprite) {
          const cyc = ((elapsed * 0.35) % 1 + 1) % 1;
          cf.casualtySprite.position.y = cf.fromT.topY + 0.72 + cyc * 0.38;
        }
      } else if (cf.def.type === 'merge' && cf.mergePulseRing && cf.mergePulseMat) {
        const cyc = ((elapsed * 0.7) % 1 + 1) % 1;
        const s = 0.6 + cyc * 2.2;
        cf.mergePulseRing.scale.set(s, s, 1);
        cf.mergePulseMat.opacity = (1 - cyc) * 0.85;
      }

      cf.smokes?.forEach((sm) => {
        const cyc = ((elapsed * 0.65 + sm.phase) % 1 + 1) % 1;
        sm.mesh.position.set(
          sm.origin.x + Math.sin(elapsed * 2 + sm.phase * 6) * 0.05,
          sm.origin.y + cyc * 0.58,
          sm.origin.z + cyc * 0.08,
        );
        sm.mesh.scale.setScalar(0.5 + cyc * 1.1);
        sm.mat.opacity = (1 - cyc) * 0.62;
      });
    }
  }

  public dispose(): void {
    this.disposeBoardResources();
    this.tableGridTex.dispose();
    this.retroGridTex.dispose();
    this.atmosphere.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
        const m = obj as THREE.Mesh | THREE.Line;
        m.geometry?.dispose();
        if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
        else m.material?.dispose();
      }
    });
  }
}
