import * as THREE from 'three';

export interface AtmosphereDome {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  update: (elapsed: number, lowestStab: number) => void;
  dispose: () => void;
}

export function createAtmosphereDome(
  radius = 96,
  preset: 'studio' | 'tactical' | 'dusk' = 'studio',
): AtmosphereDome {
  const calmTop =
    preset === 'dusk'
      ? new THREE.Color(0x090e1a)
      : preset === 'tactical'
        ? new THREE.Color(0x05080f)
        : new THREE.Color(0x05080f);
  const calmHorizon =
    preset === 'dusk'
      ? new THREE.Color(0x9a5429)
      : preset === 'tactical'
        ? new THREE.Color(0x0d1629)
        : new THREE.Color(0x0b1220);
  const crisisHorizon = new THREE.Color(0x4a1420);
  const crisisTop = new THREE.Color(0x0d0912);

  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: { value: 0 },
      uCalmStrength: { value: 1.0 },
      uCalmTop: { value: calmTop },
      uCalmHorizon: { value: calmHorizon },
      uCrisisTop: { value: crisisTop },
      uCrisisHorizon: { value: crisisHorizon },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uCalmStrength;
      uniform vec3 uCalmTop;
      uniform vec3 uCalmHorizon;
      uniform vec3 uCrisisTop;
      uniform vec3 uCrisisHorizon;
      varying vec3 vWorldDir;

      void main() {
        float h = clamp(vWorldDir.y * 0.5 + 0.5, 0.0, 1.0);
        float horizonBand = smoothstep(0.36, 0.53, h) * (1.0 - smoothstep(0.54, 0.84, h));
        float radialCenter = smoothstep(-0.25, 0.92, -vWorldDir.z) * (1.0 - abs(vWorldDir.x) * 0.45);
        float drift = sin(vWorldDir.x * 3.5 + uTime * 0.12) * 0.018 + cos(vWorldDir.z * 3.0 - uTime * 0.08) * 0.015;

        vec3 topCol = mix(uCrisisTop, uCalmTop, uCalmStrength);
        vec3 horCol = mix(uCrisisHorizon, uCalmHorizon, uCalmStrength);

        float skyMix = smoothstep(0.47 + drift, 0.86, h);
        vec3 col = mix(horCol, topCol, skyMix);

        // Deep obsidian-navy radial spotlight glow behind the diorama set
        vec3 rimTint = mix(vec3(0.72, 0.16, 0.18), vec3(0.14, 0.28, 0.54), uCalmStrength);
        col += rimTint * horizonBand * (0.12 + 0.20 * clamp(radialCenter, 0.0, 1.0));

        // Smoothly ground below-horizon hemisphere into obsidian tabletop fog tone
        float belowFade = 1.0 - smoothstep(0.36, 0.50, h);
        vec3 floorBase = mix(vec3(0.06, 0.025, 0.04), vec3(0.0196, 0.031, 0.059), uCalmStrength);
        col = mix(col, floorBase, belowFade);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const geo = new THREE.SphereGeometry(radius, 32, 20);
  const mesh = new THREE.Mesh(geo, material);

  return {
    mesh,
    material,
    update: (elapsed: number, lowestStab: number) => {
      material.uniforms.uTime.value = elapsed;
      const calm = THREE.MathUtils.clamp((lowestStab - 22) / 42, 0, 1);
      material.uniforms.uCalmStrength.value = THREE.MathUtils.lerp(
        material.uniforms.uCalmStrength.value,
        calm,
        0.08,
      );
    },
    dispose: () => {
      geo.dispose();
      material.dispose();
    },
  };
}

export function createHotspotShockwaveMaterial(colorHex: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: 1.0 },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uIntensity;
      varying vec2 vUv;

      void main() {
        vec2 centered = (vUv - 0.5) * 2.0;
        float dist = length(centered);
        if (dist > 1.0) discard;

        float wave1 = fract(uTime * 0.65);
        float wave2 = fract(uTime * 0.65 + 0.5);

        float ring1 = smoothstep(0.08, 0.0, abs(dist - wave1)) * (1.0 - wave1);
        float ring2 = smoothstep(0.08, 0.0, abs(dist - wave2)) * (1.0 - wave2);
        float core = smoothstep(0.32, 0.0, dist) * 0.45;

        float alpha = clamp((ring1 + ring2 + core) * uIntensity, 0.0, 0.92);
        gl_FragColor = vec4(uColor * 1.35, alpha);
      }
    `,
  });
}

/**
 * Dynamically resize & draw a crisp rounded callout pill so long text NEVER truncates.
 * Returns the recommended sprite X-scale ratio relative to base height.
 */
export function drawDynamicCalloutPill(
  canvas: HTMLCanvasElement,
  text: string,
  accentColor: string,
  isCrisis: boolean,
  subLabel?: string,
  options?: { compact?: boolean },
): number {
  const ctx = canvas.getContext('2d')!;
  const h = canvas.height;
  const compact = Boolean(options?.compact);

  if (compact) {
    ctx.font = '700 26px "JetBrains Mono", monospace';
    const measuredW = ctx.measureText(text).width;
    const targetW = Math.min(560, Math.max(196, Math.ceil(measuredW + 64)));
    if (canvas.width !== targetW) {
      canvas.width = targetW;
    }
    const w = canvas.width;
    ctx.clearRect(0, 0, w, h);

    const bg = isCrisis ? 'rgba(34, 8, 13, 0.90)' : 'rgba(9, 14, 24, 0.90)';
    const border = isCrisis ? '#ef4444' : accentColor;

    const padX = 5;
    const padY = 8;
    const r = (h - padY * 2) / 2;
    ctx.beginPath();
    ctx.roundRect(padX, padY, w - padX * 2, h - padY * 2, r);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = border;
    ctx.stroke();

    // Specular 1px top highlight inside pill
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padX + r, padY + 1.5);
    ctx.lineTo(w - padX - r, padY + 1.5);
    ctx.stroke();

    // Subtle crisp 1px dot indicator on left
    ctx.fillStyle = border;
    ctx.beginPath();
    ctx.arc(padX + 20, h / 2, 5, 0, Math.PI * 2);
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = isCrisis ? '#fecaca' : '#f1f5f9';
    ctx.font = '700 25px "JetBrains Mono", monospace';
    ctx.fillText(text, padX + 34, h / 2 + 1);

    return w / h;
  }

  ctx.font = '700 28px "JetBrains Mono", monospace';
  const mainWidth = ctx.measureText(text).width;
  let subWidth = 0;
  if (subLabel) {
    ctx.font = '600 18px "JetBrains Mono", monospace';
    subWidth = ctx.measureText(subLabel).width;
  }

  const contentW = Math.max(mainWidth, subWidth);
  const targetW = Math.min(1024, Math.max(320, Math.ceil(contentW + 96)));
  if (canvas.width !== targetW) {
    canvas.width = targetW;
  }
  const w = canvas.width;
  ctx.clearRect(0, 0, w, h);

  const bg = isCrisis ? 'rgba(42, 8, 12, 0.95)' : 'rgba(9, 14, 24, 0.95)';
  const border = isCrisis ? '#ef4444' : accentColor;

  const padX = 10;
  const padY = 10;
  ctx.beginPath();
  ctx.roundRect(padX, padY, w - padX * 2, h - padY * 2, 16);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Top edge specular highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(padX + 16, padY + 2);
  ctx.lineTo(w - padX - 16, padY + 2);
  ctx.stroke();

  // Left accent bar
  ctx.fillStyle = border;
  ctx.beginPath();
  ctx.roundRect(padX + 16, padY + 18, 8, h - padY * 2 - 36, 4);
  ctx.fill();

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';

  if (subLabel) {
    ctx.fillStyle = isCrisis ? '#fecaca' : '#f8fafc';
    ctx.font = '700 24px "JetBrains Mono", monospace';
    ctx.fillText(text, padX + 36, h * 0.36);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 17px "JetBrains Mono", monospace';
    ctx.fillText(subLabel, padX + 36, h * 0.7);
  } else {
    ctx.fillStyle = isCrisis ? '#fecaca' : '#f8fafc';
    ctx.font = '700 26px "JetBrains Mono", monospace';
    ctx.fillText(text, padX + 36, h / 2 + 1);
  }

  return w / h;
}

export function createRegionLabelTexture(name: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.44)';
  ctx.font = '600 30px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(name.toUpperCase(), 256, 64, 480);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
