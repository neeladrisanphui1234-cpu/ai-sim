import * as THREE from 'three';
import { ClashDomain, ClashSpec } from '../types/episode';
import { indiaLonLatToXZ } from './indiaGeo';

interface BattleImpact {
  group: THREE.Group;
  core: THREE.Mesh;
  coreMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  smoke: THREE.Mesh;
  smokeMat: THREE.MeshBasicMaterial;
  offsetX: number;
  offsetZ: number;
  t0: number;
}

interface TankUnit {
  group: THREE.Group;
  isAttacker: boolean;
  laneZ: number;
  startOffsetX: number;
  speedMult: number;
  hullMat: THREE.MeshStandardMaterial;
  turretMat: THREE.MeshStandardMaterial;
}

interface PlaneUnit {
  group: THREE.Group;
  laneZ: number;
  phase: number;
  altitude: number;
  bodyMat: THREE.MeshStandardMaterial;
}

interface NavalUnit {
  group: THREE.Group;
  isSub: boolean;
  isAttacker: boolean;
  laneZ: number;
  startX: number;
  hullMat: THREE.MeshStandardMaterial;
  wakeDots: THREE.Mesh[];
}

interface SonarRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  offsetX: number;
  offsetZ: number;
  phase: number;
}

interface SplashPlume {
  cone: THREE.Mesh;
  coneMat: THREE.MeshBasicMaterial;
  ring: THREE.Mesh;
  ringMat: THREE.MeshBasicMaterial;
  offsetX: number;
  offsetZ: number;
  t0: number;
}

interface ConvoyDot {
  mesh: THREE.Mesh;
  routeIdx: number;
  phase: number;
}

interface SatelliteRig {
  group: THREE.Group;
  orbitRadius: number;
  orbitTilt: number;
  phase: number;
  altitude: number;
}

const NAMED_ZONE_LONLAT: Array<{ pattern: RegExp; lon: number; lat: number }> = [
  { pattern: /\b(depsang|ladakh|galwan|aksai)\b/i, lon: 78.2, lat: 34.9 },
  { pattern: /\b(siliguri|chicken|doklam|sikkim)\b/i, lon: 88.5, lat: 26.8 },
  { pattern: /\b(tawang|arunachal)\b/i, lon: 91.9, lat: 27.6 },
  { pattern: /\b(indus|kashmir|loc|punjab|wagah)\b/i, lon: 74.2, lat: 32.1 },
  { pattern: /\b(andaman|nicobar|2049)\b/i, lon: 92.8, lat: 11.4 },
  { pattern: /\b(malacca|strait)\b/i, lon: 98.8, lat: 5.5 },
  { pattern: /\b(arabian|gwadar|karachi)\b/i, lon: 68.5, lat: 21.0 },
  { pattern: /\b(bay of bengal|chittagong)\b/i, lon: 89.2, lat: 16.5 },
  { pattern: /\b(gangetic|ganga|farmer|60m|90m|evac)\b/i, lon: 81.8, lat: 25.8 },
  { pattern: /\b(solar|orbit|dim)\b/i, lon: 79.5, lat: 22.0 },
];

/**
 * Resolve a ClashSpec to local slab XZ coordinates inside the Asian Theater.
 */
export function resolveClashLocalXZ(clash: ClashSpec): [number, number] {
  const hay = `${clash.zone ?? ''} ${clash.label ?? ''}`.replace(/[_-]+/g, ' ');
  for (const entry of NAMED_ZONE_LONLAT) {
    if (entry.pattern.test(hay)) {
      return indiaLonLatToXZ(entry.lon, entry.lat);
    }
  }
  // Map 0..100 viewport percentages cleanly onto Asian Theater coordinates
  const nx = (Math.max(0, Math.min(100, clash.x)) / 100 - 0.5) * 5.2;
  const nz = (Math.max(0, Math.min(100, clash.y)) / 100 - 0.5) * 5.4;
  return [nx, nz];
}

/**
 * Live Miniature 3D Battles Layer inside the Asian Theater Diorama.
 * Switches assets strictly by domain:
 *  - land / mountain: tiny 3D rolling tanks + swooping fighter planes + expanding territory border + flashes/smoke
 *  - naval: ZERO tanks — ocean wave ripples + dotted naval ship & submarine fleets + torpedo dashes + sonar pings + splashes
 *  - migration: animated dotted convoys streaming north from Gangetic plain to glowing Himalayan shelters
 *  - orbital: orbiting satellites casting translucent cooling shimmer cone downward
 * 100% deterministic from shotProgress/shotElapsedSec (zero setTimeout).
 */
export class MiniBattleLayer {
  public readonly root = new THREE.Group();
  private readonly battleAnchor = new THREE.Group();

  // Domain subgroups
  private readonly landGroup = new THREE.Group();
  private readonly navalGroup = new THREE.Group();
  private readonly migrationGroup = new THREE.Group();
  private readonly orbitalGroup = new THREE.Group();

  // Land / Mountain assets
  private readonly tanks: TankUnit[] = [];
  private readonly planes: PlaneUnit[] = [];
  private readonly impacts: BattleImpact[] = [];
  private readonly territoryWashMesh: THREE.Mesh;
  private readonly territoryWashMat: THREE.MeshBasicMaterial;
  private readonly frontlineMesh: THREE.Mesh;
  private readonly frontlineMat: THREE.MeshBasicMaterial;
  private readonly landTracers: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; laneZ: number; dir: number; phase: number }[] = [];

  // Naval assets (ZERO tanks)
  private readonly navalUnits: NavalUnit[] = [];
  private readonly waveStrips: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; baseX: number; baseZ: number; phase: number }[] = [];
  private readonly torpedoes: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; laneZ: number; dir: number; phase: number }[] = [];
  private readonly sonarRings: SonarRing[] = [];
  private readonly splashes: SplashPlume[] = [];

  // Migration assets
  private readonly convoyRoutes: THREE.CatmullRomCurve3[] = [];
  private readonly convoyDots: ConvoyDot[] = [];
  private readonly shelterRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];

  // Orbital assets
  private readonly satellites: SatelliteRig[] = [];
  private readonly shimmerCone: THREE.Mesh;
  private readonly shimmerConeMat: THREE.MeshBasicMaterial;
  private readonly shimmerRings: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number }[] = [];

  // 3D World-Space Yellow Target Ring + Reticle Ticks + Strike Chevrons
  private readonly targetGroup = new THREE.Group();
  private readonly targetRingMesh: THREE.Mesh;
  private readonly targetRingMat: THREE.MeshBasicMaterial;
  private readonly targetOuterMesh: THREE.Mesh;
  private readonly targetOuterMat: THREE.MeshBasicMaterial;
  private readonly strikeChevrons: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; phase: number; offsetZ: number }[] = [];

  private activeClash: ClashSpec | null = null;
  private activeDomain: ClashDomain = 'land';
  private localXZ: [number, number] = [0, 0];
  private anchorSlabX = 0;

  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];

  constructor() {
    this.root.name = 'MiniBattleLayer';
    this.root.visible = false;
    this.root.add(this.battleAnchor);

    this.battleAnchor.add(this.landGroup);
    this.battleAnchor.add(this.navalGroup);
    this.battleAnchor.add(this.migrationGroup);
    this.battleAnchor.add(this.orbitalGroup);
    this.battleAnchor.add(this.targetGroup);

    // 3D Yellow Target Ring (#facc15) & Rotating Reticle Ticks
    const tgtInnerGeo = new THREE.RingGeometry(0.48, 0.54, 40);
    tgtInnerGeo.rotateX(-Math.PI / 2);
    const tgtOuterGeo = new THREE.RingGeometry(0.72, 0.76, 40, 1, 0, Math.PI * 1.65);
    tgtOuterGeo.rotateX(-Math.PI / 2);
    this.targetRingMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.targetOuterMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.targetRingMesh = new THREE.Mesh(tgtInnerGeo, this.targetRingMat);
    this.targetRingMesh.position.y = 0.055;
    this.targetOuterMesh = new THREE.Mesh(tgtOuterGeo, this.targetOuterMat);
    this.targetOuterMesh.position.y = 0.06;
    this.targetGroup.add(this.targetRingMesh, this.targetOuterMesh);
    this.disposableGeos.push(tgtInnerGeo, tgtOuterGeo);
    this.disposableMats.push(this.targetRingMat, this.targetOuterMat);

    // 3D Strike Chevrons moving along battle frontline vector
    const chevGeo = new THREE.ConeGeometry(0.065, 0.14, 3);
    chevGeo.rotateZ(-Math.PI / 2);
    chevGeo.scale(1, 0.35, 1.35);
    this.disposableGeos.push(chevGeo);
    for (let c = 0; c < 3; c++) {
      const cMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.85,
      });
      this.disposableMats.push(cMat);
      const cMesh = new THREE.Mesh(chevGeo, cMat);
      cMesh.position.set(-0.4 + c * 0.32, 0.08, (c - 1) * 0.16);
      this.landGroup.add(cMesh);
      this.strikeChevrons.push({ mesh: cMesh, mat: cMat, phase: c * 0.33, offsetZ: (c - 1) * 0.18 });
    }

    // =========================================================================
    // 1. LAND / MOUNTAIN BATTLE ASSETS (Tanks + Planes + Expanding Border)
    // =========================================================================
    const washGeo = new THREE.PlaneGeometry(1.7, 1.35);
    washGeo.rotateX(-Math.PI / 2);
    this.territoryWashMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    this.territoryWashMesh = new THREE.Mesh(washGeo, this.territoryWashMat);
    this.territoryWashMesh.position.set(-0.45, 0.03, 0);
    this.landGroup.add(this.territoryWashMesh);
    this.disposableGeos.push(washGeo);
    this.disposableMats.push(this.territoryWashMat);

    const frontGeo = new THREE.BoxGeometry(0.045, 0.05, 1.4);
    this.frontlineMat = new THREE.MeshBasicMaterial({
      color: 0xf87171,
      transparent: true,
      opacity: 0.92,
    });
    this.frontlineMesh = new THREE.Mesh(frontGeo, this.frontlineMat);
    this.frontlineMesh.position.set(0, 0.06, 0);
    this.landGroup.add(this.frontlineMesh);
    this.disposableGeos.push(frontGeo);
    this.disposableMats.push(this.frontlineMat);

    // Shared tank geometries
    const trackGeo = new THREE.BoxGeometry(0.18, 0.035, 0.032);
    const hullGeo = new THREE.BoxGeometry(0.16, 0.045, 0.095);
    const turretGeo = new THREE.CylinderGeometry(0.036, 0.044, 0.038, 6);
    const barrelGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.13, 5);
    barrelGeo.rotateZ(Math.PI / 2);
    const trackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });
    const barrelMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.5, roughness: 0.3 });
    this.disposableGeos.push(trackGeo, hullGeo, turretGeo, barrelGeo);
    this.disposableMats.push(trackMat, barrelMat);

    const tankSpecs = [
      { atk: true, laneZ: -0.45, x0: -0.95, spd: 1.0 },
      { atk: true, laneZ: -0.15, x0: -1.1, spd: 0.94 },
      { atk: true, laneZ: 0.18, x0: -0.9, spd: 1.06 },
      { atk: true, laneZ: 0.46, x0: -1.05, spd: 0.98 },
      { atk: false, laneZ: -0.35, x0: 0.88, spd: 0.3 },
      { atk: false, laneZ: 0.05, x0: 0.96, spd: 0.22 },
      { atk: false, laneZ: 0.4, x0: 0.84, spd: 0.26 },
    ];
    for (const ts of tankSpecs) {
      const g = new THREE.Group();
      const hullMat = new THREE.MeshStandardMaterial({
        color: ts.atk ? 0x991b1b : 0x1d4ed8,
        roughness: 0.55,
        metalness: 0.35,
      });
      const turretMat = new THREE.MeshStandardMaterial({
        color: ts.atk ? 0xef4444 : 0x3b82f6,
        emissive: ts.atk ? 0xef4444 : 0x3b82f6,
        emissiveIntensity: 0.55,
        roughness: 0.35,
      });
      this.disposableMats.push(hullMat, turretMat);

      const tL = new THREE.Mesh(trackGeo, trackMat);
      tL.position.set(0, 0.02, -0.05);
      const tR = new THREE.Mesh(trackGeo, trackMat);
      tR.position.set(0, 0.02, 0.05);
      const hull = new THREE.Mesh(hullGeo, hullMat);
      hull.position.set(0, 0.045, 0);
      const turret = new THREE.Mesh(turretGeo, turretMat);
      turret.position.set(-0.01, 0.082, 0);
      const barrel = new THREE.Mesh(barrelGeo, barrelMat);
      barrel.position.set(0.075, 0.084, 0);
      g.add(tL, tR, hull, turret, barrel);
      if (!ts.atk) g.rotation.y = Math.PI;
      this.landGroup.add(g);
      this.tanks.push({
        group: g,
        isAttacker: ts.atk,
        laneZ: ts.laneZ,
        startOffsetX: ts.x0,
        speedMult: ts.spd,
        hullMat,
        turretMat,
      });
    }

    // Tiny 3D swooping fighter planes
    const fuseGeo = new THREE.ConeGeometry(0.026, 0.22, 5);
    fuseGeo.rotateZ(-Math.PI / 2);
    const wingGeo = new THREE.BoxGeometry(0.075, 0.008, 0.24);
    const tailGeo = new THREE.BoxGeometry(0.04, 0.045, 0.008);
    const burnerGeo = new THREE.SphereGeometry(0.018, 6, 6);
    const burnerMat = new THREE.MeshBasicMaterial({ color: 0xfdba74 });
    this.disposableGeos.push(fuseGeo, wingGeo, tailGeo, burnerGeo);
    this.disposableMats.push(burnerMat);

    for (let i = 0; i < 3; i++) {
      const pg = new THREE.Group();
      const bodyMat = new THREE.MeshStandardMaterial({
        color: 0xe2e8f0,
        emissive: 0x38bdf8,
        emissiveIntensity: 0.35,
        metalness: 0.65,
        roughness: 0.25,
      });
      this.disposableMats.push(bodyMat);
      const fuse = new THREE.Mesh(fuseGeo, bodyMat);
      const wing = new THREE.Mesh(wingGeo, bodyMat);
      wing.position.set(-0.015, 0, 0);
      const tail = new THREE.Mesh(tailGeo, bodyMat);
      tail.position.set(-0.085, 0.02, 0);
      const burner = new THREE.Mesh(burnerGeo, burnerMat);
      burner.position.set(-0.115, 0, 0);
      pg.add(fuse, wing, tail, burner);
      this.landGroup.add(pg);
      this.planes.push({
        group: pg,
        laneZ: (i - 1) * 0.42,
        phase: i * 0.33,
        altitude: 0.56 + (i % 2) * 0.16,
        bodyMat,
      });
    }

    // Land artillery tracers
    const tracerGeo = new THREE.CylinderGeometry(0.009, 0.009, 0.18, 5);
    tracerGeo.rotateZ(Math.PI / 2);
    this.disposableGeos.push(tracerGeo);
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfb923c : 0x60a5fa,
        transparent: true,
        opacity: 0.95,
      });
      this.disposableMats.push(mat);
      const m = new THREE.Mesh(tracerGeo, mat);
      this.landGroup.add(m);
      this.landTracers.push({
        mesh: m,
        mat,
        laneZ: (i - 1.5) * 0.28,
        dir: i % 2 === 0 ? 1 : -1,
        phase: i * 0.24,
      });
    }

    // Impact flashes + shock rings + rising smoke puffs
    const coreGeo = new THREE.SphereGeometry(0.085, 10, 8);
    const ringGeo = new THREE.RingGeometry(0.08, 0.125, 24);
    ringGeo.rotateX(-Math.PI / 2);
    const smokeGeo = new THREE.SphereGeometry(0.095, 8, 6);
    this.disposableGeos.push(coreGeo, ringGeo, smokeGeo);

    const impactSpecs = [
      { x: -0.15, z: -0.25, t0: 0.12 },
      { x: 0.24, z: 0.15, t0: 0.34 },
      { x: -0.05, z: 0.32, t0: 0.58 },
      { x: 0.18, z: -0.28, t0: 0.78 },
    ];
    for (const imp of impactSpecs) {
      const ig = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({
        color: 0xffedd5,
        transparent: true,
        opacity: 0,
      });
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xfb923c,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      const smokeMat = new THREE.MeshBasicMaterial({
        color: 0x0f172a,
        transparent: true,
        opacity: 0,
      });
      this.disposableMats.push(coreMat, ringMat, smokeMat);
      const core = new THREE.Mesh(coreGeo, coreMat);
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = 0.04;
      const smoke = new THREE.Mesh(smokeGeo, smokeMat);
      ig.add(core, ring, smoke);
      this.landGroup.add(ig);
      this.impacts.push({
        group: ig,
        core,
        coreMat,
        ring,
        ringMat,
        smoke,
        smokeMat,
        offsetX: imp.x,
        offsetZ: imp.z,
        t0: imp.t0,
      });
    }

    // =========================================================================
    // 2. NAVAL BATTLE ASSETS (ZERO TANKS: Waves + Ships/Subs + Torpedoes + Sonar + Splashes)
    // =========================================================================
    const waveGeo = new THREE.PlaneGeometry(0.45, 0.032);
    waveGeo.rotateX(-Math.PI / 2);
    this.disposableGeos.push(waveGeo);
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.26,
        depthWrite: false,
      });
      this.disposableMats.push(mat);
      const m = new THREE.Mesh(waveGeo, mat);
      const bx = ((i % 5) - 2) * 0.52 + (i % 2) * 0.14;
      const bz = (Math.floor(i / 5) - 1) * 0.52;
      m.position.set(bx, 0.015, bz);
      this.navalGroup.add(m);
      this.waveStrips.push({ mesh: m, mat, baseX: bx, baseZ: bz, phase: i * 0.7 });
    }

    // Naval ship & submarine hulls + dotted wakes
    const shipHullGeo = new THREE.ConeGeometry(0.048, 0.28, 4);
    shipHullGeo.rotateZ(-Math.PI / 2);
    const shipBridgeGeo = new THREE.BoxGeometry(0.065, 0.05, 0.042);
    const subHullGeo = new THREE.CapsuleGeometry(0.026, 0.18, 4, 8);
    subHullGeo.rotateZ(Math.PI / 2);
    const subTowerGeo = new THREE.BoxGeometry(0.04, 0.045, 0.024);
    const wakeDotGeo = new THREE.SphereGeometry(0.016, 6, 6);
    const wakeMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.58,
    });
    this.disposableGeos.push(shipHullGeo, shipBridgeGeo, subHullGeo, subTowerGeo, wakeDotGeo);
    this.disposableMats.push(wakeMat);

    const navalSpecs = [
      { sub: false, atk: true, laneZ: -0.45, x0: -0.95 },
      { sub: true, atk: true, laneZ: -0.08, x0: -0.78 },
      { sub: false, atk: true, laneZ: 0.38, x0: -0.9 },
      { sub: false, atk: false, laneZ: -0.32, x0: 0.92 },
      { sub: true, atk: false, laneZ: 0.14, x0: 0.76 },
      { sub: false, atk: false, laneZ: 0.48, x0: 0.88 },
    ];
    for (const ns of navalSpecs) {
      const ng = new THREE.Group();
      const hullMat = new THREE.MeshStandardMaterial({
        color: ns.atk ? 0xef4444 : 0x38bdf8,
        emissive: ns.atk ? 0xef4444 : 0x0ea5e9,
        emissiveIntensity: 0.55,
        roughness: 0.35,
        metalness: 0.45,
      });
      this.disposableMats.push(hullMat);
      if (ns.sub) {
        const hull = new THREE.Mesh(subHullGeo, hullMat);
        hull.position.y = 0.028;
        const tower = new THREE.Mesh(subTowerGeo, hullMat);
        tower.position.set(0.01, 0.06, 0);
        ng.add(hull, tower);
      } else {
        const hull = new THREE.Mesh(shipHullGeo, hullMat);
        hull.position.y = 0.036;
        const bridge = new THREE.Mesh(shipBridgeGeo, hullMat);
        bridge.position.set(-0.02, 0.072, 0);
        ng.add(hull, bridge);
      }
      // Dotted wake trail behind each vessel
      const wakeDots: THREE.Mesh[] = [];
      for (let w = 0; w < 4; w++) {
        const dot = new THREE.Mesh(wakeDotGeo, wakeMat);
        dot.position.set(-0.18 - w * 0.085, 0.018, 0);
        dot.scale.setScalar(1 - w * 0.18);
        ng.add(dot);
        wakeDots.push(dot);
      }
      if (!ns.atk) ng.rotation.y = Math.PI;
      this.navalGroup.add(ng);
      this.navalUnits.push({
        group: ng,
        isSub: ns.sub,
        isAttacker: ns.atk,
        laneZ: ns.laneZ,
        startX: ns.x0,
        hullMat,
        wakeDots,
      });
    }

    // Glowing torpedo / naval shell dashes
    const torpGeo = new THREE.BoxGeometry(0.16, 0.016, 0.018);
    this.disposableGeos.push(torpGeo);
    for (let i = 0; i < 4; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0x38bdf8 : 0xfb7185,
        transparent: true,
        opacity: 0.92,
      });
      this.disposableMats.push(mat);
      const m = new THREE.Mesh(torpGeo, mat);
      this.navalGroup.add(m);
      this.torpedoes.push({
        mesh: m,
        mat,
        laneZ: (i - 1.5) * 0.28,
        dir: i % 2 === 0 ? 1 : -1,
        phase: i * 0.25,
      });
    }

    // Expanding sonar ping rings
    const sonarGeo = new THREE.RingGeometry(0.1, 0.125, 32);
    sonarGeo.rotateX(-Math.PI / 2);
    this.disposableGeos.push(sonarGeo);
    const sonarPos = [
      { x: -0.45, z: -0.08, p: 0.0 },
      { x: 0.42, z: 0.14, p: 0.35 },
      { x: 0.0, z: -0.24, p: 0.68 },
    ];
    for (const sp of sonarPos) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this.disposableMats.push(mat);
      const mesh = new THREE.Mesh(sonarGeo, mat);
      mesh.position.set(sp.x, 0.03, sp.z);
      this.navalGroup.add(mesh);
      this.sonarRings.push({ mesh, mat, offsetX: sp.x, offsetZ: sp.z, phase: sp.p });
    }

    // Water-plume splash bursts
    const splashConeGeo = new THREE.ConeGeometry(0.055, 0.22, 8);
    const splashRingGeo = new THREE.RingGeometry(0.06, 0.095, 20);
    splashRingGeo.rotateX(-Math.PI / 2);
    this.disposableGeos.push(splashConeGeo, splashRingGeo);
    const splashSpecs = [
      { x: -0.1, z: -0.22, t0: 0.12 },
      { x: 0.22, z: 0.16, t0: 0.34 },
      { x: -0.18, z: 0.28, t0: 0.58 },
      { x: 0.15, z: -0.3, t0: 0.78 },
    ];
    for (const ss of splashSpecs) {
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0xe0f2fe,
        transparent: true,
        opacity: 0,
      });
      const rMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      });
      this.disposableMats.push(coneMat, rMat);
      const cone = new THREE.Mesh(splashConeGeo, coneMat);
      const ring = new THREE.Mesh(splashRingGeo, rMat);
      cone.position.set(ss.x, 0.08, ss.z);
      ring.position.set(ss.x, 0.025, ss.z);
      this.navalGroup.add(cone, ring);
      this.splashes.push({
        cone,
        coneMat,
        ring,
        ringMat: rMat,
        offsetX: ss.x,
        offsetZ: ss.z,
        t0: ss.t0,
      });
    }

    // =========================================================================
    // 3. MIGRATION ASSETS (Dotted Convoys -> Himalayan Shelter Markers)
    // =========================================================================
    const routeDefs: [number, number][][] = [
      [
        [81.5, 25.0],
        [79.6, 27.2],
        [78.2, 29.8],
        [77.4, 31.8],
      ],
      [
        [84.5, 25.3],
        [82.2, 26.8],
        [80.2, 29.1],
        [79.6, 30.8],
      ],
      [
        [87.2, 24.4],
        [86.8, 26.2],
        [88.2, 27.6],
        [88.5, 28.0],
      ],
    ];
    const convoyDotGeo = new THREE.SphereGeometry(0.032, 7, 7);
    const convoyDotMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
    const shelterGeo = new THREE.CylinderGeometry(0.06, 0.08, 0.05, 8);
    const shelterMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
    this.disposableGeos.push(convoyDotGeo, shelterGeo);
    this.disposableMats.push(convoyDotMat, shelterMat);

    routeDefs.forEach((pts, rIdx) => {
      const vecs = pts.map(([lon, lat]) => {
        const [rx, rz] = indiaLonLatToXZ(lon, lat);
        return new THREE.Vector3(rx, 0.28, rz);
      });
      const curve = new THREE.CatmullRomCurve3(vecs);
      this.convoyRoutes.push(curve);

      // Subtle dashed route spline
      const curveGeo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(28));
      const curveMat = new THREE.LineBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.42,
      });
      this.disposableGeos.push(curveGeo);
      this.disposableMats.push(curveMat);
      this.migrationGroup.add(new THREE.Line(curveGeo, curveMat));

      // 12 convoy dots per route
      for (let d = 0; d < 12; d++) {
        const dot = new THREE.Mesh(convoyDotGeo, convoyDotMat);
        this.migrationGroup.add(dot);
        this.convoyDots.push({ mesh: dot, routeIdx: rIdx, phase: d / 12 });
      }

      // Northern Himalayan shelter beacon at route destination
      const dest = vecs[vecs.length - 1];
      const dome = new THREE.Mesh(shelterGeo, shelterMat);
      dome.position.set(dest.x, 0.27, dest.z);
      this.migrationGroup.add(dome);

      const sRingMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.75,
        side: THREE.DoubleSide,
      });
      this.disposableMats.push(sRingMat);
      const sRing = new THREE.Mesh(sonarGeo, sRingMat);
      sRing.position.set(dest.x, 0.28, dest.z);
      this.migrationGroup.add(sRing);
      this.shelterRings.push({ mesh: sRing, mat: sRingMat, phase: rIdx * 0.33 });
    });

    // =========================================================================
    // 4. ORBITAL ASSETS (Satellites + Translucent Cooling Shimmer Cone)
    // =========================================================================
    const satBusGeo = new THREE.BoxGeometry(0.08, 0.06, 0.08);
    const satPanelGeo = new THREE.BoxGeometry(0.32, 0.012, 0.075);
    const satBusMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      emissive: 0x7dd3fc,
      emissiveIntensity: 0.6,
      metalness: 0.7,
      roughness: 0.2,
    });
    const satPanelMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      emissive: 0x38bdf8,
      emissiveIntensity: 0.45,
      metalness: 0.5,
      roughness: 0.25,
    });
    this.disposableGeos.push(satBusGeo, satPanelGeo);
    this.disposableMats.push(satBusMat, satPanelMat);

    for (let i = 0; i < 3; i++) {
      const sg = new THREE.Group();
      const bus = new THREE.Mesh(satBusGeo, satBusMat);
      const panels = new THREE.Mesh(satPanelGeo, satPanelMat);
      sg.add(bus, panels);
      this.orbitalGroup.add(sg);
      this.satellites.push({
        group: sg,
        orbitRadius: 1.55 + i * 0.42,
        orbitTilt: (i - 1) * 0.26,
        phase: (i * Math.PI * 2) / 3,
        altitude: 2.15 + i * 0.22,
      });
    }

    const coneGeo = new THREE.ConeGeometry(2.15, 2.35, 28, 1, true);
    this.shimmerConeMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.shimmerCone = new THREE.Mesh(coneGeo, this.shimmerConeMat);
    this.shimmerCone.position.set(0, 1.18, 0);
    this.orbitalGroup.add(this.shimmerCone);
    this.disposableGeos.push(coneGeo);
    this.disposableMats.push(this.shimmerConeMat);

    for (let i = 0; i < 3; i++) {
      const rMat = new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      this.disposableMats.push(rMat);
      const rMesh = new THREE.Mesh(sonarGeo, rMat);
      rMesh.position.set(0, 0.35 + i * 0.65, 0);
      this.orbitalGroup.add(rMesh);
      this.shimmerRings.push({ mesh: rMesh, mat: rMat, phase: i * 0.33 });
    }
  }

  public setBattle(
    clash: ClashSpec | null,
    domain: ClashDomain,
    anchorSlabX: number,
  ): void {
    this.activeClash = clash;
    this.activeDomain = domain;
    this.anchorSlabX = anchorSlabX;

    if (!clash) {
      this.root.visible = false;
      return;
    }

    this.root.visible = true;
    this.root.position.set(anchorSlabX, 0, 0);
    this.localXZ = resolveClashLocalXZ(clash);

    const isMigration = domain === 'migration';
    const isOrbital = domain === 'orbital';
    const isNaval = domain === 'naval';
    const isLand = domain === 'land' || domain === 'mountain';

    this.landGroup.visible = isLand;
    this.navalGroup.visible = isNaval;
    this.migrationGroup.visible = isMigration;
    this.orbitalGroup.visible = isOrbital;

    if (isMigration || isOrbital) {
      // Migration & orbital span India/Asia directly in slab coordinates
      this.battleAnchor.position.set(0, 0, 0);
      this.battleAnchor.rotation.y = 0;
    } else {
      const yLift = isNaval ? -0.31 : 0.24;
      this.battleAnchor.position.set(this.localXZ[0], yLift, this.localXZ[1]);
      this.battleAnchor.rotation.y = THREE.MathUtils.degToRad(-(clash.angleDeg ?? 0));
    }

    // Apply faction colors
    const atkHex = clash.attackerColor ?? '#ef4444';
    const defHex = clash.defenderColor ?? '#3b82f6';
    const atkColor = new THREE.Color(atkHex);
    const defColor = new THREE.Color(defHex);

    this.territoryWashMat.color.copy(atkColor);
    this.frontlineMat.color.copy(atkColor);
    for (const tk of this.tanks) {
      const c = tk.isAttacker ? atkColor : defColor;
      tk.hullMat.color.copy(c).multiplyScalar(0.75);
      tk.turretMat.color.copy(c);
      tk.turretMat.emissive.copy(c);
    }
    for (const nu of this.navalUnits) {
      const c = nu.isAttacker ? atkColor : defColor;
      nu.hullMat.color.copy(c);
      nu.hullMat.emissive.copy(c);
    }
  }

  public getFocusWorldXZ(): [number, number] | null {
    if (!this.activeClash) return null;
    if (this.activeDomain === 'migration') {
      const [mx, mz] = indiaLonLatToXZ(82.2, 27.6);
      return [this.anchorSlabX + mx, mz];
    }
    if (this.activeDomain === 'orbital') {
      const [ox, oz] = indiaLonLatToXZ(79.5, 22.0);
      return [this.anchorSlabX + ox, oz];
    }
    return [this.anchorSlabX + this.localXZ[0], this.localXZ[1]];
  }

  public getActiveDomain(): ClashDomain | null {
    return this.activeClash ? this.activeDomain : null;
  }

  public getAnchorWorldPos(out: THREE.Vector3): THREE.Vector3 | null {
    if (!this.activeClash || !this.root.visible) return null;
    const [wx, wz] = this.getFocusWorldXZ() ?? [this.anchorSlabX, 0];
    const wy = this.activeDomain === 'naval' ? -0.24 : 0.32;
    return out.set(wx, wy, wz);
  }

  public update(shotProgress: number, elapsedSec: number): void {
    if (!this.activeClash || !this.root.visible) return;
    const p = Math.max(0, Math.min(1, shotProgress));
    const intensity = Math.max(0.25, Math.min(1, this.activeClash.intensity ?? 0.85));

    // Yellow 3D Target Ring pulse + outer reticle rotation (world-anchored)
    this.targetGroup.visible = this.activeDomain !== 'orbital';
    if (this.targetGroup.visible) {
      if (this.activeDomain === 'migration') {
        const [mx, mz] = indiaLonLatToXZ(78.2, 31.0);
        this.targetGroup.position.set(mx, 0.29, mz);
      } else {
        this.targetGroup.position.set(0, 0, 0);
      }
      const ringPulse = 1.0 + 0.08 * Math.sin(elapsedSec * 4.5);
      this.targetRingMesh.scale.setScalar(ringPulse);
      this.targetRingMat.opacity = 0.72 + 0.22 * Math.sin(elapsedSec * 5.2);
      this.targetOuterMesh.rotation.y = elapsedSec * 1.15;
      this.targetOuterMesh.scale.setScalar(1.0 + 0.05 * Math.cos(elapsedSec * 3.8));
    }

    if (this.landGroup.visible) {
      // Strike chevrons marching across contested border
      for (const ch of this.strikeChevrons) {
        const cyc = (p * 1.9 + ch.phase) % 1;
        ch.mesh.position.set(-0.7 + cyc * 1.35, 0.09, ch.offsetZ);
        ch.mat.opacity = Math.sin(cyc * Math.PI) * 0.9;
      }
      // Expanding territory wash & glowing frontline pushing forward with shotProgress
      const advance = p * 0.72;
      this.territoryWashMesh.scale.x = 0.55 + advance * 0.95;
      this.territoryWashMesh.position.x = -0.78 + (this.territoryWashMesh.scale.x * 1.7) * 0.25;
      this.territoryWashMat.opacity = 0.2 + 0.14 * Math.sin(elapsedSec * 3.5);
      this.frontlineMesh.position.x = -0.2 + advance * 0.85;

      // Rolling 3D tanks
      for (const tk of this.tanks) {
        const xPos = tk.isAttacker
          ? tk.startOffsetX + p * 0.78 * tk.speedMult
          : tk.startOffsetX - p * 0.18 * tk.speedMult;
        const bob = Math.sin(elapsedSec * 14 + tk.laneZ * 9) * 0.004;
        tk.group.position.set(xPos, bob, tk.laneZ);
      }

      // Swooping 3D fighter planes
      for (const pl of this.planes) {
        const cycle = (p * 1.6 + pl.phase) % 1;
        const px = -1.45 + cycle * 2.9;
        const py = pl.altitude - Math.sin(cycle * Math.PI) * 0.22;
        const pz = pl.laneZ + Math.sin(cycle * Math.PI * 2) * 0.14;
        pl.group.position.set(px, py, pz);
        pl.group.rotation.z = -Math.cos(cycle * Math.PI) * 0.28;
        pl.group.rotation.x = Math.sin(cycle * Math.PI * 2) * 0.35;
      }

      // Artillery tracers
      for (const tr of this.landTracers) {
        const local = (p * 2.4 + tr.phase) % 1;
        const t = local / 0.45;
        if (t > 1) {
          tr.mesh.visible = false;
          continue;
        }
        tr.mesh.visible = true;
        const startX = tr.dir > 0 ? -0.75 + p * 0.35 : 0.78;
        const endX = tr.dir > 0 ? 0.65 : -0.55 + p * 0.35;
        const x = THREE.MathUtils.lerp(startX, endX, t);
        const y = 0.1 + Math.sin(t * Math.PI) * 0.28;
        tr.mesh.position.set(x, y, tr.laneZ);
        tr.mesh.rotation.z = (tr.dir > 0 ? 1 : -1) * Math.cos(t * Math.PI) * 0.45;
      }

      // Impact flashes + expanding shock rings + rising smoke puffs
      for (const imp of this.impacts) {
        const age = (p - imp.t0) / 0.22;
        if (age <= 0 || age >= 1.6) {
          imp.group.visible = false;
          continue;
        }
        imp.group.visible = true;
        imp.group.position.set(imp.offsetX, 0.04, imp.offsetZ);

        const flashAge = Math.min(1, age);
        imp.core.scale.setScalar(0.5 + flashAge * 1.6);
        imp.coreMat.opacity = Math.max(0, 1 - flashAge * 1.55) * intensity;

        imp.ring.scale.setScalar(0.4 + flashAge * 3.8);
        imp.ringMat.opacity = Math.max(0, 1 - flashAge) * 0.8 * intensity;

        const smokeAge = Math.min(1, age / 1.5);
        imp.smoke.position.set(smokeAge * 0.18, 0.06 + smokeAge * 0.42, -smokeAge * 0.08);
        imp.smoke.scale.setScalar(0.5 + smokeAge * 1.9);
        imp.smokeMat.opacity = Math.sin(smokeAge * Math.PI) * 0.48 * intensity;
      }
    } else if (this.navalGroup.visible) {
      // Animated ocean wave ripples
      for (const ws of this.waveStrips) {
        const wave = Math.sin(elapsedSec * 2.8 + ws.phase);
        ws.mesh.position.x = ws.baseX + wave * 0.09;
        ws.mesh.position.y = 0.015 + Math.cos(elapsedSec * 2.2 + ws.phase) * 0.006;
        ws.mat.opacity = 0.14 + (0.5 + 0.5 * wave) * 0.22;
      }

      // Maneuvering naval ships & submarines
      for (const nu of this.navalUnits) {
        const advance = p * 0.52;
        const x = nu.isAttacker ? nu.startX + advance : nu.startX - advance * 0.72;
        const z = nu.laneZ + Math.sin(p * Math.PI * 2 + nu.laneZ * 5) * 0.09;
        const bob = Math.sin(elapsedSec * 3.6 + nu.laneZ * 7) * 0.008;
        nu.group.position.set(x, bob, z);
        nu.group.rotation.z = Math.sin(elapsedSec * 3.0 + nu.laneZ * 5) * 0.06;
      }

      // Glowing torpedo / shell dashes
      for (const tp of this.torpedoes) {
        const local = (p * 2.6 + tp.phase) % 1;
        const t = local / 0.55;
        if (t > 1) {
          tp.mesh.visible = false;
          continue;
        }
        tp.mesh.visible = true;
        const x = tp.dir > 0 ? THREE.MathUtils.lerp(-0.7, 0.65, t) : THREE.MathUtils.lerp(0.7, -0.65, t);
        tp.mesh.position.set(x, 0.04, tp.laneZ);
      }

      // Expanding sonar ping rings
      for (const sr of this.sonarRings) {
        const cyc = (elapsedSec * 0.65 + sr.phase) % 1;
        sr.mesh.scale.setScalar(0.4 + cyc * 4.2);
        sr.mat.opacity = (1 - cyc) * 0.68;
      }

      // Water-plume splash bursts
      for (const sp of this.splashes) {
        const age = (p - sp.t0) / 0.2;
        if (age <= 0 || age >= 1) {
          sp.cone.visible = false;
          sp.ring.visible = false;
          continue;
        }
        sp.cone.visible = true;
        sp.ring.visible = true;
        const rise = Math.sin(age * Math.PI);
        sp.cone.scale.set(0.7 + age * 0.6, 0.3 + rise * 1.4, 0.7 + age * 0.6);
        sp.cone.position.y = 0.03 + rise * 0.11;
        sp.coneMat.opacity = (1 - age) * 0.88 * intensity;

        sp.ring.scale.setScalar(0.5 + age * 3.4);
        sp.ringMat.opacity = (1 - age) * 0.72 * intensity;
      }
    } else if (this.migrationGroup.visible) {
      // Dotted convoys streaming north along curved routes
      for (const cd of this.convoyDots) {
        const route = this.convoyRoutes[cd.routeIdx];
        if (!route) continue;
        const t = (p * 1.35 + cd.phase) % 1;
        route.getPointAt(t, cd.mesh.position);
        cd.mesh.position.y += 0.02 + Math.sin(elapsedSec * 6 + cd.phase * 12) * 0.008;
      }
      for (const sr of this.shelterRings) {
        const cyc = (elapsedSec * 0.8 + sr.phase) % 1;
        sr.mesh.scale.setScalar(0.4 + cyc * 2.6);
        sr.mat.opacity = (1 - cyc) * 0.75;
      }
    } else if (this.orbitalGroup.visible) {
      // Orbiting satellites + cooling shimmer cone
      for (const sat of this.satellites) {
        const ang = sat.phase + elapsedSec * 0.75 + p * 1.8;
        const x = Math.cos(ang) * sat.orbitRadius;
        const z = Math.sin(ang) * sat.orbitRadius * 0.78;
        const y = sat.altitude + Math.sin(ang) * sat.orbitTilt;
        sat.group.position.set(x, y, z);
        sat.group.lookAt(0, 0.2, 0);
      }
      this.shimmerConeMat.opacity = 0.1 + 0.06 * Math.sin(elapsedSec * 2.6);
      for (const sr of this.shimmerRings) {
        const cyc = (elapsedSec * 0.45 + sr.phase) % 1;
        sr.mesh.position.y = 2.15 - cyc * 1.9;
        sr.mesh.scale.setScalar(1.2 + cyc * 14.5);
        sr.mat.opacity = Math.sin(cyc * Math.PI) * 0.28;
      }
    }
  }

  public dispose(): void {
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
  }
}
