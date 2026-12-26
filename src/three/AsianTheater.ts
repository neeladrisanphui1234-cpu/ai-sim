import * as THREE from 'three';
import { RegionStatesSpec } from '../types/episode';
import { indiaLonLatToXZ } from './indiaGeo';

interface NeighborPolygonDef {
  id: string;
  label: string;
  lonLat: [number, number][];
  labelLonLat: [number, number];
  height?: number;
  baseColor?: number;
  isIslandCluster?: [number, number, number][]; // [lon, lat, radius]
}

const ASIAN_NEIGHBORS: NeighborPolygonDef[] = [
  {
    id: 'pakistan',
    label: 'PAKISTAN',
    lonLat: [
      [61.8, 25.1],
      [66.8, 24.9],
      [68.2, 23.8],
      [70.8, 24.7],
      [69.8, 26.9],
      [72.6, 28.4],
      [74.0, 30.8],
      [74.6, 32.6],
      [73.6, 34.5],
      [74.1, 36.8],
      [71.4, 36.6],
      [69.4, 33.8],
      [66.4, 31.2],
      [62.4, 29.4],
    ],
    labelLonLat: [67.8, 29.6],
    height: 0.2,
    baseColor: 0x1b2434,
  },
  {
    id: 'aksai_chin',
    label: 'AKSAI CHIN',
    lonLat: [
      [77.8, 35.6],
      [79.9, 35.4],
      [80.2, 33.3],
      [79.1, 33.2],
      [78.2, 34.4],
    ],
    labelLonLat: [79.1, 34.5],
    height: 0.3,
    baseColor: 0x263247,
  },
  {
    id: 'tibet',
    label: 'CHINA / TIBET',
    lonLat: [
      [74.5, 36.9],
      [79.9, 35.5],
      [80.3, 33.2],
      [80.3, 30.9],
      [81.6, 30.2],
      [88.2, 28.0],
      [91.8, 27.9],
      [96.8, 28.5],
      [101.8, 27.6],
      [104.2, 33.4],
      [102.0, 38.8],
      [87.0, 39.2],
      [76.5, 38.8],
    ],
    labelLonLat: [89.8, 33.4],
    height: 0.32,
    baseColor: 0x1a2233,
  },
  {
    id: 'nepal',
    label: 'NEPAL',
    lonLat: [
      [80.2, 30.2],
      [81.3, 28.5],
      [85.2, 27.6],
      [88.1, 27.8],
      [88.1, 26.6],
      [85.0, 26.8],
      [81.0, 28.1],
      [80.1, 28.9],
    ],
    labelLonLat: [84.1, 28.2],
    height: 0.26,
    baseColor: 0x202b3e,
  },
  {
    id: 'bhutan',
    label: 'BHUTAN',
    lonLat: [
      [88.8, 27.8],
      [91.8, 27.8],
      [92.0, 26.8],
      [89.4, 26.8],
    ],
    labelLonLat: [90.4, 27.3],
    height: 0.25,
    baseColor: 0x202b3e,
  },
  {
    id: 'bangladesh',
    label: 'BANGLADESH',
    lonLat: [
      [88.2, 26.4],
      [89.8, 25.5],
      [91.6, 24.4],
      [92.4, 21.6],
      [91.4, 21.8],
      [89.0, 21.9],
      [88.5, 24.4],
    ],
    labelLonLat: [90.3, 23.8],
    height: 0.16,
    baseColor: 0x1d293b,
  },
  {
    id: 'myanmar',
    label: 'MYANMAR',
    lonLat: [
      [92.5, 21.4],
      [93.2, 22.9],
      [95.4, 26.4],
      [96.8, 28.3],
      [99.6, 26.4],
      [100.8, 21.2],
      [98.6, 15.8],
      [98.4, 10.6],
      [97.2, 13.5],
      [94.4, 16.2],
      [93.2, 19.2],
    ],
    labelLonLat: [96.4, 20.5],
    height: 0.2,
    baseColor: 0x1b2434,
  },
  {
    id: 'sri_lanka',
    label: 'SRI LANKA',
    lonLat: [
      [79.9, 9.6],
      [81.2, 8.5],
      [81.8, 7.1],
      [80.6, 5.95],
      [79.75, 7.2],
    ],
    labelLonLat: [80.7, 7.7],
    height: 0.18,
    baseColor: 0x1f2b3d,
  },
  {
    id: 'maldives',
    label: 'MALDIVES',
    lonLat: [],
    labelLonLat: [72.9, 4.0],
    height: 0.12,
    baseColor: 0x22324a,
    isIslandCluster: [
      [73.0, 6.8, 0.08],
      [73.2, 5.4, 0.09],
      [73.5, 4.17, 0.11],
      [73.3, 2.7, 0.08],
      [73.1, 1.3, 0.09],
    ],
  },
  {
    id: 'andaman_nicobar',
    label: 'ANDAMAN-NICOBAR',
    lonLat: [],
    labelLonLat: [93.4, 10.6],
    height: 0.14,
    baseColor: 0x253752,
    isIslandCluster: [
      [92.85, 13.3, 0.1],
      [92.8, 12.4, 0.12],
      [92.72, 11.65, 0.11],
      [92.55, 10.7, 0.09],
      [93.15, 9.15, 0.08],
      [93.78, 7.05, 0.11],
    ],
  },
  {
    id: 'malacca',
    label: 'MALACCA APPROACH',
    lonLat: [
      [98.6, 10.2],
      [101.6, 7.2],
      [103.6, 1.8],
      [102.3, 1.5],
      [100.3, 5.2],
      [98.1, 8.3],
    ],
    labelLonLat: [100.6, 5.2],
    height: 0.18,
    baseColor: 0x182233,
  },
];

const SEA_LABELS: { text: string; lonLat: [number, number] }[] = [
  { text: 'ARABIAN SEA', lonLat: [66.8, 15.2] },
  { text: 'BAY OF BENGAL', lonLat: [87.4, 14.4] },
  { text: 'INDIAN OCEAN', lonLat: [78.4, 2.6] },
  { text: 'MALACCA STRAIT', lonLat: [99.1, 4.1] },
];

function createShapeFromLonLat(lonLat: [number, number][]): THREE.Shape {
  const shape = new THREE.Shape();
  lonLat.forEach(([lon, lat], idx) => {
    const [x, z] = indiaLonLatToXZ(lon, lat);
    // ExtrudeGeometry rotated -PI/2 maps shape Y -> -Z
    if (idx === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  return shape;
}

function createMapLabelTexture(text: string, isOcean: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 96);
  ctx.font = isOcean
    ? '600 26px "JetBrains Mono", monospace'
    : '700 28px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isOcean ? 'rgba(125, 211, 252, 0.34)' : 'rgba(203, 213, 225, 0.56)';
  ctx.shadowColor = 'rgba(2, 6, 23, 0.9)';
  ctx.shadowBlur = 8;
  ctx.fillText(text, 256, 48);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

interface RegionMeshRecord {
  id: string;
  baseColor: THREE.Color;
  materials: THREE.MeshStandardMaterial[];
  borderMat?: THREE.LineBasicMaterial;
  baseBorderColor: THREE.Color;
}

/**
 * Full Asian Theater 3D Diorama Layer:
 * Renders Pakistan, Aksai Chin, China/Tibet, Nepal, Bhutan, Bangladesh, Myanmar,
 * Sri Lanka, Maldives, Andaman-Nicobar, Malacca approaches, and ocean basins
 * directly in the 3D scene around the active India slab, with dynamic regionStates tinting.
 */
export class AsianTheaterLayer {
  public readonly root = new THREE.Group();
  private readonly records = new Map<string, RegionMeshRecord>();
  private readonly oceanMat: THREE.MeshStandardMaterial;
  private readonly gridMat: THREE.LineBasicMaterial;
  private readonly labelMats: THREE.MeshBasicMaterial[] = [];
  private readonly disposableGeos: THREE.BufferGeometry[] = [];
  private readonly disposableMats: THREE.Material[] = [];
  private readonly disposableTexes: THREE.Texture[] = [];
  private currentOpacity = 0;
  private targetOpacity = 0;
  private currentX = 0;
  private targetX = 0;

  constructor() {
    this.root.name = 'AsianTheaterLayer';
    this.root.visible = false;

    // 1. Deep dark oceanic bathymetry plane spanning Arabian Sea -> Malacca Strait
    const oceanGeo = new THREE.PlaneGeometry(14.5, 11.2);
    this.oceanMat = new THREE.MeshStandardMaterial({
      color: 0x061121,
      roughness: 0.42,
      metalness: 0.25,
      transparent: true,
      opacity: 0.92,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, this.oceanMat);
    oceanMesh.rotation.x = -Math.PI / 2;
    oceanMesh.position.set(0.35, -0.34, 0.35);
    oceanMesh.receiveShadow = true;
    this.root.add(oceanMesh);
    this.disposableGeos.push(oceanGeo);
    this.disposableMats.push(this.oceanMat);

    // Subtle tactical lat/lon graticule on the ocean surface
    const gridPts: number[] = [];
    for (let gx = -6.5; gx <= 7.2; gx += 1.25) {
      gridPts.push(gx, -0.325, -5.0, gx, -0.325, 5.8);
    }
    for (let gz = -4.8; gz <= 5.6; gz += 1.25) {
      gridPts.push(-6.5, -0.325, gz, 7.2, -0.325, gz);
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gridPts, 3));
    this.gridMat = new THREE.LineBasicMaterial({
      color: 0x1e3a5f,
      transparent: true,
      opacity: 0.22,
    });
    const gridLines = new THREE.LineSegments(gridGeo, this.gridMat);
    this.root.add(gridLines);
    this.disposableGeos.push(gridGeo);
    this.disposableMats.push(this.gridMat);

    // 2. Extruded Neighboring Landmasses + Archipelagos
    for (const def of ASIAN_NEIGHBORS) {
      const h = def.height ?? 0.2;
      const baseColor = new THREE.Color(def.baseColor ?? 0x1e293b);
      const mats: THREE.MeshStandardMaterial[] = [];
      let borderMat: THREE.LineBasicMaterial | undefined;

      if (def.isIslandCluster && def.isIslandCluster.length > 0) {
        const mat = new THREE.MeshStandardMaterial({
          color: baseColor.clone(),
          emissive: 0x000000,
          emissiveIntensity: 0,
          roughness: 0.72,
          metalness: 0.14,
          transparent: true,
          opacity: 0.92,
        });
        mats.push(mat);
        this.disposableMats.push(mat);

        for (const [lon, lat, radius] of def.isIslandCluster) {
          const [ix, iz] = indiaLonLatToXZ(lon, lat);
          const geo = new THREE.CylinderGeometry(radius * 0.85, radius, h, 7);
          const mesh = new THREE.Mesh(geo, mat);
          mesh.position.set(ix, -0.33 + h / 2, iz);
          mesh.receiveShadow = true;
          this.root.add(mesh);
          this.disposableGeos.push(geo);
        }
      } else if (def.lonLat.length >= 3) {
        const shape = createShapeFromLonLat(def.lonLat);
        const geo = new THREE.ExtrudeGeometry(shape, {
          depth: h,
          bevelEnabled: true,
          bevelThickness: 0.02,
          bevelSize: 0.02,
          bevelSegments: 1,
        });
        geo.rotateX(-Math.PI / 2);

        const mat = new THREE.MeshStandardMaterial({
          color: baseColor.clone(),
          emissive: 0x000000,
          emissiveIntensity: 0,
          roughness: 0.76,
          metalness: 0.15,
          transparent: true,
          opacity: 0.9,
        });
        mats.push(mat);
        this.disposableGeos.push(geo);
        this.disposableMats.push(mat);

        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.y = -0.33;
        mesh.receiveShadow = true;
        this.root.add(mesh);

        // Crisp glowing border outline
        const borderPts = def.lonLat.map(([lon, lat]) => {
          const [bx, bz] = indiaLonLatToXZ(lon, lat);
          return new THREE.Vector3(bx, -0.33 + h + 0.028, bz);
        });
        borderPts.push(borderPts[0].clone());
        const borderGeo = new THREE.BufferGeometry().setFromPoints(borderPts);
        borderMat = new THREE.LineBasicMaterial({
          color: 0x475569,
          transparent: true,
          opacity: 0.52,
        });
        const borderLine = new THREE.Line(borderGeo, borderMat);
        this.root.add(borderLine);
        this.disposableGeos.push(borderGeo);
        this.disposableMats.push(borderMat);
      }

      // Crisp surface label
      const [lx, lz] = indiaLonLatToXZ(def.labelLonLat[0], def.labelLonLat[1]);
      const tex = createMapLabelTexture(def.label, false);
      const labelGeo = new THREE.PlaneGeometry(1.7, 0.32);
      const labelMat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      });
      const labelMesh = new THREE.Mesh(labelGeo, labelMat);
      labelMesh.rotation.x = -Math.PI / 2;
      labelMesh.position.set(lx, -0.33 + h + 0.045, lz);
      this.root.add(labelMesh);
      this.labelMats.push(labelMat);
      this.disposableGeos.push(labelGeo);
      this.disposableMats.push(labelMat);
      this.disposableTexes.push(tex);

      this.records.set(def.id, {
        id: def.id,
        baseColor,
        materials: mats,
        borderMat,
        baseBorderColor: new THREE.Color(0x475569),
      });
    }

    // 3. Ocean Basin Labels
    for (const sea of SEA_LABELS) {
      const [sx, sz] = indiaLonLatToXZ(sea.lonLat[0], sea.lonLat[1]);
      const tex = createMapLabelTexture(sea.text, true);
      const geo = new THREE.PlaneGeometry(2.15, 0.38);
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.position.set(sx, -0.305, sz);
      this.root.add(mesh);
      this.labelMats.push(mat);
      this.disposableGeos.push(geo);
      this.disposableMats.push(mat);
      this.disposableTexes.push(tex);
    }
  }

  public setAnchor(worldX: number, visible: boolean, snap = false): void {
    this.targetX = worldX;
    this.targetOpacity = visible ? 1 : 0;
    if (snap) {
      this.currentX = worldX;
      this.currentOpacity = this.targetOpacity;
      this.root.position.x = worldX;
      this.root.visible = this.currentOpacity > 0.01;
    }
  }

  public applyRegionStates(
    regionStates: RegionStatesSpec | null,
    factionColorMap: Record<string, string>,
    elapsed: number,
  ): void {
    const tmpColor = new THREE.Color();
    for (const [id, rec] of this.records.entries()) {
      const aliasKey =
        id === 'andaman_nicobar'
          ? regionStates?.['andaman_nicobar'] ?? regionStates?.['indian_ocean']
          : id === 'tibet'
            ? regionStates?.['tibet'] ?? regionStates?.['china']
            : regionStates?.[id];

      if (!aliasKey || aliasKey.status === 'neutral') {
        for (const m of rec.materials) {
          m.color.copy(rec.baseColor);
          m.emissive.setHex(0x000000);
          m.emissiveIntensity = 0;
        }
        if (rec.borderMat) {
          rec.borderMat.color.copy(rec.baseBorderColor);
        }
        continue;
      }

      const ownerKey = aliasKey.owner.trim().toLowerCase();
      const hex =
        aliasKey.color ??
        factionColorMap[ownerKey] ??
        (ownerKey === 'grok'
          ? '#ef4444'
          : ownerKey === 'claude'
            ? '#f59e0b'
            : ownerKey === 'chatgpt'
              ? '#3b82f6'
              : '#38bdf8');
      tmpColor.set(hex);

      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 5.2);
      if (aliasKey.status === 'controlled') {
        for (const m of rec.materials) {
          m.color.copy(rec.baseColor).lerp(tmpColor, 0.65);
          m.emissive.copy(tmpColor);
          m.emissiveIntensity = 0.36;
        }
        if (rec.borderMat) rec.borderMat.color.copy(tmpColor);
      } else if (aliasKey.status === 'influenced') {
        for (const m of rec.materials) {
          m.color.copy(rec.baseColor).lerp(tmpColor, 0.32);
          m.emissive.copy(tmpColor);
          m.emissiveIntensity = 0.18;
        }
        if (rec.borderMat) rec.borderMat.color.copy(tmpColor);
      } else {
        // contested / occupied: pulsing crimson/amber hazard glow
        for (const m of rec.materials) {
          m.color.copy(rec.baseColor).lerp(tmpColor, 0.5 + pulse * 0.28);
          m.emissive.copy(tmpColor);
          m.emissiveIntensity = 0.32 + pulse * 0.45;
        }
        if (rec.borderMat) rec.borderMat.color.setHex(0xfacc15).lerp(tmpColor, 0.5);
      }
    }
  }

  public update(delta: number): void {
    this.currentOpacity =
      delta > 0
        ? THREE.MathUtils.damp(this.currentOpacity, this.targetOpacity, 6.5, delta)
        : this.targetOpacity;
    this.currentX =
      delta > 0
        ? THREE.MathUtils.damp(this.currentX, this.targetX, 10, delta)
        : this.targetX;

    this.root.position.x = this.currentX;
    this.root.visible = this.currentOpacity > 0.015;
    if (!this.root.visible) return;

    const op = this.currentOpacity;
    this.oceanMat.opacity = 0.92 * op;
    this.gridMat.opacity = 0.22 * op;
    for (const rec of this.records.values()) {
      for (const m of rec.materials) m.opacity = 0.9 * op;
      if (rec.borderMat) rec.borderMat.opacity = 0.56 * op;
    }
    for (const lm of this.labelMats) {
      lm.opacity = 0.78 * op;
    }
  }

  public dispose(): void {
    for (const g of this.disposableGeos) g.dispose();
    for (const m of this.disposableMats) m.dispose();
    for (const t of this.disposableTexes) t.dispose();
  }
}
