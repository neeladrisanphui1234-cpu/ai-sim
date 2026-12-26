import { ModelLane, RegionControlStatus, RegionStatesSpec } from '../types/episode';
import { clamp01, easeOutCubic, remap } from '../utils/clockEasing';

interface RegionControlLayerProps {
  regionStates: RegionStatesSpec;
  models: ModelLane[];
  shotProgress?: number;
}

interface RegionShape {
  id: string;
  label: string;
  points: string;
  labelX: number;
  labelY: number;
  aliases?: string[];
}

// Stylized South Asia & neighbors geopolitical silhouette map (160x90 viewBox centered cleanly)
const SOUTH_ASIA_REGIONS: RegionShape[] = [
  {
    id: 'tibet',
    label: 'TIBET / SW CHINA',
    points: '62,12 88,8 124,10 132,20 120,30 100,29 88,24 72,22 64,18',
    labelX: 98,
    labelY: 18,
    aliases: ['china', 'sw_china', 'tibet_border', 'prc'],
  },
  {
    id: 'aksai_chin',
    label: 'AKSAI CHIN',
    points: '58,14 70,13 74,21 63,23 56,19',
    labelX: 64,
    labelY: 17,
    aliases: ['north_border', 'ladakh', 'lac'],
  },
  {
    id: 'pakistan',
    label: 'PAKISTAN',
    points: '34,24 54,18 59,25 54,37 46,43 38,49 28,46 25,36 30,29',
    labelX: 40,
    labelY: 36,
    aliases: ['pak', 'west_border'],
  },
  {
    id: 'india',
    label: 'INDIA',
    points:
      '55,21 63,22 67,29 73,32 82,36 90,39 95,43 92,48 84,50 79,57 74,66 68,75 64,77 59,68 54,56 47,49 46,43 54,37 59,25',
    labelX: 66,
    labelY: 50,
    aliases: ['india_core', 'bharat', 'union'],
  },
  {
    id: 'nepal',
    label: 'NEPAL',
    points: '68,28 84,31 84,35 72,33 67,30',
    labelX: 76,
    labelY: 32,
  },
  {
    id: 'bhutan',
    label: 'BHUTAN',
    points: '88,31 96,30 97,34 89,35',
    labelX: 93,
    labelY: 33,
  },
  {
    id: 'bangladesh',
    label: 'BANGLADESH',
    points: '88,39 97,39 101,45 99,51 93,50 88,45',
    labelX: 94,
    labelY: 45,
    aliases: ['bengal_east', 'dhaka'],
  },
  {
    id: 'myanmar',
    label: 'MYANMAR',
    points: '101,34 113,34 118,46 116,60 109,62 104,53 100,45',
    labelX: 109,
    labelY: 48,
    aliases: ['burma', 'east_border'],
  },
  {
    id: 'sri_lanka',
    label: 'SRI LANKA',
    points: '71,74 75,75 76,81 72,83 69,79',
    labelX: 72,
    labelY: 79,
    aliases: ['ceylon', 'colombo'],
  },
  {
    id: 'indian_ocean',
    label: 'INDIAN OCEAN / MALDIVES',
    points: '44,68 62,79 84,81 98,74 102,84 82,88 54,88 38,80',
    labelX: 60,
    labelY: 84,
    aliases: ['maldives', 'ior', 'ocean', 'sea_lane'],
  },
];

function resolveRegionEntry(region: RegionShape, states: RegionStatesSpec) {
  if (states[region.id]) return states[region.id];
  if (region.aliases) {
    for (const a of region.aliases) {
      if (states[a]) return states[a];
    }
  }
  return undefined;
}

function resolveOwnerColor(owner: string, models: ModelLane[], override?: string): string {
  if (override) return override;
  const k = owner.trim().toLowerCase();
  const matched = models.find(
    (m) => m.id.toLowerCase() === k || m.name.toLowerCase() === k,
  );
  if (matched) return matched.color;
  if (k === 'chatgpt' || k === 'gpt') return '#3b82f6';
  if (k === 'claude') return '#f59e0b';
  if (k === 'grok') return '#ef4444';
  if (k === 'real' || k === 'history') return '#cbd5e1';
  if (k === 'china' || k === 'prc') return '#dc2626';
  if (k === 'pakistan' || k === 'pak') return '#10b981';
  return '#64748b';
}

function sanitizeId(s: string): string {
  return s.replace(/[^a-zA-Z0-9_-]/g, '_');
}

/**
 * Dynamic Growing / Shrinking Landmass SVG overlay driven purely by shotProgress (0..1).
 * Visualizes diplomatic influence, solid control, and contested/occupied hazard zones
 * across South Asia & neighboring corridors.
 */
export function RegionControlLayer({
  regionStates,
  models,
  shotProgress,
}: RegionControlLayerProps) {
  const p = clamp01(shotProgress ?? 1);
  const fadeIn = easeOutCubic(remap(p, 0.0, 0.1));
  const fadeOut = 1 - easeOutCubic(remap(p, 0.94, 1.0));
  const layerOpacity = fadeIn * (p > 0.94 ? fadeOut : 1);
  const pulse = 0.55 + 0.45 * Math.sin(p * Math.PI * 6);
  const transitionAmt = easeOutCubic(remap(p, 0.05, 0.45));

  return (
    <div
      className="fixed inset-0 pointer-events-none select-none overflow-hidden"
      style={{ zIndex: 24, opacity: layerOpacity }}
    >
      <svg
        viewBox="0 0 160 90"
        preserveAspectRatio="xMidYMid slice"
        className="w-full h-full"
      >
        <defs>
          {SOUTH_ASIA_REGIONS.map((region) => {
            const entry = resolveRegionEntry(region, regionStates);
            const status: RegionControlStatus = entry?.status ?? 'neutral';
            if (status !== 'contested' && status !== 'occupied') return null;
            const color = resolveOwnerColor(entry?.owner ?? 'grok', models, entry?.color);
            const patId = `hazard-${sanitizeId(region.id)}`;
            return (
              <pattern
                key={patId}
                id={patId}
                width="3.2"
                height="3.2"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(45)"
              >
                <rect
                  width="3.2"
                  height="3.2"
                  fill={status === 'occupied' ? color : '#0f172a'}
                  fillOpacity={status === 'occupied' ? 0.58 : 0.72}
                />
                <line
                  x1="0"
                  y1="0"
                  x2="0"
                  y2="3.2"
                  stroke={status === 'occupied' ? '#0b0f1c' : color}
                  strokeWidth={status === 'occupied' ? 1.3 : 1.45}
                  strokeOpacity={0.65 + pulse * 0.3}
                />
              </pattern>
            );
          })}
          <filter id="region-glow" x="-15%" y="-15%" width="130%" height="130%">
            <feGaussianBlur stdDeviation="0.9" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {SOUTH_ASIA_REGIONS.map((region) => {
          const entry = resolveRegionEntry(region, regionStates);
          const status: RegionControlStatus = entry?.status ?? 'neutral';
          const color = resolveOwnerColor(entry?.owner ?? 'neutral', models, entry?.color);
          const isOcean = region.id === 'indian_ocean';

          let fill = '#1e293b';
          let fillOpacity = isOcean ? 0.14 : 0.28;
          let stroke = '#475569';
          let strokeWidth = 0.28;
          let strokeDasharray: string | undefined;
          let filter: string | undefined;

          if (status === 'influenced') {
            fill = color;
            fillOpacity = (isOcean ? 0.16 : 0.22) * (0.4 + 0.6 * transitionAmt);
            stroke = color;
            strokeWidth = 0.38;
            strokeDasharray = '1.4 1.0';
          } else if (status === 'controlled') {
            fill = color;
            fillOpacity = (isOcean ? 0.28 : 0.52) * (0.45 + 0.55 * transitionAmt);
            stroke = color;
            strokeWidth = 0.62;
            filter = 'url(#region-glow)';
          } else if (status === 'contested' || status === 'occupied') {
            fill = `url(#hazard-${sanitizeId(region.id)})`;
            fillOpacity = 0.68 + 0.22 * pulse;
            stroke = status === 'occupied' ? color : '#ef4444';
            strokeWidth = 0.55;
            strokeDasharray = status === 'contested' ? '1.8 0.9' : undefined;
            filter = 'url(#region-glow)';
          }

          const displayLabel = entry?.label ?? region.label;

          return (
            <g key={region.id}>
              <polygon
                points={region.points}
                fill={fill}
                fillOpacity={fillOpacity}
                stroke={stroke}
                strokeWidth={strokeWidth}
                strokeDasharray={strokeDasharray}
                strokeLinejoin="round"
                filter={filter}
              />
              {status !== 'neutral' && (
                <text
                  x={region.labelX}
                  y={region.labelY}
                  textAnchor="middle"
                  fill="#f8fafc"
                  fillOpacity={0.78 + 0.2 * transitionAmt}
                  fontSize={region.id === 'india' ? 2.2 : 1.55}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  fontWeight={700}
                  letterSpacing="0.12em"
                  style={{ paintOrder: 'stroke', stroke: '#05080f', strokeWidth: 0.42 }}
                >
                  {displayLabel}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
