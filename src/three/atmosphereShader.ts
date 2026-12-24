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
      ? new THREE.Color(0x0c1428)
      : preset === 'tactical'
        ? new THREE.Color(0x070d19)
        : new THREE.Color(0x080d1a);
  const calmHorizon =
    preset === 'dusk'
      ? new THREE.Color(0xc26d3a)
      : preset === 'tactical'
        ? new THREE.Color(0x16243d)
        : new THREE.Color(0x1d2336);
  const crisisHorizon = new THREE.Color(0x5b1822);
  const crisisTop = new THREE.Color(0x100b14);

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
        float horizonBand = smoothstep(0.32, 0.55, h) * (1.0 - smoothstep(0.55, 0.85, h));
        float drift = sin(vWorldDir.x * 4.0 + uTime * 0.14) * 0.025 + cos(vWorldDir.z * 3.5 - uTime * 0.1) * 0.02;

        vec3 topCol = mix(uCrisisTop, uCalmTop, uCalmStrength);
        vec3 horCol = mix(uCrisisHorizon, uCalmHorizon, uCalmStrength);

        float skyMix = smoothstep(0.46 + drift, 0.88, h);
        vec3 col = mix(horCol, topCol, skyMix);
        // Subtle warm or crimson atmospheric rim glow along the horizon
        vec3 rimTint = mix(vec3(0.85, 0.2, 0.18), vec3(0.28, 0.45, 0.72), uCalmStrength);
        col += rimTint * horizonBand * 0.18;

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
): number {
  const ctx = canvas.getContext('2d')!;
  const h = canvas.height;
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

  const bg = isCrisis ? 'rgba(69, 10, 14, 0.95)' : 'rgba(11, 18, 32, 0.94)';
  const border = isCrisis ? '#ef4444' : accentColor;

  const padX = 10;
  const padY = 10;
  ctx.beginPath();
  ctx.roundRect(padX, padY, w - padX * 2, h - padY * 2, 16);
  ctx.fillStyle = bg;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = border;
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
