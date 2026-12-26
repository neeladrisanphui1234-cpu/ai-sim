import * as THREE from 'three';
import { buildLeaderFigure } from './bengalGeo';
import { CameraFocus, ModelLane } from '../types/episode';

interface OfficePanel {
  id: string;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  stageGroup: THREE.Group;
  leaderGroup: THREE.Group;
  halo: THREE.Object3D;
  coreMat: THREE.MeshStandardMaterial;
  hemiLight: THREE.HemisphereLight;
  keyLight: THREE.DirectionalLight;
  accentLight: THREE.PointLight | null;
  baseHemiIntensity: number;
  baseKeyIntensity: number;
  baseAccentIntensity: number;
  camZ: number;
  camY: number;
  dimFactor: number;
  hoverLift: number;
  hoverScale: number;
  widthWeight: number;
}

export class OfficesWorld {
  private panels: OfficePanel[] = [];

  constructor(models: ModelLane[]) {
    this.setModels(models);
  }

  public setModels(models: ModelLane[]): void {
    this.dispose();
    this.panels = [];
    models.forEach((m) => {
      this.panels.push(this.createOfficePanel(m));
    });
  }

  private createOfficePanel(model: ModelLane): OfficePanel {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
    camera.position.set(0, 1.45, 3.6);
    camera.lookAt(0, 1.05, 0);

    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    const accentHex = new THREE.Color(model.color).getHex();
    const { leaderGroup, coreMat, halo } = buildLeaderFigure(model.id, accentHex);
    leaderGroup.position.set(0, 0.58, -0.35);
    leaderGroup.scale.setScalar(1.22);
    stageGroup.add(leaderGroup);

    let hemiLight: THREE.HemisphereLight;
    let keyLight: THREE.DirectionalLight;
    let accentLight: THREE.PointLight | null = null;
    let baseHemiIntensity = 0.8;
    let baseKeyIntensity = 1.4;
    let baseAccentIntensity = 0;

    if (model.id === 'chatgpt') {
      // Bright White/Blue Minimalist Robotics Lab
      scene.background = new THREE.Color(0xeef6ff);
      baseHemiIntensity = 1.25;
      baseKeyIntensity = 1.8;
      hemiLight = new THREE.HemisphereLight(0xffffff, 0x93c5fd, baseHemiIntensity);
      scene.add(hemiLight);
      keyLight = new THREE.DirectionalLight(0xffffff, baseKeyIntensity);
      keyLight.position.set(2.5, 4, 3);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      scene.add(keyLight);

      const wallMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4, 0.2), wallMat);
      backWall.position.set(0, 1.8, -1.6);
      scene.add(backWall);

      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 6),
        new THREE.MeshPhysicalMaterial({ color: 0xe2e8f0, roughness: 0.2, clearcoat: 0.7 }),
      );
      floor.rotation.x = -Math.PI / 2;
      scene.add(floor);

      const stripMat = new THREE.MeshStandardMaterial({
        color: 0x3b82f6,
        emissive: 0x3b82f6,
        emissiveIntensity: 1.6,
      });
      for (const sx of [-1.2, 1.2]) {
        const strip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 2.8, 0.06), stripMat);
        strip.position.set(sx, 1.5, -1.48);
        scene.add(strip);
      }

      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.65, 0.72),
        new THREE.MeshPhysicalMaterial({ color: 0xf1f5f9, roughness: 0.18, clearcoat: 0.8 }),
      );
      desk.position.set(0, 0.325, 0.45);
      desk.castShadow = true;
      stageGroup.add(desk);

      const holoPad = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.04, 0.42), stripMat);
      holoPad.position.set(0, 0.67, 0.45);
      stageGroup.add(holoPad);
    } else if (model.id === 'claude') {
      // Warm Wood Executive Study with Bookshelf & Glowing Banker's Lamp
      scene.background = new THREE.Color(0x1f1610);
      baseHemiIntensity = 0.8;
      baseKeyIntensity = 1.2;
      baseAccentIntensity = 5.5;
      hemiLight = new THREE.HemisphereLight(0xfde68a, 0x291a10, baseHemiIntensity);
      scene.add(hemiLight);
      const lampLight = new THREE.PointLight(0xfbbf24, baseAccentIntensity, 10);
      lampLight.position.set(-0.75, 1.45, 0.5);
      scene.add(lampLight);
      accentLight = lampLight;

      keyLight = new THREE.DirectionalLight(0xffedd5, baseKeyIntensity);
      keyLight.position.set(2, 4, 3);
      scene.add(keyLight);

      const woodWallMat = new THREE.MeshStandardMaterial({ color: 0x452818, roughness: 0.72 });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4, 0.2), woodWallMat);
      backWall.position.set(0, 1.8, -1.6);
      scene.add(backWall);

      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 6),
        new THREE.MeshStandardMaterial({ color: 0x2b1a10, roughness: 0.65 }),
      );
      floor.rotation.x = -Math.PI / 2;
      scene.add(floor);

      const shelfGroup = new THREE.Group();
      const shelfFrame = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.3, 0.3), woodWallMat);
      shelfFrame.position.set(0, 1.25, -1.4);
      shelfGroup.add(shelfFrame);

      const bookColors = [0x991b1b, 0x065f46, 0x1e40af, 0xb45309, 0x4c1d95];
      for (let row = 0; row < 3; row++) {
        const y = 0.72 + row * 0.55;
        const plank = new THREE.Mesh(
          new THREE.BoxGeometry(2.05, 0.05, 0.34),
          new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.6 }),
        );
        plank.position.set(0, y - 0.14, -1.35);
        shelfGroup.add(plank);

        for (let b = 0; b < 9; b++) {
          const book = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.28 + (b % 3) * 0.04, 0.22),
            new THREE.MeshStandardMaterial({
              color: bookColors[(row * 3 + b) % bookColors.length],
              roughness: 0.7,
            }),
          );
          book.position.set(-0.84 + b * 0.21, y + 0.04, -1.34);
          shelfGroup.add(book);
        }
      }
      scene.add(shelfGroup);

      const desk = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.65, 0.75),
        new THREE.MeshStandardMaterial({ color: 0x5c341d, roughness: 0.5 }),
      );
      desk.position.set(0, 0.325, 0.45);
      stageGroup.add(desk);

      const brassMat = new THREE.MeshStandardMaterial({ color: 0xd4a84f, metalness: 0.9, roughness: 0.22 });
      const lampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.26, 12), brassMat);
      lampBase.position.set(-0.72, 0.78, 0.45);
      stageGroup.add(lampBase);

      const shade = new THREE.Mesh(
        new THREE.ConeGeometry(0.18, 0.16, 12),
        new THREE.MeshStandardMaterial({
          color: 0xf59e0b,
          emissive: 0xf59e0b,
          emissiveIntensity: 1.5,
        }),
      );
      shade.position.set(-0.72, 0.96, 0.45);
      stageGroup.add(shade);
    } else if (model.id === 'real') {
      // Muted Stone/Sepia Archival Museum Chamber (Real History Benchmark)
      scene.background = new THREE.Color(0x1f1d1b);
      baseHemiIntensity = 0.85;
      baseKeyIntensity = 1.35;
      baseAccentIntensity = 2.6;
      hemiLight = new THREE.HemisphereLight(0xe7e5e4, 0x44403c, baseHemiIntensity);
      scene.add(hemiLight);
      const galleryLight = new THREE.PointLight(0xd6d3d1, baseAccentIntensity, 9);
      galleryLight.position.set(0, 2.2, 0.4);
      scene.add(galleryLight);
      accentLight = galleryLight;

      keyLight = new THREE.DirectionalLight(0xf5f5f4, baseKeyIntensity);
      keyLight.position.set(2, 4, 3);
      scene.add(keyLight);

      const stoneWallMat = new THREE.MeshStandardMaterial({
        color: 0x57534e,
        roughness: 0.9,
        metalness: 0.04,
      });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4, 0.2), stoneWallMat);
      backWall.position.set(0, 1.8, -1.6);
      scene.add(backWall);

      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 6),
        new THREE.MeshStandardMaterial({ color: 0x292524, roughness: 0.88 }),
      );
      floor.rotation.x = -Math.PI / 2;
      scene.add(floor);

      const colMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85 });
      for (const cx of [-1.25, 1.25]) {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 3.0, 12), colMat);
        col.position.set(cx, 1.5, -1.32);
        scene.add(col);
      }

      const plinth = new THREE.Mesh(
        new THREE.BoxGeometry(2.05, 0.65, 0.72),
        new THREE.MeshStandardMaterial({ color: 0x44403c, roughness: 0.82 }),
      );
      plinth.position.set(0, 0.325, 0.45);
      stageGroup.add(plinth);

      const trimStrip = new THREE.Mesh(
        new THREE.BoxGeometry(2.08, 0.04, 0.74),
        new THREE.MeshStandardMaterial({ color: 0xa8a29e, roughness: 0.6, metalness: 0.18 }),
      );
      trimStrip.position.set(0, 0.65, 0.45);
      stageGroup.add(trimStrip);
    } else {
      // Dark Steel Command Bunker with Glowing Red V/Shield Wall Accent (Grok)
      scene.background = new THREE.Color(0x0b0d13);
      baseHemiIntensity = 0.55;
      baseKeyIntensity = 1.3;
      baseAccentIntensity = 5.5;
      hemiLight = new THREE.HemisphereLight(0x94a3b8, 0x090a0f, baseHemiIntensity);
      scene.add(hemiLight);
      const redLight = new THREE.PointLight(0xef4444, baseAccentIntensity, 10);
      redLight.position.set(0, 1.8, -0.4);
      scene.add(redLight);
      accentLight = redLight;

      keyLight = new THREE.DirectionalLight(0xe2e8f0, baseKeyIntensity);
      keyLight.position.set(2, 4, 3);
      scene.add(keyLight);

      const steelMat = new THREE.MeshStandardMaterial({
        color: 0x1e2430,
        roughness: 0.42,
        metalness: 0.78,
      });
      const backWall = new THREE.Mesh(new THREE.BoxGeometry(5.5, 4, 0.2), steelMat);
      backWall.position.set(0, 1.8, -1.6);
      scene.add(backWall);

      const floor = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 6),
        new THREE.MeshStandardMaterial({ color: 0x141820, roughness: 0.45, metalness: 0.6 }),
      );
      floor.rotation.x = -Math.PI / 2;
      scene.add(floor);

      for (const rx of [-1.45, 1.45]) {
        const rib = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.2, 0.35), steelMat);
        rib.position.set(rx, 1.5, -1.4);
        scene.add(rib);
      }

      const neonRed = new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 2.0,
      });
      const vLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 0.08), neonRed);
      vLeft.position.set(-0.28, 1.72, -1.46);
      vLeft.rotation.z = 0.42;
      scene.add(vLeft);

      const vRight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 0.08), neonRed);
      vRight.position.set(0.28, 1.72, -1.46);
      vRight.rotation.z = -0.42;
      scene.add(vRight);

      const shieldBar = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 0.08), neonRed);
      shieldBar.position.set(0, 2.32, -1.46);
      scene.add(shieldBar);

      const table = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.65, 0.78), steelMat);
      table.position.set(0, 0.325, 0.45);
      stageGroup.add(table);

      const edgeStrip = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.05, 0.8), neonRed);
      edgeStrip.position.set(0, 0.64, 0.45);
      stageGroup.add(edgeStrip);
    }

    return {
      id: model.id,
      scene,
      camera,
      stageGroup,
      leaderGroup,
      halo,
      coreMat,
      hemiLight,
      keyLight,
      accentLight,
      baseHemiIntensity,
      baseKeyIntensity,
      baseAccentIntensity,
      camZ: 3.6,
      camY: 1.45,
      dimFactor: 1,
      hoverLift: 0,
      hoverScale: 1,
      widthWeight: 1,
    };
  }

  public render(
    renderer: THREE.WebGLRenderer,
    width: number,
    height: number,
    elapsed: number,
    delta = 0.016,
    speakerFocus: CameraFocus = 'all',
    shotProgress: number | null = null,
  ): void {
    const safeW = Math.max(3, Math.floor(Number.isFinite(width) ? width : 1280));
    const safeH = Math.max(1, Math.floor(Number.isFinite(height) ? height : 720));
    const safeDelta = Number.isFinite(delta) ? Math.min(Math.max(delta, 0), 0.05) : 0.016;
    const panelCount = Math.max(1, this.panels.length);
    const hasShotClock = shotProgress !== null && Number.isFinite(shotProgress);
    const clampedP = hasShotClock ? THREE.MathUtils.clamp(shotProgress!, 0, 1) : 0;
    const easeInOut = clampedP * clampedP * (3 - 2 * clampedP);
    const shotMono = hasShotClock ? 0.45 * (1 - Math.pow(1 - clampedP, 2)) + 0.55 * clampedP : 0;

    renderer.setScissorTest(true);
    try {
      const hasSpeaker =
        speakerFocus === 'chatgpt' ||
        speakerFocus === 'claude' ||
        speakerFocus === 'grok' ||
        speakerFocus === 'real';

      let sumWeights = 0;
      for (const panel of this.panels) {
        const isActiveSpeaker = hasSpeaker && panel.id === speakerFocus;
        const targetWeight = hasSpeaker ? (isActiveSpeaker ? 4.2 : 1.0) : 1.0;
        panel.widthWeight =
          safeDelta > 0
            ? THREE.MathUtils.damp(panel.widthWeight, targetWeight, 5.4, safeDelta)
            : targetWeight;
        sumWeights += Math.max(0.25, panel.widthWeight);
      }
      const safeSum = Math.max(1, sumWeights);

      let cursorX = 0;
      this.panels.forEach((panel, idx) => {
        const vx = cursorX;
        const vw =
          idx === panelCount - 1
            ? Math.max(1, safeW - vx)
            : Math.max(1, Math.round((Math.max(0.25, panel.widthWeight) / safeSum) * safeW));
        cursorX += vw;
        renderer.setViewport(vx, 0, vw, safeH);
        renderer.setScissor(vx, 0, vw, safeH);

        panel.camera.aspect = vw / safeH;
        panel.camera.updateProjectionMatrix();

        const isActiveSpeaker = hasSpeaker && panel.id === speakerFocus;
        const pGlide = hasShotClock ? clampedP : (elapsed * 0.08) % 1;
        const zoomOffset = hasShotClock
          ? (isActiveSpeaker ? -0.46 : hasSpeaker ? -0.1 : -0.22) * shotMono
          : Math.sin(elapsed * 0.32 + idx * 0.7) * 0.1;
        const targetZ = (isActiveSpeaker ? 2.42 : hasSpeaker ? 4.35 : 3.6) + zoomOffset;
        const targetY =
          (isActiveSpeaker ? 1.36 - 0.09 * easeInOut : hasSpeaker ? 1.56 : 1.44) +
          Math.cos(elapsed * 0.3 + idx) * 0.025;
        const haloPulse = 0.5 + 0.5 * Math.sin(elapsed * (isActiveSpeaker ? 4.2 : 1.6) + idx);
        const targetDim = isActiveSpeaker ? 1.18 + haloPulse * 0.14 : hasSpeaker ? 0.28 : 1.0;
        const targetLiftY = isActiveSpeaker ? 0.1 + Math.sin(elapsed * 1.4) * 0.015 : hasSpeaker ? -0.03 : 0;
        // Continuous micro-glide scale (1.0 -> 1.07 on active panel)
        const targetScale = isActiveSpeaker
          ? 1.0 + 0.07 * pGlide
          : hasSpeaker
            ? 0.94
            : 1.0 + 0.035 * pGlide;

        panel.camZ = THREE.MathUtils.damp(panel.camZ, targetZ, 4.2, safeDelta);
        panel.camY = THREE.MathUtils.damp(panel.camY, targetY, 4.2, safeDelta);
        panel.dimFactor = THREE.MathUtils.damp(panel.dimFactor, targetDim, 4.8, safeDelta);
        panel.hoverLift = THREE.MathUtils.damp(panel.hoverLift, targetLiftY, 5.2, safeDelta);
        panel.hoverScale = THREE.MathUtils.damp(panel.hoverScale, targetScale, 5.2, safeDelta);

        panel.stageGroup.position.y = Number.isFinite(panel.hoverLift) ? panel.hoverLift : 0;
        panel.stageGroup.scale.setScalar(
          Number.isFinite(panel.hoverScale) ? panel.hoverScale : 1,
        );

        panel.hemiLight.intensity = panel.baseHemiIntensity * panel.dimFactor;
        panel.keyLight.intensity = panel.baseKeyIntensity * panel.dimFactor;
        if (panel.accentLight) {
          const monitorPulse = isActiveSpeaker ? 0.85 + 0.35 * Math.sin(elapsed * 3.8 + idx) : 1.0;
          panel.accentLight.intensity = panel.baseAccentIntensity * panel.dimFactor * monitorPulse;
        }

        // Steady leader pose + lively breathing halo pulse
        panel.leaderGroup.position.y = 0.58 + (isActiveSpeaker ? Math.sin(elapsed * 2.2) * 0.018 : 0);
        panel.halo.rotation.z = elapsed * (isActiveSpeaker ? 0.85 : 0.45);
        panel.halo.rotation.y = elapsed * (isActiveSpeaker ? 0.65 : 0.32);
        const haloScale = isActiveSpeaker ? 1.0 + haloPulse * 0.08 : 1.0;
        panel.halo.scale.setScalar(haloScale);
        panel.coreMat.emissiveIntensity =
          (isActiveSpeaker ? 1.65 + haloPulse * 0.55 : 1.15) * panel.dimFactor;

        const camX =
          (isActiveSpeaker
            ? 0.22 * Math.sin((easeInOut - 0.5) * Math.PI * 0.85)
            : 0.06 * Math.sin((pGlide - 0.5) * Math.PI)) +
          Math.sin(elapsed * 0.42 + idx * 0.9) * (isActiveSpeaker ? 0.06 : 0.035);
        const camY = panel.camY;
        const camZ = panel.camZ;
        panel.camera.position.set(
          Number.isFinite(camX) ? camX : 0,
          Number.isFinite(camY) ? camY : 1.45,
          Number.isFinite(camZ) ? camZ : 3.6,
        );
        const lookY = isActiveSpeaker ? 1.16 + Math.max(0, panel.hoverLift) * 0.5 : 1.05;
        panel.camera.lookAt(0, Number.isFinite(lookY) ? lookY : 1.05, -0.2);

        renderer.render(panel.scene, panel.camera);
      });
    } finally {
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, safeW, safeH);
    }
  }

  public dispose(): void {
    this.panels.forEach((p) => {
      p.scene.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mm) => mm.dispose());
          else m.material?.dispose();
        }
      });
    });
  }
}
