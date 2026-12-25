import { RegionFrontierBorder, RegionMountainPeak } from '../regions/types';

// Project real-world India (lon ~68..97.4E, lat ~8..36.5N) cleanly into the
// same compact diorama slab bounds (~[-2.1..2.1] X by [-2.75..2.75] Z) so 4 slabs
// sit side-by-side in 16:9 with zero clipping.
export function indiaLonLatToXZ(lon: number, lat: number): [number, number] {
  const x = (lon - 80.5) * 0.148;
  const z = -(lat - 21.8) * 0.185;
  return [Number(x.toFixed(3)), Number(z.toFixed(3))];
}

// Stylized low-poly India landmass polygon: peninsula + Kashmir/Himalayan crown + Northeast arm
const INDIA_LON_LAT: [number, number][] = [
  [74.2, 36.8], // Gilgit-Karakoram NW
  [77.8, 35.6], // Ladakh N
  [79.2, 33.4], // Aksai Chin / Himachal
  [80.2, 30.8], // Uttarakhand N
  [81.2, 28.4], // UP / Nepal border W
  [85.2, 27.5], // Bihar / Nepal border E
  [88.2, 27.7], // Sikkim
  [89.4, 26.8], // Siliguri / Bhutan S
  [91.8, 27.6], // Arunachal W
  [96.6, 28.4], // Arunachal E
  [95.4, 26.4], // Nagaland / Manipur
  [93.1, 22.8], // Mizoram S
  [91.6, 24.4], // Tripura / Meghalaya
  [89.8, 25.4], // Assam S
  [88.9, 22.0], // Sundarbans W Bengal
  [86.9, 21.2], // Odisha N coast
  [85.2, 19.6], // Chilika / Puri
  [83.3, 17.7], // Visakhapatnam
  [81.1, 15.8], // Krishna Delta
  [80.25, 13.08], // Chennai
  [79.8, 10.6], // Nagapattinam
  [77.55, 8.08], // Kanyakumari tip
  [76.25, 9.95], // Kochi
  [74.85, 12.9], // Mangaluru
  [73.85, 15.4], // Goa
  [72.85, 19.08], // Mumbai
  [72.7, 21.2], // Surat
  [72.1, 21.6], // Gulf of Khambhat
  [70.3, 20.8], // Diu / Saurashtra S
  [68.9, 22.3], // Dwarka
  [70.1, 23.0], // Kandla
  [68.3, 23.65], // Sir Creek / Kutch W
  [71.1, 24.6], // Gujarat N
  [70.0, 26.8], // Jaisalmer W
  [72.8, 28.4], // Bikaner
  [74.1, 30.8], // Punjab Ferozepur
  [74.8, 32.5], // Jammu
  [73.8, 34.4], // Kashmir W
];

export const INDIA_PRIMARY_XZ: [number, number][] = INDIA_LON_LAT.map(([lon, lat]) =>
  indiaLonLatToXZ(lon, lat),
);

// Subtle stylized neighboring backdrop polygon (Sri Lanka + Himalaya Tibetan plateau shelf)
export const SRI_LANKA_XZ: [number, number][] = [
  [79.9, 9.6],
  [81.2, 8.5],
  [81.8, 7.1],
  [80.6, 5.95],
  [79.75, 7.2],
].map(([lon, lat]) => indiaLonLatToXZ(lon, lat));

// Major River Spline (Ganga–Yamuna curving from Uttarakhand -> Delhi -> Prayagraj -> Kolkata estuary)
export const INDIA_RIVER_POINTS_XZ: [number, number][] = [
  [78.2, 30.1], // Haridwar / Rishikesh
  [77.22, 28.61], // Delhi Yamuna
  [79.9, 26.45], // Kanpur
  [81.85, 25.43], // Prayagraj confluence
  [85.14, 25.61], // Patna
  [88.1, 24.75], // Farakka
  [88.36, 22.57], // Kolkata Hooghly
  [88.45, 21.65], // Bay of Bengal mouth
].map(([lon, lat]) => indiaLonLatToXZ(lon, lat));

// Key India metro & landmark coordinates projected cleanly onto the slab
export const INDIA_LANDMARKS = {
  delhi: indiaLonLatToXZ(77.22, 28.61),
  mumbai: indiaLonLatToXZ(72.88, 19.07),
  kolkata: indiaLonLatToXZ(88.36, 22.57),
  bengaluru: indiaLonLatToXZ(77.59, 12.97),
  chennai: indiaLonLatToXZ(80.27, 13.08),
  kanpur: indiaLonLatToXZ(80.33, 26.45),
  hyderabad: indiaLonLatToXZ(78.48, 17.38),
  ahmedabad: indiaLonLatToXZ(72.57, 23.02),
  leh: indiaLonLatToXZ(77.58, 34.15),
  amritsar: indiaLonLatToXZ(74.87, 31.63),
  guwahati: indiaLonLatToXZ(91.74, 26.14),
};

// Full Northern & Northeast Himalayan mountain ridge
export const INDIA_HIMALAYA_PEAKS: RegionMountainPeak[] = [
  { lon: 74.6, lat: 35.8, r: 0.2, h: 0.46 },
  { lon: 76.2, lat: 35.0, r: 0.23, h: 0.56 },
  { lon: 77.6, lat: 34.3, r: 0.24, h: 0.58 },
  { lon: 78.9, lat: 32.2, r: 0.22, h: 0.48 },
  { lon: 80.1, lat: 30.6, r: 0.22, h: 0.5 },
  { lon: 83.2, lat: 28.8, r: 0.21, h: 0.46 },
  { lon: 86.8, lat: 28.1, r: 0.23, h: 0.54 },
  { lon: 88.4, lat: 27.7, r: 0.21, h: 0.5 },
  { lon: 91.6, lat: 27.7, r: 0.2, h: 0.42 },
  { lon: 94.4, lat: 28.1, r: 0.22, h: 0.48 },
  { lon: 96.1, lat: 28.2, r: 0.19, h: 0.41 },
].map(({ lon, lat, r, h }) => {
  const [x, z] = indiaLonLatToXZ(lon, lat);
  return { x, z, r, h };
});

// Western coast / Rajasthan border polyline fallback
export const INDIA_WESTERN_FRONTIER_XZ: [number, number][] = [
  [68.45, 23.7],
  [70.1, 26.7],
  [72.8, 28.4],
  [74.2, 30.9],
  [74.8, 32.6],
  [73.9, 34.5],
].map(([lon, lat]) => indiaLonLatToXZ(lon, lat));

// Interactive Pakistan & China frontier borders (status evolves by era 0..7)
export const INDIA_FRONTIER_BORDERS: RegionFrontierBorder[] = [
  {
    id: 'pakistanBorder',
    label: 'Western / LoC Border',
    pointsXZ: [
      [68.45, 23.7], // Kutch
      [70.1, 26.7], // Thar
      [72.85, 28.4], // Bikaner sector
      [74.2, 30.9], // Punjab Wagah
      [74.8, 32.6], // Jammu
      [73.9, 34.5], // Kashmir LoC
      [74.4, 36.4], // Siachen W
    ].map(([lon, lat]) => indiaLonLatToXZ(lon, lat)),
    // 1950–59 tension -> 1965 conflict -> 1971 conflict -> 1980s tension -> 1999 Kargil conflict -> 2000s/2010s tension -> 2020s guarded normal/tension
    statusByEra: ['tension', 'conflict', 'conflict', 'tension', 'conflict', 'tension', 'tension', 'normal'],
  },
  {
    id: 'chinaBorder',
    label: 'Himalayan / LAC Border',
    pointsXZ: [
      [76.4, 35.6], // Karakoram
      [78.2, 34.6], // Ladakh / Pangong
      [79.2, 33.1], // Demchok
      [80.2, 30.8], // Uttarakhand LAC
      [88.2, 27.8], // Sikkim Nathu La
      [91.8, 27.7], // Tawang
      [95.6, 28.5], // Arunachal LAC
    ].map(([lon, lat]) => indiaLonLatToXZ(lon, lat)),
    // 1950s normal -> 1962 War conflict -> 1970s tension -> 1980–2009 normal -> 2010s tension (Doklam) -> 2020s LAC conflict/standoff
    statusByEra: ['normal', 'conflict', 'tension', 'normal', 'normal', 'normal', 'tension', 'conflict'],
  },
];
