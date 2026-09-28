/**
 * Dynamic Weather & Time of Day System for Porco Rosso Adriatic Flight
 */

export type WeatherType = 'sunset' | 'clearDay' | 'denseFog' | 'twilightNight';

export interface WeatherPreset {
  id: WeatherType;
  name: string;
  subName: string;
  skyColor: number;
  fogDensity: number;
  sunColor: number;
  sunIntensity: number;
  sunPosition: [number, number, number];
  seaColor: number;
  seaRoughness: number;
  seaMetalness: number;
  cloudsColor: number;
  cloudsOpacity: number;
  particleColor: number;
  badgeClass: string;
  description: string;
}

export const WEATHER_PRESETS: Record<WeatherType, WeatherPreset> = {
  sunset: {
    id: 'sunset',
    name: '黃昏落霞',
    subName: '經典亞德里海',
    skyColor: 0xff8c52,
    fogDensity: 0.02,
    sunColor: 0xffeedd,
    sunIntensity: 1.45,
    sunPosition: [15, 12, 16],
    seaColor: 0x163f60,
    seaRoughness: 0.18,
    seaMetalness: 0.42,
    cloudsColor: 0xffd3b0,
    cloudsOpacity: 0.45,
    particleColor: 0xffe066,
    badgeClass: 'text-amber-300 border-amber-500/40 bg-amber-950/40',
    description: '夕陽將亞德里海染成醉人的橙紅熔金，能見度良好。',
  },
  clearDay: {
    id: 'clearDay',
    name: '地中海晴空',
    subName: '萬里碧藍',
    skyColor: 0x64b5f6,
    fogDensity: 0.012,
    sunColor: 0xffffff,
    sunIntensity: 1.6,
    sunPosition: [10, 18, 14],
    seaColor: 0x006699,
    seaRoughness: 0.12,
    seaMetalness: 0.5,
    cloudsColor: 0xffffff,
    cloudsOpacity: 0.6,
    particleColor: 0xffffff,
    badgeClass: 'text-sky-300 border-sky-500/40 bg-sky-950/40',
    description: '晴空萬里，陽光直射碧藍海面，微風徐徐，視野極度遼闊。',
  },
  denseFog: {
    id: 'denseFog',
    name: '峽谷濃霧',
    subName: '神秘朦朧',
    skyColor: 0xd4a373,
    fogDensity: 0.038,
    sunColor: 0xffd166,
    sunIntensity: 0.95,
    sunPosition: [8, 8, 12],
    seaColor: 0x2b4141,
    seaRoughness: 0.35,
    seaMetalness: 0.25,
    cloudsColor: 0xddb892,
    cloudsOpacity: 0.75,
    particleColor: 0xfefae0,
    badgeClass: 'text-stone-300 border-stone-500/40 bg-stone-950/40',
    description: '濃烈水氣籠罩海峽，礁石於霧氣中若隱若現，考驗飛行員反應！',
  },
  twilightNight: {
    id: 'twilightNight',
    name: '星夜深藍',
    subName: '孤高夜航',
    skyColor: 0x1b263b,
    fogDensity: 0.022,
    sunColor: 0x90e0ef, // Moon light
    sunIntensity: 0.8,
    sunPosition: [18, 14, 15],
    seaColor: 0x0d1b2a,
    seaRoughness: 0.22,
    seaMetalness: 0.6,
    cloudsColor: 0x415a77,
    cloudsOpacity: 0.4,
    particleColor: 0x00f5d4,
    badgeClass: 'text-indigo-300 border-indigo-500/40 bg-indigo-950/40',
    description: '夜幕低垂，明月照映平靜海面，紅色飛行艇如幽靈般劃破寂靜。',
  },
};

export const WEATHER_CYCLE: WeatherType[] = ['sunset', 'clearDay', 'denseFog', 'twilightNight'];
