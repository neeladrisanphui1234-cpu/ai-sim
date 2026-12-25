import * as THREE from 'three';
import { drawDynamicCalloutPill } from './atmosphereShader';

// Convert real-world (lon, lat) coordinates into centered diorama (x, z) space.
// West Bengal spans ~85.8E..89.9E and ~21.5N..27.2N.
export function lonLatToXZ(lon: number, lat: number): [number, number] {
  const x = (lon - 87.95) * 0.96;
  const z = -(lat - 24.25) * 1.08;
  return [Number(x.toFixed(3)), Number(z.toFixed(3))];
}

// Accurate West Bengal outline in (lon, lat)
const WB_LON_LAT: [number, number][] = [
  [88.02, 27.08], // Sandakphu / Mirik NW
  [88.36, 27.14], // Darjeeling N
  [88.82, 27.11], // Kalimpong NE
  [89.24, 26.82], // Jalpaiguri Dooars
  [89.84, 26.72], // Alipurduar NE
  [89.86, 26.28], // Cooch Behar E
  [89.44, 26.06], // Cooch Behar S
  [88.86, 26.36], // Jalpaiguri S
  [88.45, 26.52], // Siliguri E
  [88.28, 26.36], // Chopra / Chicken's Neck E
  [88.06, 26.14], // Islampur E
  [88.44, 25.62], // Raiganj E
  [88.78, 25.24], // Hili / Dakshin Dinajpur E
  [88.46, 25.12], // Balurghat S
  [88.18, 25.18], // Malda N
  [88.16, 24.84], // Malda E
  [87.94, 24.72], // Farakka
  [88.32, 24.46], // Murshidabad N
  [88.74, 24.2],  // Murshidabad E
  [88.78, 23.74], // Nadia NE
  [88.86, 23.22], // Nadia SE
  [88.96, 22.84], // Bongaon / Petrapole
  [89.08, 22.44], // Hasnabad / Basirhat
  [89.04, 22.02], // Raimangal / Sundarbans E
  [88.98, 21.64], // Sundarbans SE
  [88.72, 21.6],  // Gosaba coast
  [88.54, 21.82], // Matla estuary
  [88.32, 21.58], // Namkhana
  [88.08, 21.62], // Sagar Island
  [88.12, 21.86], // Hooghly mouth E
  [87.96, 21.92], // Haldia mouth
  [87.74, 21.74], // Contai / Tajpur
  [87.48, 21.62], // Digha
  [87.12, 21.94], // West Medinipur SW
  [86.72, 22.24], // Jhargram W
  [86.68, 22.64], // Bankura S
  [86.18, 22.94], // Purulia SW
  [85.86, 23.32], // Purulia W tip
  [86.14, 23.68], // Purulia NW
  [86.76, 23.78], // Asansol W
  [86.92, 23.96], // Jamtara border
  [87.28, 24.18], // Birbhum W
  [87.64, 24.46], // Rampurhat
  [87.78, 24.78], // Rajmahal pinch
  [87.78, 25.18], // Malda W
  [87.86, 25.56], // Uttar Dinajpur W
  [87.82, 25.94], // Islampur W
  [88.12, 26.28], // Phansidewa / Chicken's Neck W
  [88.14, 26.68], // Naxalbari / Mechi
];

export const WEST_BENGAL_XZ: [number, number][] = WB_LON_LAT.map(([lon, lat]) =>
  lonLatToXZ(lon, lat),
);

// Shared West Bengal-Bangladesh eastern border polyline (from Cooch Behar down to Sundarbans)
const BORDER_LON_LAT: [number, number][] = [
  [89.86, 26.28],
  [89.44, 26.06],
  [88.86, 26.36],
  [88.45, 26.52],
  [88.28, 26.36],
  [88.06, 26.14],
  [88.44, 25.62],
  [88.78, 25.24],
  [88.46, 25.12],
  [88.18, 25.18],
  [88.16, 24.84],
  [87.94, 24.72],
  [88.32, 24.46],
  [88.74, 24.2],
  [88.78, 23.74],
  [88.86, 23.22],
  [88.96, 22.84],
  [89.08, 22.44],
  [89.04, 22.02],
  [88.98, 21.64],
];

export const EASTERN_BORDER_XZ: [number, number][] = BORDER_LON_LAT.map(([lon, lat]) =>
  lonLatToXZ(lon, lat),
);

// Adjacent Bangladesh landmass sharing the exact eastern border, extending east
const BANGLADESH_LON_LAT: [number, number][] = [
  ...BORDER_LON_LAT,
  [89.55, 21.72], // Khulna / Sundarbans E
  [90.22, 21.95], // Barisal / Meghna mouth
  [90.78, 22.25], // Noakhali coast
  [90.95, 23.15], // Comilla
  [91.02, 24.25], // Sylhet W
  [90.62, 25.18], // Mymensingh N
  [89.92, 25.55], // Jamalpur / Rangpur E
  [89.86, 26.28], // Back to Cooch Behar border
];

export const BANGLADESH_XZ: [number, number][] = BANGLADESH_LON_LAT.map(([lon, lat]) =>
  lonLatToXZ(lon, lat),
);

export function createShapeFromXZ(pts: [number, number][]): THREE.Shape {
  const shape = new THREE.Shape();
  pts.forEach(([px, pz], idx) => {
    // rotateX(-PI/2) maps (x, y) -> (x, -y) in (x, z), so sy = -pz
    const sy = -pz;
    if (idx === 0) shape.moveTo(px, sy);
    else shape.lineTo(px, sy);
  });
  shape.closePath();
  return shape;
}

// Key West Bengal landmarks in exact diorama (x, z) coordinates
export const LANDMARKS = {
  darjeeling: lonLatToXZ(88.26, 27.04),
  kalimpong: lonLatToXZ(88.47, 27.06),
  siliguri: lonLatToXZ(88.41, 26.72),
  durgapur: lonLatToXZ(87.31, 23.52),
  asansol: lonLatToXZ(86.95, 23.68),
  kolkata: lonLatToXZ(88.36, 22.57),
  saltLake: lonLatToXZ(88.46, 22.59),
  haldia: lonLatToXZ(88.06, 22.02),
  tajpur: lonLatToXZ(87.65, 21.66),
  bangladeshCenter: lonLatToXZ(89.95, 23.75),
};

export const HOOGHLY_POINTS: THREE.Vector3[] = [
  [87.92, 24.8], // Farakka
  [88.25, 24.18], // Murshidabad
  [88.36, 23.4], // Nadia/Nabadwip
  [88.36, 22.88], // Hooghly/Barrackpore
  [88.33, 22.55], // Calcutta
  [88.14, 22.22], // Diamond Harbour
  [88.06, 21.98], // Haldia mouth
  [88.08, 21.58], // Sagar / Bay of Bengal
].map(([lon, lat]) => {
  const [x, z] = lonLatToXZ(lon, lat);
  return new THREE.Vector3(x, 0.215, z);
});

export function buildLeaderFigure(
  id: string,
  accentHex: number,
): {
  leaderGroup: THREE.Group;
  coreMat: THREE.MeshStandardMaterial;
  halo: THREE.Object3D;
} {
  const bodyDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.34,
    metalness: 0.65,
  });
  const bodyLightMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.28,
    metalness: 0.25,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a84f,
    roughness: 0.24,
    metalness: 0.88,
  });
  const coreMat = new THREE.MeshStandardMaterial({
    color: accentHex,
    emissive: accentHex,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    metalness: 0.2,
  });

  const leaderGroup = new THREE.Group();
  let halo: THREE.Object3D = new THREE.Group();

  if (id === 'chatgpt') {
    // Sleek White/Blue Visor-Bot
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.48, 8), bodyLightMat);
    torso.position.y = 0.26;
    torso.castShadow = true;
    leaderGroup.add(torso);

    const chestCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), coreMat);
    chestCore.position.set(0, 0.34, 0.14);
    leaderGroup.add(chestCore);

    const shoulderL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.16, 0.18), brassMat);
    shoulderL.position.set(-0.22, 0.42, 0);
    shoulderL.rotation.z = 0.22;
    leaderGroup.add(shoulderL);

    const shoulderR = shoulderL.clone();
    shoulderR.position.x = 0.22;
    shoulderR.rotation.z = -0.22;
    leaderGroup.add(shoulderR);

    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.14, 0.22, 8), bodyLightMat);
    head.position.y = 0.64;
    head.castShadow = true;
    leaderGroup.add(head);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.068, 0.14), coreMat);
    visor.position.set(0, 0.65, 0.09);
    leaderGroup.add(visor);

    const orbital = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.015, 6, 24), coreMat);
    orbital.rotation.x = Math.PI / 2.4;
    orbital.position.y = 0.84;
    leaderGroup.add(orbital);
    halo = orbital;
  } else if (id === 'claude') {
    // Amber Diplomat Monolith
    const robe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 0.56, 6), bodyDarkMat);
    robe.position.y = 0.28;
    robe.castShadow = true;
    leaderGroup.add(robe);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.08, 6), brassMat);
    collar.position.y = 0.52;
    leaderGroup.add(collar);

    const chestFrame = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.022, 6, 6), brassMat);
    chestFrame.position.set(0, 0.36, 0.14);
    leaderGroup.add(chestFrame);

    const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.085, 0), coreMat);
    crystal.scale.set(0.8, 1.4, 0.8);
    crystal.position.set(0, 0.36, 0.14);
    leaderGroup.add(crystal);

    const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 0), bodyDarkMat);
    head.scale.set(0.85, 1.25, 0.85);
    head.position.y = 0.72;
    head.castShadow = true;
    leaderGroup.add(head);

    const haloGroup = new THREE.Group();
    haloGroup.position.y = 0.72;
    const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 6, 24), coreMat);
    ring1.rotation.y = Math.PI / 4;
    const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.012, 6, 24), brassMat);
    ring2.rotation.x = Math.PI / 3;
    haloGroup.add(ring1, ring2);
    leaderGroup.add(haloGroup);
    halo = haloGroup;
  } else if (id === 'real') {
    // Muted Stone/Sepia Archival Monument (Real History Benchmark)
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0xa8a29e,
      roughness: 0.86,
      metalness: 0.08,
    });
    const darkStoneMat = new THREE.MeshStandardMaterial({
      color: 0x57534e,
      roughness: 0.9,
      metalness: 0.06,
    });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.34), darkStoneMat);
    plinth.position.y = 0.07;
    plinth.castShadow = true;
    leaderGroup.add(plinth);

    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.56, 8), stoneMat);
    pillar.position.y = 0.42;
    pillar.castShadow = true;
    leaderGroup.add(pillar);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.07, 8), darkStoneMat);
    cap.position.y = 0.72;
    leaderGroup.add(cap);

    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.1, 0), coreMat);
    orb.position.y = 0.88;
    leaderGroup.add(orb);

    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 6, 24), stoneMat);
    ring.rotation.x = Math.PI / 2.2;
    ring.position.y = 0.86;
    leaderGroup.add(ring);
    halo = ring;
  } else {
    // Red Armored Citadel-Warden
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.22), bodyDarkMat);
    legs.position.y = 0.12;
    legs.castShadow = true;
    leaderGroup.add(legs);

    const chest = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.32, 0.26), bodyDarkMat);
    chest.position.y = 0.38;
    chest.castShadow = true;
    leaderGroup.add(chest);

    const pauldronL = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 4), brassMat);
    pauldronL.position.set(-0.24, 0.54, 0);
    pauldronL.rotation.z = 0.55;
    leaderGroup.add(pauldronL);

    const pauldronR = pauldronL.clone();
    pauldronR.position.x = 0.24;
    pauldronR.rotation.z = -0.55;
    leaderGroup.add(pauldronR);

    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.24, 0.22), bodyDarkMat);
    helm.position.y = 0.66;
    helm.castShadow = true;
    leaderGroup.add(helm);

    const crest = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.22, 4), coreMat);
    crest.position.set(0, 0.85, 0);
    leaderGroup.add(crest);

    const optic = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.06), coreMat);
    optic.position.set(0, 0.67, 0.1);
    leaderGroup.add(optic);

    const shieldRing = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.016, 6, 4), coreMat);
    shieldRing.rotation.x = Math.PI / 2;
    shieldRing.position.y = 0.42;
    leaderGroup.add(shieldRing);
    halo = shieldRing;
  }

  return { leaderGroup, coreMat, halo };
}

export function drawCalloutTexture(
  canvas: HTMLCanvasElement,
  text: string,
  accentColor: string,
  isCrisis: boolean,
): number {
  return drawDynamicCalloutPill(canvas, text, accentColor, isCrisis, undefined, { compact: true });
}

export function createRegionLabelTexture(label: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 128);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
  ctx.font = '600 32px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label.toUpperCase(), 256, 64);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createBangladeshLabelTexture(): THREE.CanvasTexture {
  return createRegionLabelTexture('BANGLADESH');
}
