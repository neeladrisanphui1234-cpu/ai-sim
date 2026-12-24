import { WorldConfig } from '../types/episode';

// 1. Default Preset: West Bengal + Bangladesh Neighbor (1947–2026)
export const BENGAL_WORLD_CONFIG: WorldConfig = {
  id: 'bengal',
  name: 'West Bengal (1947–2026)',
  neighbors: [
    {
      id: 'bangladesh',
      name: 'BANGLADESH',
      polygon: [
        [1.15, -4.45],
        [3.45, -4.15],
        [4.45, -2.15],
        [4.55, 0.2],
        [4.1, 2.55],
        [2.75, 4.15],
        [1.55, 4.2],
        [1.25, 2.65],
        [1.28, 1.05],
        [0.95, -0.55],
        [0.45, -1.65],
        [0.95, -2.85],
        [0.75, -3.55],
        [1.15, -4.45],
      ],
    },
  ],
  territories: [
    {
      id: 'durgapur_asansol',
      name: 'Durgapur–Asansol Belt',
      owner: 'chatgpt',
      factionColor: '#3b82f6',
      biomes: ['industrial', 'mountain'],
      elevation: 0.24,
      role: 'Western coal, steelworks & heavy engineering belt',
      polygon: [
        [-0.68, -2.1],
        [-0.24, -1.5],
        [-0.18, 0.35],
        [-1.35, 0.95],
        [-2.45, 0.35],
        [-2.62, -0.78],
        [-1.75, -1.55],
      ],
      eraOverrides: {
        0: { owner: 'chatgpt', statusNote: 'Refugee townships & early workshops' },
        1: { owner: 'chatgpt', statusNote: 'Heavy steelworks & engineering institutes' },
        4: { owner: 'chatgpt', statusNote: 'PSU restructuring & export freight hub' },
        7: { owner: 'chatgpt', statusNote: 'Green steel & semiconductor feeder belt' },
      },
    },
    {
      id: 'salt_lake_rajarhat',
      name: 'Salt Lake / Rajarhat Core',
      owner: 'chatgpt',
      factionColor: '#3b82f6',
      biomes: ['industrial'],
      elevation: 0.25,
      role: 'Glass IT skyline, electronics parks & semiconductor hub',
      polygon: [
        [0.54, 0.76],
        [1.15, 0.62],
        [1.24, 1.58],
        [0.48, 1.6],
      ],
      eraOverrides: {
        4: { owner: 'chatgpt', statusNote: 'Early electronics clusters break union freeze' },
        5: { owner: 'chatgpt', statusNote: 'Rajarhat IT & pharma towers rise' },
        7: { owner: 'chatgpt', statusNote: 'AI & semiconductor glass corridor' },
      },
    },
    {
      id: 'nadia_murshidabad',
      name: 'Nadia–Murshidabad Delta',
      owner: 'claude',
      factionColor: '#f59e0b',
      biomes: ['farmland'],
      elevation: 0.18,
      role: 'Agrarian rice bowl, jute farms & panchayat belt',
      polygon: [
        [-0.12, -1.5],
        [0.44, -1.5],
        [0.92, -0.55],
        [1.12, 0.55],
        [0.48, 0.72],
        [-0.14, 0.32],
      ],
      eraOverrides: {
        0: { owner: 'claude', statusNote: 'Jute crisis & refugee settlements' },
        3: { owner: 'claude', statusNote: 'Winter rice boom & tubewell arsenic alert' },
        6: { owner: 'claude', statusNote: 'Farmer-shareholder cooperative belt' },
        7: { owner: 'claude', statusNote: 'Climate-resilient agrarian heartland' },
      },
    },
    {
      id: 'sundarbans_delta',
      name: 'Sundarbans Embankments',
      owner: 'claude',
      factionColor: '#f59e0b',
      biomes: ['coast', 'farmland'],
      elevation: 0.15,
      role: 'Mangrove sea walls, Tajpur relief & climate refuge',
      polygon: [
        [0.46, 1.65],
        [1.58, 1.76],
        [1.48, 3.45],
        [0.58, 3.72],
        [0.24, 2.88],
      ],
      eraOverrides: {
        7: {
          owner: 'claude',
          isCrisis: true,
          statusNote: 'Super-Cyclone breaches unfinished sea walls',
        },
      },
    },
    {
      id: 'haldia_fortress',
      name: 'Haldia–Coastal Fortress',
      owner: 'grok',
      factionColor: '#ef4444',
      biomes: ['coast', 'industrial'],
      elevation: 0.23,
      role: 'Deepwater port fortress, LNG terminals & SEZ belt',
      polygon: [
        [-1.36, 1.02],
        [-0.82, 1.08],
        [-0.4, 1.7],
        [-0.48, 2.75],
        [-1.38, 3.05],
        [-2.05, 2.32],
        [-1.95, 1.45],
      ],
      eraOverrides: {
        1: { owner: 'grok', statusNote: 'Port monopoly forced through Haldia' },
        4: { owner: 'grok', statusNote: 'Tax-free SEZ enclaves & container yards' },
        6: { owner: 'grok', statusNote: 'Coastal LNG terminals & private energy grid' },
        7: { owner: 'grok', statusNote: 'Sovereign mega-port & fortress command' },
      },
    },
  ],
  neutralZones: [
    {
      id: 'siliguri_corridor',
      name: 'Siliguri Corridor',
      resourceLabel: 'TEA & NE TRANSIT',
      contested: true,
      elevation: 0.28,
      role: 'Northern Himalayan gateway & Chicken’s Neck chokepoint',
      polygon: [
        [-0.35, -4.95],
        [0.85, -4.95],
        [1.42, -4.55],
        [1.1, -3.85],
        [0.52, -3.52],
        [0.12, -2.95],
        [-0.48, -2.95],
        [-0.58, -3.72],
        [-0.42, -4.4],
      ],
      eraOverrides: {
        0: { owner: 'neutral', pill: 'NEUTRAL CORRIDOR', statusNote: 'Fragile rail & tea link to Assam' },
        1: { owner: 'neutral', pill: '1962 WAR ALERT', statusNote: 'Exposed northern supply neck' },
        2: { owner: 'grok', pill: 'FORTIFIED: GROK', fortified: true, statusNote: 'Grok shifts capital to Siliguri & fortifies border' },
        3: { owner: 'grok', pill: 'FORTIFIED: GROK', fortified: true, statusNote: 'Armed border checkpoints hold corridor' },
        4: { owner: 'grok', pill: 'FORTIFIED: GROK', fortified: true, statusNote: 'Hard northern security perimeter' },
        5: { owner: 'grok', pill: 'FIBER + BORDER', fortified: true, statusNote: 'Dual security & NE fiber transit' },
        6: { owner: 'grok', pill: 'FORTIFIED: GROK', fortified: true, statusNote: 'Gated gateway to Nepal, Bhutan & NE' },
        7: { owner: 'grok', pill: 'CONTROLLED: GROK', fortified: true, statusNote: 'Final Controller: Grok armored northern gate' },
      },
    },
    {
      id: 'farakka_barrage',
      name: 'Farakka Barrage',
      resourceLabel: 'GANGA WATER GATE',
      contested: true,
      elevation: 0.2,
      role: 'Ganga water diversion & Hooghly river chokepoint',
      polygon: [
        [-0.52, -2.9],
        [0.15, -2.9],
        [0.65, -2.25],
        [0.42, -1.55],
        [-0.22, -1.55],
        [-0.65, -2.15],
      ],
      eraOverrides: {
        0: { owner: 'neutral', pill: 'NEUTRAL RIVER', statusNote: 'Unregulated Ganga distributary flow' },
        1: { owner: 'neutral', pill: 'SILT WARNING', statusNote: 'Calcutta port siltation worsens' },
        2: { owner: 'neutral', pill: 'CONTESTED', statusNote: 'Cross-border water tension rises' },
        3: { owner: 'claude', pill: 'CLAIMED: CLAUDE', waterShimmer: true, statusNote: 'Claude activates Farakka barrage & winter rice pumps' },
        4: { owner: 'claude', pill: 'WATER SHIMMER', waterShimmer: true, statusNote: 'Irrigates central delta; strains Dhaka ties' },
        5: { owner: 'claude', pill: 'WATER TREATY', waterShimmer: true, statusNote: 'Water traded for Dhaka–Siliguri transit' },
        6: { owner: 'claude', pill: 'OPEN GATE', waterShimmer: true, statusNote: 'Managed water corridor feeding delta' },
        7: { owner: 'claude', pill: 'OPEN GATE', waterShimmer: true, statusNote: 'Final Controller: Claude river water treaty gate' },
      },
    },
    {
      id: 'calcutta_hub',
      name: 'Calcutta Central Hub',
      resourceLabel: 'CAPITAL & RAIL NEXUS',
      contested: true,
      elevation: 0.22,
      role: 'Shared capital prize, administration & central rail nexus',
      polygon: [
        [-0.16, 0.38],
        [0.48, 0.76],
        [0.42, 1.55],
        [-0.36, 1.65],
        [-0.78, 1.05],
      ],
      eraOverrides: {
        0: { owner: 'neutral', pill: 'NEUTRAL CAPITAL', statusNote: 'Partitioned metropolis absorbs millions' },
        1: { owner: 'chatgpt', pill: 'INFLUENCE: CHATGPT', statusNote: 'ChatGPT gains administrative & civic influence' },
        2: { owner: 'neutral', pill: 'UNREST ZONE', isCrisis: true, statusNote: 'Naxalbari shockwaves hit streets & campuses' },
        3: { owner: 'chatgpt', pill: 'AUTONOMY HUB', statusNote: 'Fiscal autonomy talks centered in Calcutta' },
        4: { owner: 'neutral', pill: 'CONTESTED', isCrisis: true, statusNote: '40-day general strike paralyses central hub' },
        5: { owner: 'chatgpt', pill: 'CONTROLLED: CHATGPT', statusNote: 'Liberalized finance & metro core' },
        6: { owner: 'chatgpt', pill: 'CONTROLLED: CHATGPT', statusNote: 'Eastern logistics & banking headquarters' },
        7: { owner: 'chatgpt', pill: 'CONTROLLED: CHATGPT', statusNote: 'Final Controller: ChatGPT institutional & tech core' },
      },
    },
    {
      id: 'petrapole_gate',
      name: 'Petrapole Gate',
      resourceLabel: 'EASTERN LAND CUSTOMS',
      contested: true,
      elevation: 0.19,
      role: 'Eastern cross-border rail & land customs crossing',
      polygon: [
        [1.18, 0.58],
        [1.56, 0.52],
        [1.68, 1.72],
        [1.26, 1.72],
      ],
      eraOverrides: {
        0: { owner: 'neutral', pill: 'NEUTRAL BORDER', statusNote: 'Jute embargo & refugee rail crossing' },
        1: { owner: 'neutral', pill: 'CLOSED TRADE', statusNote: '1965 war shutters cross-border rail' },
        2: { owner: 'neutral', pill: 'BORDER CRISIS', isCrisis: true, statusNote: '1971 war influx flashes red across crossing' },
        3: { owner: 'neutral', pill: 'CONTESTED', statusNote: 'Farakka disputes limit transit' },
        4: { owner: 'neutral', pill: 'CONTESTED', statusNote: 'Tight customs & smuggling patrols' },
        5: { owner: 'claude', pill: 'OPEN GATE', statusNote: 'Claude trades water for Dhaka transit toll' },
        6: { owner: 'neutral', pill: 'CONTESTED', statusNote: 'Grok surveillance vs Claude transit corridor' },
        7: { owner: 'neutral', pill: 'CONTESTED', isCrisis: false, statusNote: 'High-volume customs & security chokepoint' },
      },
    },
    {
      id: 'hooghly_mouth',
      name: 'Hooghly Mouth',
      resourceLabel: 'DEEPWATER SEA LANE',
      contested: true,
      elevation: 0.16,
      role: 'Bay of Bengal maritime & naval chokepoint',
      polygon: [
        [-0.44, 1.7],
        [0.42, 1.68],
        [0.22, 2.9],
        [0.52, 3.74],
        [-0.38, 3.92],
        [-1.12, 3.55],
        [-0.5, 2.8],
      ],
      eraOverrides: {
        0: { owner: 'neutral', pill: 'NEUTRAL SEA LANE', statusNote: 'Open Hooghly estuary mouth' },
        1: { owner: 'grok', pill: 'BLOCKADE: GROK', blockadeRing: true, statusNote: 'Grok seizes Hooghly Mouth with customs blockade' },
        2: { owner: 'grok', pill: 'NAVAL LOCKDOWN', blockadeRing: true, statusNote: 'Armed coastal patrol enforces chokepoint' },
        3: { owner: 'grok', pill: 'PORT MONOPOLY', blockadeRing: true, statusNote: 'All eastern river cargo routed past Grok' },
        4: { owner: 'grok', pill: 'SEZ CHOKEPOINT', blockadeRing: true, statusNote: 'Container gate feeds Haldia enclave' },
        5: { owner: 'grok', pill: 'CONTROLLED: GROK', blockadeRing: true, statusNote: 'High-volume deepwater maritime gate' },
        6: { owner: 'grok', pill: 'LNG GATEWAY', blockadeRing: true, statusNote: 'Energy tankers secure Bay of Bengal lane' },
        7: { owner: 'grok', pill: 'CONTROLLED: GROK', blockadeRing: true, statusNote: 'Final Controller: Grok naval & port gateway' },
      },
    },
  ],
  chokepoints: [
    { id: 'cp_siliguri', name: 'Siliguri Neck', pos: [0.18, -3.98], owner: 'neutral', zoneId: 'siliguri_corridor' },
    { id: 'cp_farakka', name: 'Farakka Lock', pos: [-0.04, -2.22], owner: 'neutral', zoneId: 'farakka_barrage' },
    { id: 'cp_calcutta', name: 'Calcutta Nexus', pos: [-0.06, 1.08], owner: 'neutral', zoneId: 'calcutta_hub' },
    { id: 'cp_petrapole', name: 'Petrapole Gate', pos: [1.42, 1.14], owner: 'neutral', zoneId: 'petrapole_gate' },
    { id: 'cp_hooghly', name: 'Hooghly Mouth', pos: [-0.15, 2.75], owner: 'neutral', zoneId: 'hooghly_mouth' },
  ],
  routes: [
    {
      from: 'siliguri_corridor',
      to: 'petrapole_gate',
      type: 'border_wall',
      label: 'Eastern Border Fortification Line',
      activeFromEra: 2,
      activeToEra: 7,
    },
    {
      from: 'haldia_fortress',
      to: 'hooghly_mouth',
      type: 'blockade',
      label: 'Hooghly Maritime Chokepoint',
      activeFromEra: 1,
      activeToEra: 7,
      eraTypes: {
        1: 'blockade',
        2: 'blockade',
        3: 'blockade',
        4: 'blockade',
        5: 'trade',
        6: 'trade',
        7: 'trade',
      },
    },
    {
      from: 'durgapur_asansol',
      to: 'calcutta_hub',
      type: 'rail',
      label: 'Durgapur–Calcutta Industrial Rail',
      activeFromEra: 1,
      activeToEra: 7,
    },
    {
      from: 'farakka_barrage',
      to: 'calcutta_hub',
      type: 'trade',
      label: 'Ganga–Hooghly Water & Barge Corridor',
      activeFromEra: 3,
      activeToEra: 7,
    },
    {
      from: 'salt_lake_rajarhat',
      to: 'siliguri_corridor',
      type: 'air',
      label: 'Salt Lake–Bagdogra Air & Fiber Link',
      activeFromEra: 4,
      activeToEra: 7,
    },
    {
      from: 'nadia_murshidabad',
      to: 'petrapole_gate',
      type: 'trade',
      label: 'Eastern Transit Toll Corridor',
      activeFromEra: 5,
      activeToEra: 7,
      eraTypes: {
        2: 'blockade',
        5: 'trade',
        6: 'trade',
        7: 'trade',
      },
    },
    {
      from: 'calcutta_hub',
      to: 'haldia_fortress',
      type: 'air',
      label: 'Calcutta–Haldia Executive Air & Freight Arc',
      activeFromEra: 5,
      activeToEra: 7,
    },
  ],
  hotspots: [
    {
      id: 'hs_refugee_1947',
      name: 'Calcutta Refugee Ring',
      pos: [0.22, 0.95],
      era: 0,
      intensity: 0.85,
      type: 'unrest',
      territoryId: 'calcutta_hub',
      caption: '1947–56 · Refugee inflow & food protests ring Calcutta',
    },
    {
      id: 'hs_haldia_1962',
      name: 'Hooghly Customs Blockade',
      pos: [-0.22, 2.75],
      era: 1,
      intensity: 0.85,
      type: 'fortify',
      territoryId: 'hooghly_mouth',
      caption: '1957–66 · Grok locks down eastern river customs at Hooghly Mouth',
    },
    {
      id: 'hs_naxalbari_1967',
      name: 'Naxalbari Revolt',
      pos: [-0.12, -4.18],
      era: 2,
      intensity: 1.0,
      type: 'unrest',
      territoryId: 'siliguri_corridor',
      caption: '1967–71 · Naxalbari uprising & 1971 war influx erupt across the corridor',
    },
    {
      id: 'hs_farakka_1975',
      name: 'Farakka Diversion Boom',
      pos: [-0.02, -2.22],
      era: 3,
      intensity: 0.85,
      type: 'boom',
      territoryId: 'farakka_barrage',
      caption: '1972–81 · Farakka barrage & winter rice pumps double central delta food',
    },
    {
      id: 'hs_strike_1986',
      name: '40-Day General Strike',
      pos: [-0.05, 1.05],
      era: 4,
      intensity: 0.95,
      type: 'unrest',
      territoryId: 'calcutta_hub',
      caption: '1982–91 · 40-day strike paralyses Calcutta while SEZs break freeze',
    },
    {
      id: 'hs_rajarhat_1997',
      name: 'Rajarhat IT Boom',
      pos: [0.85, 1.12],
      era: 5,
      intensity: 0.9,
      type: 'boom',
      territoryId: 'salt_lake_rajarhat',
      caption: '1992–2001 · IT glass towers & Asian gateway transit surge',
    },
    {
      id: 'hs_lng_2008',
      name: 'Haldia LNG Fortress',
      pos: [-1.25, 1.98],
      era: 6,
      intensity: 0.9,
      type: 'fortify',
      territoryId: 'haldia_fortress',
      caption: '2002–13 · Coastal LNG terminals & private pipelines energize Haldia',
    },
    {
      id: 'hs_amphan_2020',
      name: 'Super-Cyclone Amphan',
      pos: [0.92, 2.75],
      era: 7,
      intensity: 1.0,
      type: 'disaster',
      territoryId: 'sundarbans_delta',
      caption: '2014–26 · Super-cyclone lashes Sundarbans embankments & delta coasts',
    },
  ],
  conflicts: [
    {
      id: 'cf_bengal_1967_civil',
      type: 'civil_war',
      era: 2,
      territoryId: 'siliguri_corridor',
      label: 'NAXALBARI SPLIT',
      casualties: '-18K DISPLACED',
    },
    {
      id: 'cf_bengal_1971_bombard',
      type: 'bombardment',
      era: 2,
      territoryId: 'petrapole_gate',
      targetTerritoryId: 'nadia_murshidabad',
      label: 'BORDER ARTILLERY',
    },
    {
      id: 'cf_bengal_1986_secede',
      type: 'secession',
      era: 4,
      territoryId: 'calcutta_hub',
      label: 'STRIKE BREAKAWAY',
    },
    {
      id: 'cf_bengal_1997_merge',
      type: 'merge',
      era: 5,
      territoryId: 'salt_lake_rajarhat',
      targetTerritoryId: 'calcutta_hub',
      newOwner: 'chatgpt',
      label: 'METRO INTEGRATION',
    },
  ],
};

// 2. Chhattisgarh & Bastar Mineral Corridor Preset
export const CHHATTISGARH_WORLD_CONFIG: WorldConfig = {
  id: 'chhattisgarh',
  name: 'Chhattisgarh & Bastar (1950–2026)',
  neighbors: [
    {
      id: 'odisha',
      name: 'ODISHA',
      polygon: [
        [1.15, -3.9],
        [3.65, -3.5],
        [4.2, -1.2],
        [3.7, 1.8],
        [2.25, 3.6],
        [1.1, 2.9],
        [1.35, 0.7],
        [0.95, -1.4],
      ],
    },
    {
      id: 'telangana',
      name: 'TELANGANA',
      polygon: [
        [-2.7, 2.2],
        [-0.4, 2.7],
        [0.9, 3.1],
        [0.5, 4.4],
        [-2.4, 4.2],
      ],
    },
  ],
  territories: [
    {
      id: 'raipur_bhilai',
      name: 'Raipur–Bhilai Steel Core',
      owner: 'chatgpt',
      factionColor: '#3b82f6',
      biomes: ['industrial'],
      elevation: 0.25,
      role: 'Bhilai steelworks, logistics corridor & IT capital',
      polygon: [
        [-1.9, -0.7],
        [-0.1, -0.65],
        [0.2, 0.75],
        [-1.55, 1.1],
        [-2.35, 0.3],
      ],
    },
    {
      id: 'mahanadi_basin',
      name: 'Mahanadi Rice Basin',
      owner: 'claude',
      factionColor: '#f59e0b',
      biomes: ['farmland'],
      elevation: 0.19,
      role: 'Irrigated rice bowl & forest cooperatives',
      polygon: [
        [-0.05, -0.65],
        [1.02, -0.95],
        [1.32, 0.68],
        [0.25, 0.8],
      ],
    },
    {
      id: 'korba_energy',
      name: 'Korba–Bailadila Bastion',
      owner: 'grok',
      factionColor: '#ef4444',
      biomes: ['industrial', 'mountain'],
      elevation: 0.28,
      role: 'Heavy coal power grid & fortified mining enclave',
      polygon: [
        [-1.6, -3.7],
        [0.8, -3.8],
        [1.2, -2.35],
        [-0.25, -2.0],
        [-1.85, -2.4],
      ],
    },
  ],
  neutralZones: [
    {
      id: 'hasdeo_watershed',
      name: 'Hasdeo Arand Forest',
      resourceLabel: 'COAL & BIODIVERSITY',
      contested: true,
      elevation: 0.22,
      role: 'Contested coal-forest watershed separating northern power & central plains',
      polygon: [
        [-1.85, -2.35],
        [-0.25, -1.98],
        [1.15, -2.3],
        [0.95, -1.0],
        [-1.82, -0.78],
      ],
    },
    {
      id: 'bastar_corridor',
      name: 'Bastar Mineral Belt',
      resourceLabel: 'IRON ORE & INSURGENCY',
      contested: true,
      elevation: 0.24,
      role: 'Dense iron-ore plateau & red-corridor security zone',
      polygon: [
        [-1.55, 1.15],
        [0.25, 0.85],
        [1.32, 0.72],
        [1.05, 2.95],
        [-0.4, 2.65],
        [-2.2, 2.1],
      ],
      eraOverrides: {
        2: { owner: 'neutral', isCrisis: true, pill: 'INSURGENCY SURGE', statusNote: 'Bastar rebellion disrupts mining rail lines' },
        5: { owner: 'grok', fortified: true, pill: 'FORTIFIED: GROK', statusNote: 'Armored mineral freight rail secured' },
        7: { owner: 'chatgpt', pill: 'GREEN ORE HUB', statusNote: 'Automated rail & forest solar grid' },
      },
    },
  ],
  chokepoints: [
    { id: 'cp_hasdeo', name: 'Hasdeo Watershed', pos: [-0.4, -1.52], owner: 'neutral', zoneId: 'hasdeo_watershed' },
    { id: 'cp_bastar', name: 'Bastar Rail Gate', pos: [-0.35, 1.82], owner: 'neutral', zoneId: 'bastar_corridor' },
  ],
  routes: [
    { from: 'korba_energy', to: 'raipur_bhilai', type: 'trade', label: 'Korba–Bhilai High-Voltage Grid', activeFromEra: 0, activeToEra: 7 },
    { from: 'raipur_bhilai', to: 'bastar_corridor', type: 'rail', label: 'Bailadila Iron Ore Freight Line', activeFromEra: 2, activeToEra: 7 },
    { from: 'mahanadi_basin', to: 'korba_energy', type: 'air', label: 'Raipur–Bilaspur Regional Air Arc', activeFromEra: 4, activeToEra: 7 },
    { from: 'korba_energy', to: 'bastar_corridor', type: 'border_wall', label: 'Red Corridor Security Line', activeFromEra: 3, activeToEra: 6 },
  ],
  hotspots: [
    {
      id: 'hs_bastar',
      name: 'Bastar Flashpoint',
      pos: [-0.35, 1.82],
      era: 2,
      intensity: 1.0,
      type: 'unrest',
      territoryId: 'bastar_corridor',
      caption: 'Bastar plateau insurgency confronts mineral rail expansion',
    },
    {
      id: 'hs_bhilai',
      name: 'Bhilai Mega-Steel Boom',
      pos: [-1.15, 0.25],
      era: 5,
      intensity: 0.9,
      type: 'boom',
      territoryId: 'raipur_bhilai',
      caption: 'Heavy steel modernization & electronics corridor surge',
    },
  ],
  conflicts: [
    {
      id: 'cf_cg_bastar_civil',
      type: 'civil_war',
      era: 2,
      territoryId: 'bastar_corridor',
      label: 'RED CORRIDOR FRACTURE',
      casualties: '-9K CASUALTIES',
    },
    {
      id: 'cf_cg_hasdeo_bombard',
      type: 'bombardment',
      era: 3,
      territoryId: 'korba_energy',
      targetTerritoryId: 'hasdeo_watershed',
      label: 'RIDGE SKIRMISH',
    },
    {
      id: 'cf_cg_merge',
      type: 'merge',
      era: 7,
      territoryId: 'raipur_bhilai',
      targetTerritoryId: 'bastar_corridor',
      newOwner: 'chatgpt',
      label: 'RAIL CORRIDOR MERGE',
    },
  ],
};

// 3. Fictional / Universal 3-Nation Tri-Border Preset
export const TRI_REPUBLICS_WORLD_CONFIG: WorldConfig = {
  id: 'tri_republics',
  name: 'Meridian Strait (3 Rival Republics)',
  neighbors: [
    {
      id: 'outer_sea_shelf',
      name: 'OUTER ARCHIPELAGO',
      polygon: [
        [1.9, -4.1],
        [4.1, -3.5],
        [4.4, 0.4],
        [3.9, 3.8],
        [1.8, 3.9],
        [1.6, 1.1],
        [1.55, -1.5],
      ],
    },
  ],
  territories: [
    {
      id: 'north_technate',
      name: 'Azure Technate (ChatGPT)',
      owner: 'chatgpt',
      factionColor: '#3b82f6',
      biomes: ['industrial', 'mountain'],
      elevation: 0.26,
      role: 'Automated fabrication valleys & orbital launch pads',
      polygon: [
        [-2.4, -4.1],
        [1.4, -4.0],
        [1.5, -1.5],
        [-0.4, -1.1],
        [-2.5, -1.8],
      ],
    },
    {
      id: 'emerald_commonwealth',
      name: 'Amber Commonwealth (Claude)',
      owner: 'claude',
      factionColor: '#f59e0b',
      biomes: ['farmland', 'coast'],
      elevation: 0.18,
      role: 'Cooperative river valley & sea-wall farms',
      polygon: [
        [-2.55, -0.3],
        [-0.5, -0.1],
        [1.55, -0.2],
        [1.65, 2.2],
        [-0.6, 2.4],
        [-2.45, 1.5],
      ],
    },
    {
      id: 'crimson_citadel',
      name: 'Crimson Citadel (Grok)',
      owner: 'grok',
      factionColor: '#ef4444',
      biomes: ['coast', 'industrial'],
      elevation: 0.25,
      role: 'Deepwater naval bastion & offshore energy rigs',
      polygon: [
        [-2.2, 2.5],
        [1.4, 2.45],
        [1.55, 4.35],
        [-2.1, 4.25],
      ],
    },
  ],
  neutralZones: [
    {
      id: 'lithium_basin',
      name: 'Central Lithium Basin',
      resourceLabel: 'LITHIUM & WATER',
      contested: true,
      elevation: 0.2,
      role: 'Shared mineral & hydro buffer dividing Technate and Commonwealth',
      polygon: [
        [-2.5, -1.75],
        [-0.4, -1.05],
        [1.52, -1.45],
        [1.54, -0.25],
        [-0.5, -0.15],
        [-2.55, -0.35],
      ],
    },
    {
      id: 'meridian_strait',
      name: 'Meridian Chokepoint',
      resourceLabel: 'DEEPWATER STRAIT',
      contested: true,
      elevation: 0.16,
      role: 'Narrow maritime canal connecting inner valley to open ocean',
      polygon: [
        [-0.55, 1.55],
        [1.6, 1.55],
        [1.58, 2.42],
        [-0.6, 2.42],
      ],
    },
  ],
  chokepoints: [
    { id: 'cp_lithium', name: 'Lithium Basin', pos: [-0.45, -0.85], owner: 'neutral', zoneId: 'lithium_basin' },
    { id: 'cp_strait', name: 'Meridian Canal', pos: [0.55, 1.98], owner: 'neutral', zoneId: 'meridian_strait' },
  ],
  routes: [
    { from: 'north_technate', to: 'crimson_citadel', type: 'air', label: 'Trans-Meridian Stratospheric Air Bridge', activeFromEra: 1, activeToEra: 7 },
    { from: 'emerald_commonwealth', to: 'lithium_basin', type: 'trade', label: 'Hydro & Grain Exchange', activeFromEra: 0, activeToEra: 7 },
    { from: 'crimson_citadel', to: 'meridian_strait', type: 'blockade', label: 'Strait Naval Toll Gate', activeFromEra: 2, activeToEra: 7 },
  ],
  hotspots: [
    {
      id: 'hs_lithium_rush',
      name: 'Lithium Extraction Crisis',
      pos: [-0.45, -0.85],
      era: 2,
      intensity: 0.95,
      type: 'unrest',
      territoryId: 'lithium_basin',
      caption: 'Border clashes over Central Lithium Basin brine reserves',
    },
    {
      id: 'hs_canal_boom',
      name: 'Meridian Free-Port Surge',
      pos: [0.55, 1.98],
      era: 5,
      intensity: 0.9,
      type: 'boom',
      territoryId: 'meridian_strait',
      caption: 'Global freight & automated container cranes open Meridian Canal',
    },
  ],
  conflicts: [
    {
      id: 'cf_tri_bombard',
      type: 'bombardment',
      era: 2,
      territoryId: 'north_technate',
      targetTerritoryId: 'lithium_basin',
      label: 'BASIN SHELLING',
    },
    {
      id: 'cf_tri_secede',
      type: 'secession',
      era: 4,
      territoryId: 'emerald_commonwealth',
      label: 'VALLEY AUTONOMY',
    },
    {
      id: 'cf_tri_merge',
      type: 'merge',
      era: 6,
      territoryId: 'crimson_citadel',
      targetTerritoryId: 'meridian_strait',
      newOwner: 'grok',
      label: 'CANAL ANNEXATION',
    },
  ],
};

// 4. Organic Seeded Fictional Map Generator (perturbs/rotates/scales organic district polygons into 3 unrecognizable nations)
function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function transformOrganicPolygon(
  pts: [number, number][],
  opts: {
    angle: number;
    scaleX: number;
    scaleZ: number;
    offsetX: number;
    offsetZ: number;
    wobbleAmp: number;
    rand: () => number;
  },
): [number, number][] {
  const cos = Math.cos(opts.angle);
  const sin = Math.sin(opts.angle);
  const cx = pts.reduce((a, p) => a + p[0], 0) / Math.max(1, pts.length);
  const cz = pts.reduce((a, p) => a + p[1], 0) / Math.max(1, pts.length);

  return pts.map(([x, z], idx) => {
    const lx = (x - cx) * opts.scaleX;
    const lz = (z - cz) * opts.scaleZ;
    const wobble = (opts.rand() - 0.5) * 2 * opts.wobbleAmp;
    const angleNoise = idx * 1.37;
    const px = lx + Math.cos(angleNoise) * wobble * 0.65;
    const pz = lz + Math.sin(angleNoise) * wobble * 0.65;
    const rx = px * cos - pz * sin;
    const rz = px * sin + pz * cos;
    return [Number((rx + opts.offsetX).toFixed(2)), Number((rz + opts.offsetZ).toFixed(2))];
  });
}

export function generateFictionalWorldConfig(seed = 7429): WorldConfig {
  const rand = seededRand(seed);
  const angle = 0.62 + (rand() - 0.5) * 0.28; // Rotate ~35 deg so regional silhouette is unrecognizable

  // Base organic multi-vertex shapes (non-rectangular district contours)
  const polyA: [number, number][] = [
    [-1.4, -2.9], [-0.2, -3.2], [1.1, -2.5], [1.45, -1.2], [0.85, -0.35],
    [-0.55, -0.55], [-1.75, -1.1], [-2.1, -2.1],
  ];
  const polyB: [number, number][] = [
    [-1.8, -0.4], [-0.45, -0.1], [0.75, -0.25], [1.35, 0.7], [1.1, 1.85],
    [-0.35, 2.1], [-1.6, 1.45], [-2.05, 0.55],
  ];
  const polyC: [number, number][] = [
    [-1.3, 1.8], [0.25, 1.95], [1.55, 2.4], [1.75, 3.65], [0.45, 4.15],
    [-0.95, 3.85], [-1.75, 2.85],
  ];
  const bufferWest: [number, number][] = [
    [-2.55, -0.95], [-1.5, -0.85], [-1.25, 0.15], [-1.7, 1.05], [-2.7, 0.75], [-2.85, -0.15],
  ];
  const bufferEast: [number, number][] = [
    [0.95, 0.2], [2.15, -0.1], [2.45, 1.15], [1.9, 2.05], [0.85, 1.75], [0.65, 0.85],
  ];
  const outerPoly: [number, number][] = [
    [2.35, -3.6], [4.1, -2.9], [4.55, -0.4], [4.25, 2.6], [2.85, 3.9],
    [1.95, 2.85], [2.35, 0.95], [1.95, -1.6],
  ];

  const kalmorPoly = transformOrganicPolygon(polyA, {
    angle, scaleX: 1.04, scaleZ: 0.94, offsetX: -0.55, offsetZ: -2.05, wobbleAmp: 0.22, rand,
  });
  const veyraPoly = transformOrganicPolygon(polyB, {
    angle, scaleX: 0.98, scaleZ: 1.02, offsetX: 0.15, offsetZ: 0.4, wobbleAmp: 0.2, rand,
  });
  const dornakPoly = transformOrganicPolygon(polyC, {
    angle, scaleX: 1.02, scaleZ: 0.96, offsetX: -0.35, offsetZ: 2.55, wobbleAmp: 0.22, rand,
  });
  const siltBufPoly = transformOrganicPolygon(bufferWest, {
    angle, scaleX: 0.92, scaleZ: 0.95, offsetX: -1.65, offsetZ: -0.35, wobbleAmp: 0.16, rand,
  });
  const riftGatePoly = transformOrganicPolygon(bufferEast, {
    angle, scaleX: 0.94, scaleZ: 0.94, offsetX: 1.35, offsetZ: 1.05, wobbleAmp: 0.16, rand,
  });
  const outerReachPoly = transformOrganicPolygon(outerPoly, {
    angle: angle * 0.4, scaleX: 0.95, scaleZ: 1.0, offsetX: 2.75, offsetZ: 0.1, wobbleAmp: 0.2, rand,
  });

  const centroid = (pts: [number, number][]): [number, number] => [
    Number((pts.reduce((a, p) => a + p[0], 0) / pts.length).toFixed(2)),
    Number((pts.reduce((a, p) => a + p[1], 0) / pts.length).toFixed(2)),
  ];

  const cSilt = centroid(siltBufPoly);
  const cRift = centroid(riftGatePoly);
  const cKalmor = centroid(kalmorPoly);
  const cVeyra = centroid(veyraPoly);
  const cDornak = centroid(dornakPoly);

  return {
    id: 'fictional_seed',
    name: 'Fictional Map (Organic Seed)',
    neighbors: [
      {
        id: 'outer_reach',
        name: 'OUTER REACH',
        polygon: outerReachPoly,
      },
    ],
    territories: [
      {
        id: 'kalmor_technate',
        name: 'Kalmor Coalition',
        owner: 'chatgpt',
        factionColor: '#3b82f6',
        biomes: ['industrial', 'mountain'],
        elevation: 0.26,
        role: 'Northern ridge foundries & orbital relay grid',
        polygon: kalmorPoly,
        eraOverrides: {
          0: { owner: 'chatgpt', statusNote: 'Early ridge hydro-plants & rail spurs' },
          3: { owner: 'chatgpt', statusNote: 'Automated alloy works expand south' },
          6: { owner: 'chatgpt', statusNote: 'Fiber & photonics core leads exports' },
        },
      },
      {
        id: 'veyra_commons',
        name: 'Veyra Commons',
        owner: 'claude',
        factionColor: '#f59e0b',
        biomes: ['farmland'],
        elevation: 0.18,
        role: 'Central riverine granaries & terraced basin',
        polygon: veyraPoly,
        eraOverrides: {
          1: { owner: 'claude', statusNote: 'Cooperative grain terraces stabilize food' },
          4: { owner: 'claude', isCrisis: true, statusNote: 'Border shelling disrupts central harvest' },
          7: { owner: 'claude', statusNote: 'Solar-irrigated basin & flood bunds' },
        },
      },
      {
        id: 'dornak_ironhold',
        name: 'Dornak Ironhold',
        owner: 'grok',
        factionColor: '#ef4444',
        biomes: ['coast', 'industrial'],
        elevation: 0.25,
        role: 'Southern deep-harbor bastions & armored drydocks',
        polygon: dornakPoly,
        eraOverrides: {
          2: { owner: 'grok', statusNote: 'Deepwater fortress drydocks commissioned' },
          5: { owner: 'grok', statusNote: 'Offshore energy rigs & armored freighters' },
          7: { owner: 'grok', statusNote: 'High-capacity naval & foundry bastion' },
        },
      },
    ],
    neutralZones: [
      {
        id: 'silt_basin_buffer',
        name: 'Silt-Basin Buffer',
        resourceLabel: 'SHALE & AQUIFER',
        contested: true,
        elevation: 0.2,
        role: 'Contested western shale & freshwater aquifer dividing Coalition & Commons',
        polygon: siltBufPoly,
        eraOverrides: {
          0: { owner: 'neutral', pill: 'NEUTRAL AQUIFER', statusNote: 'Shared watershed under joint patrol' },
          2: { owner: 'neutral', pill: 'CONTESTED SHELLING', isCrisis: true, statusNote: 'Artillery duels erupt across basin rim' },
          5: { owner: 'chatgpt', pill: 'SECURED: KALMOR', statusNote: 'Integrated aquifer & clean grid link' },
        },
      },
      {
        id: 'rift_bridge_gate',
        name: 'Rift-Bridge Gate',
        resourceLabel: 'STRAIT TOLL LOCK',
        contested: true,
        elevation: 0.21,
        role: 'Narrow eastern canyon & deepwater transit chokepoint',
        polygon: riftGatePoly,
        eraOverrides: {
          0: { owner: 'neutral', pill: 'OPEN PASSAGE', statusNote: 'Neutral merchant crossing' },
          3: { owner: 'grok', pill: 'FORTIFIED: DORNAK', fortified: true, blockadeRing: true, statusNote: 'Dornak turrets lock strait tariffs' },
          6: { owner: 'claude', pill: 'WATER TREATY GATE', waterShimmer: true, statusNote: 'Joint river sluices reopen transit' },
        },
      },
    ],
    chokepoints: [
      { id: 'cp_silt_basin', name: 'Aquifer Lock', pos: cSilt, owner: 'neutral', zoneId: 'silt_basin_buffer' },
      { id: 'cp_rift_bridge', name: 'Rift Bridge', pos: cRift, owner: 'neutral', zoneId: 'rift_bridge_gate' },
    ],
    routes: [
      { from: 'kalmor_technate', to: 'silt_basin_buffer', type: 'rail', label: 'Ridge Ore Rail', activeFromEra: 0, activeToEra: 7 },
      { from: 'veyra_commons', to: 'rift_bridge_gate', type: 'trade', label: 'Basin Grain Barge Line', activeFromEra: 1, activeToEra: 7 },
      { from: 'kalmor_technate', to: 'dornak_ironhold', type: 'air', label: 'Coalition–Ironhold Stratospheric Arc', activeFromEra: 3, activeToEra: 7 },
      { from: 'dornak_ironhold', to: 'rift_bridge_gate', type: 'blockade', label: 'Southern Strait Lockdown', activeFromEra: 2, activeToEra: 5 },
    ],
    hotspots: [
      {
        id: 'hs_fic_bombard',
        name: 'Silt-Basin Clash',
        pos: cSilt,
        era: 2,
        intensity: 1.0,
        type: 'unrest',
        territoryId: 'silt_basin_buffer',
        caption: 'Artillery & border clash shakes the Silt-Basin Buffer',
      },
      {
        id: 'hs_fic_rift',
        name: 'Rift-Bridge Surge',
        pos: cRift,
        era: 5,
        intensity: 0.9,
        type: 'boom',
        territoryId: 'rift_bridge_gate',
        caption: 'Automated cranes & sky-lanes connect all three nations',
      },
    ],
    conflicts: [
      {
        id: 'cf_fic_secede',
        type: 'secession',
        era: 1,
        territoryId: 'veyra_commons',
        label: 'UPLAND SECESSION',
      },
      {
        id: 'cf_fic_bombard',
        type: 'bombardment',
        era: 2,
        territoryId: 'kalmor_technate',
        targetTerritoryId: 'silt_basin_buffer',
        label: 'BASIN ARTILLERY',
      },
      {
        id: 'cf_fic_civil',
        type: 'civil_war',
        era: 4,
        territoryId: 'veyra_commons',
        label: 'COMMONS SCHISM',
        casualties: '-11K DISPLACED',
      },
      {
        id: 'cf_fic_merge',
        type: 'merge',
        era: 5,
        territoryId: 'kalmor_technate',
        targetTerritoryId: 'silt_basin_buffer',
        newOwner: 'chatgpt',
        label: 'COALITION MERGE',
      },
      {
        id: 'cf_fic_dornak_pos',
        type: 'bombardment',
        era: 6,
        territoryId: 'dornak_ironhold',
        targetTerritoryId: 'rift_bridge_gate',
        label: 'STRAIT SALVO',
      },
    ],
  };
  void cKalmor;
  void cVeyra;
  void cDornak;
}

export const FICTIONAL_WORLD_CONFIG: WorldConfig = generateFictionalWorldConfig(7429);

export const WORLD_PRESETS: WorldConfig[] = [
  BENGAL_WORLD_CONFIG,
  FICTIONAL_WORLD_CONFIG,
  CHHATTISGARH_WORLD_CONFIG,
  TRI_REPUBLICS_WORLD_CONFIG,
];
