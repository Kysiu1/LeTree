export type AppearancePresetId =
  | 'deep-space'
  | 'misty-forest'
  | 'aurora'
  | 'cherry-night'
  | 'warm-library'
  | 'earth-forest'
  | 'warm-light';

export interface AppearancePreset {
  id: AppearancePresetId;
  accentPrimary: string;
  accentSecondary: string;
  dim: number;
  light: boolean;
  svg: string;
}

function svgBackground(
  base: string,
  middle: string,
  bottom: string,
  ornaments: string,
  top = '#0a1020',
): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080" viewBox="0 0 1920 1080">
    <defs>
      <linearGradient id="sky" x2="0" y2="1"><stop stop-color="${top}"/><stop offset=".52" stop-color="${middle}"/><stop offset="1" stop-color="${bottom}"/></linearGradient>
      <radialGradient id="glow"><stop stop-color="${base}" stop-opacity=".42"/><stop offset="1" stop-color="${base}" stop-opacity="0"/></radialGradient>
      <linearGradient id="mist" x2="0" y2="1"><stop stop-color="#fff" stop-opacity="0"/><stop offset=".58" stop-color="#d9e8dc" stop-opacity=".11"/><stop offset="1" stop-color="#d9e8dc" stop-opacity="0"/></linearGradient>
      <filter id="soft"><feGaussianBlur stdDeviation="30"/></filter>
    </defs>
    <rect width="1920" height="1080" fill="url(#sky)"/>
    <ellipse cx="960" cy="610" rx="840" ry="540" fill="url(#glow)"/>
    ${ornaments}
  </svg>`;
}

const stars = Array.from({ length: 86 }, (_, index) => {
  const x = (index * 197 + 61) % 1920;
  const y = (index * 113 + 27) % 760;
  const radius = index % 11 === 0 ? 2.2 : 0.9 + (index % 4) * 0.25;
  return `<circle cx="${x}" cy="${y}" r="${radius}" fill="#d9f7f2" opacity="${0.18 + (index % 5) * 0.09}"/>`;
}).join('');

const forest = `
  <path d="M0 720 Q250 620 460 744 T900 700 T1370 740 T1920 680 V1080 H0Z" fill="#10261f" opacity=".58"/>
  <path d="M0 850 Q340 710 640 850 T1220 810 T1920 840 V1080 H0Z" fill="#091a16" opacity=".72"/>
  <g fill="#06130f" opacity=".82">
    <path d="M85 910 170 650 255 910Z"/><path d="M205 920 300 600 395 920Z"/>
    <path d="M1450 910 1545 620 1640 910Z"/><path d="M1620 930 1715 580 1810 930Z"/>
  </g>
  <path d="M0 690 Q450 650 900 708 T1920 680 V820 Q1200 780 0 835Z" fill="url(#mist)"/>
  <circle cx="960" cy="710" r="420" fill="none" stroke="#b3d4b8" stroke-opacity=".09" stroke-width="2"/>`;

const aurora = `
  <g fill="none" stroke-linecap="round" opacity=".62" filter="url(#soft)">
    <path d="M-80 420 Q270 170 650 390 T1380 320 T2020 380" stroke="#25d6b1" stroke-width="92"/>
    <path d="M-70 500 Q300 260 670 470 T1400 400 T2010 450" stroke="#5d9dff" stroke-width="58"/>
    <path d="M260 320 Q620 100 980 310 T1690 250" stroke="#b276ee" stroke-width="42"/>
  </g>
  <path d="M0 790 Q340 700 700 805 T1420 770 T1920 800 V1080 H0Z" fill="#081727" opacity=".76"/>
  ${stars}`;

const blossoms = `
  <g fill="none" stroke="#57324f" stroke-width="20" stroke-linecap="round" opacity=".7">
    <path d="M-50 790 Q290 650 410 370 Q470 250 610 170"/><path d="M240 630 Q200 470 80 350"/>
    <path d="M1500 830 Q1580 600 1770 430 Q1850 350 1980 300"/>
  </g>
  <g fill="#f3a5cc" opacity=".72">
    <circle cx="405" cy="390" r="13"/><circle cx="470" cy="300" r="10"/><circle cx="560" cy="220" r="14"/>
    <circle cx="310" cy="480" r="11"/><circle cx="190" cy="420" r="13"/><circle cx="1580" cy="660" r="12"/>
    <circle cx="1690" cy="540" r="15"/><circle cx="1810" cy="470" r="11"/><circle cx="1770" cy="360" r="14"/>
  </g>
  <g fill="#f7cce0" opacity=".78"><circle cx="440" cy="365" r="5"/><circle cx="555" cy="205" r="5"/><circle cx="1685" cy="525" r="5"/><circle cx="1800" cy="455" r="5"/></g>
  ${stars}`;

const library = `
  <path d="M0 190 H1920 V280 H0Z M0 460 H1920 V545 H0Z M0 760 H1920 V840 H0Z" fill="#32251c" opacity=".48"/>
  <g fill="#f7bd66" opacity=".42">
    <rect x="150" y="215" width="190" height="48" rx="5"/><rect x="370" y="205" width="110" height="58" rx="5"/>
    <rect x="1260" y="220" width="145" height="42" rx="5"/><rect x="1450" y="200" width="220" height="62" rx="5"/>
    <rect x="240" y="490" width="140" height="45" rx="5"/><rect x="1580" y="485" width="180" height="48" rx="5"/>
  </g>
  <circle cx="960" cy="530" r="460" fill="url(#glow)"/>
  <path d="M0 900 Q440 800 960 900 T1920 880 V1080 H0Z" fill="#17120f" opacity=".54"/>`;

const earthForest = `
  <circle cx="960" cy="610" r="600" fill="none" stroke="#c3d1a2" stroke-opacity=".10" stroke-width="2"/>
  <circle cx="960" cy="610" r="760" fill="none" stroke="#c3d1a2" stroke-opacity=".06" stroke-width="2"/>
  <path d="M0 780 Q380 660 770 780 T1480 760 T1920 780 V1080 H0Z" fill="#17261d" opacity=".58"/>
  <path d="M0 920 Q520 820 960 920 T1920 900 V1080 H0Z" fill="#101a15" opacity=".72"/>
  <ellipse cx="960" cy="900" rx="560" ry="95" fill="none" stroke="#c7bb76" stroke-opacity=".18" stroke-width="3"/>
  ${stars}`;

const warmLight = `
  <rect width="1920" height="1080" fill="#f3f0e7" opacity=".92"/>
  <g fill="none" stroke="#9eaa98" stroke-opacity=".19">
    <circle cx="960" cy="530" r="370" stroke-width="2"/><circle cx="960" cy="530" r="520" stroke-width="1.5"/>
    <circle cx="960" cy="530" r="690" stroke-width="1"/>
  </g>
  <ellipse cx="960" cy="520" rx="500" ry="400" fill="#b9d8c6" opacity=".20"/>
  <ellipse cx="790" cy="560" rx="310" ry="250" fill="#f3d87c" opacity=".22"/>
  <ellipse cx="1120" cy="540" rx="330" ry="250" fill="#9fcde0" opacity=".20"/>
  <path d="M0 930 Q520 875 960 930 T1920 920 V1080 H0Z" fill="#ddd8cb" opacity=".26"/>`;

export const APPEARANCE_PRESETS: readonly AppearancePreset[] = [
  {
    id: 'deep-space',
    accentPrimary: '#71d7e8',
    accentSecondary: '#b18afa',
    dim: 32,
    light: false,
    svg: svgBackground('#5740a7', '#161832', '#080d19', stars, '#090b1b'),
  },
  {
    id: 'misty-forest',
    accentPrimary: '#83d7b2',
    accentSecondary: '#ddc17b',
    dim: 34,
    light: false,
    svg: svgBackground('#729478', '#1d352b', '#091610', forest, '#10241e'),
  },
  {
    id: 'aurora',
    accentPrimary: '#54e3c3',
    accentSecondary: '#8faeff',
    dim: 28,
    light: false,
    svg: svgBackground('#244c70', '#0b1c2d', '#050b17', aurora, '#0b1828'),
  },
  {
    id: 'cherry-night',
    accentPrimary: '#f1a4c9',
    accentSecondary: '#a998f0',
    dim: 34,
    light: false,
    svg: svgBackground('#85476d', '#24162d', '#100e20', blossoms, '#1b1529'),
  },
  {
    id: 'warm-library',
    accentPrimary: '#f3bd71',
    accentSecondary: '#87c8bd',
    dim: 30,
    light: false,
    svg: svgBackground('#b37943', '#39251d', '#17120f', library, '#241a17'),
  },
  {
    id: 'earth-forest',
    accentPrimary: '#9acb98',
    accentSecondary: '#e5c76f',
    dim: 34,
    light: false,
    svg: svgBackground('#73835c', '#243328', '#101713', earthForest, '#1b291f'),
  },
  {
    id: 'warm-light',
    accentPrimary: '#739e83',
    accentSecondary: '#c49b4d',
    dim: 0,
    light: true,
    svg: svgBackground('#d5c6a2', '#f4f0e7', '#e9e3d6', warmLight, '#f3f0e7'),
  },
];

export function getAppearancePreset(id: AppearancePresetId): AppearancePreset {
  const preset = APPEARANCE_PRESETS.find((item) => item.id === id);
  if (!preset) throw new Error(`Unknown appearance preset: ${id}`);
  return preset;
}

export function isAppearancePresetId(value: unknown): value is AppearancePresetId {
  return typeof value === 'string' && APPEARANCE_PRESETS.some((preset) => preset.id === value);
}

export function getAppearancePresetDataUrl(id: AppearancePresetId): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(getAppearancePreset(id).svg)}`;
}
