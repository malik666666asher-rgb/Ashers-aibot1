export type BackgroundSceneKind =
  | 'crystal'
  | 'liquid'
  | 'galaxy'
  | 'grid'
  | 'cubes'
  | 'aurora'
  | 'lattice'
  | 'prism'
  | 'ocean'
  | 'rain'
  | 'rings'
  | 'bioglass'
  | 'horizon'
  | 'frost'
  | 'tunnel'
  | 'eclipse';

export interface BackgroundScene {
  id: string;
  name: string;
  subtitle: string;
  kind: BackgroundSceneKind;
  bgStart: string;
  bgMid: string;
  bgEnd: string;
  primaryRgb: string;
  secondaryRgb: string;
  accentRgb: string;
  previewGradient: string;
}

export const BACKGROUND_SCENES: BackgroundScene[] = [
  {
    id: 'crystal-cathedral',
    name: 'Crystal Cathedral',
    subtitle: 'Faceted 3D prism spires & ice refraction',
    kind: 'crystal',
    bgStart: '#040814',
    bgMid: '#0a1632',
    bgEnd: '#050918',
    primaryRgb: '56, 189, 248',
    secondaryRgb: '167, 139, 250',
    accentRgb: '165, 243, 252',
    previewGradient: 'linear-gradient(135deg, #040814 0%, #0e2e5c 45%, #4c1d95 85%, #22d3ee 100%)',
  },
  {
    id: 'liquid-glass',
    name: 'Liquid Glass',
    subtitle: 'Caustic fluid ripples & translucent spheres',
    kind: 'liquid',
    bgStart: '#040c18',
    bgMid: '#071b30',
    bgEnd: '#060a1c',
    primaryRgb: '34, 211, 238',
    secondaryRgb: '59, 130, 246',
    accentRgb: '196, 181, 253',
    previewGradient: 'linear-gradient(135deg, #04101f 0%, #0c4a6e 50%, #22d3ee 100%)',
  },
  {
    id: 'neon-galaxy',
    name: 'Neon Galaxy',
    subtitle: 'Spiral starfield & volumetric nebula arms',
    kind: 'galaxy',
    bgStart: '#050312',
    bgMid: '#12082a',
    bgEnd: '#060618',
    primaryRgb: '168, 85, 247',
    secondaryRgb: '56, 189, 248',
    accentRgb: '244, 114, 182',
    previewGradient: 'linear-gradient(135deg, #050312 0%, #3b0764 48%, #2563eb 100%)',
  },
  {
    id: 'holo-grid',
    name: 'Holographic Grid',
    subtitle: 'Infinite perspective mesh & scan horizons',
    kind: 'grid',
    bgStart: '#030816',
    bgMid: '#07142e',
    bgEnd: '#040914',
    primaryRgb: '34, 211, 238',
    secondaryRgb: '99, 102, 241',
    accentRgb: '52, 211, 153',
    previewGradient: 'linear-gradient(180deg, #030816 0%, #1e1b4b 55%, #0891b2 100%)',
  },
  {
    id: 'floating-cubes',
    name: 'Floating Cubes',
    subtitle: 'Projected 3D frosted glass cubes in orbit',
    kind: 'cubes',
    bgStart: '#060916',
    bgMid: '#0f1633',
    bgEnd: '#050712',
    primaryRgb: '96, 165, 250',
    secondaryRgb: '139, 92, 246',
    accentRgb: '103, 232, 249',
    previewGradient: 'linear-gradient(135deg, #060916 0%, #1e3a8a 52%, #7c3aed 100%)',
  },
  {
    id: 'aurora-ribbons',
    name: 'Aurora Ribbons',
    subtitle: 'Sweeping northern glass light curtains',
    kind: 'aurora',
    bgStart: '#030a12',
    bgMid: '#071f28',
    bgEnd: '#080b1f',
    primaryRgb: '52, 211, 153',
    secondaryRgb: '56, 189, 248',
    accentRgb: '167, 139, 250',
    previewGradient: 'linear-gradient(135deg, #031317 0%, #065f46 42%, #0ea5e9 75%, #8b5cf6 100%)',
  },
  {
    id: 'quantum-lattice',
    name: 'Quantum Lattice',
    subtitle: 'Drifting neural filaments in deep space',
    kind: 'lattice',
    bgStart: '#050714',
    bgMid: '#0b1026',
    bgEnd: '#040612',
    primaryRgb: '56, 189, 248',
    secondaryRgb: '129, 140, 248',
    accentRgb: '45, 212, 191',
    previewGradient: 'linear-gradient(135deg, #050714 0%, #1d4ed8 55%, #14b8a6 100%)',
  },
  {
    id: 'obsidian-prism',
    name: 'Obsidian Prism',
    subtitle: 'Dark geometric glass shards & light flares',
    kind: 'prism',
    bgStart: '#05050d',
    bgMid: '#120b22',
    bgEnd: '#070812',
    primaryRgb: '192, 132, 252',
    secondaryRgb: '236, 72, 153',
    accentRgb: '56, 189, 248',
    previewGradient: 'linear-gradient(135deg, #07050f 0%, #581c87 48%, #be185d 85%, #38bdf8 100%)',
  },
  {
    id: 'plasma-ocean',
    name: 'Plasma Ocean',
    subtitle: 'Layered harmonic energy wave horizons',
    kind: 'ocean',
    bgStart: '#030816',
    bgMid: '#0a183b',
    bgEnd: '#040613',
    primaryRgb: '59, 130, 246',
    secondaryRgb: '14, 165, 233',
    accentRgb: '192, 132, 252',
    previewGradient: 'linear-gradient(180deg, #050718 0%, #1e40af 58%, #06b6d4 100%)',
  },
  {
    id: 'glass-rain',
    name: 'Glass Rain',
    subtitle: 'Translucent bokeh streaks & sky reflections',
    kind: 'rain',
    bgStart: '#040914',
    bgMid: '#0b192c',
    bgEnd: '#040710',
    primaryRgb: '103, 232, 249',
    secondaryRgb: '96, 165, 250',
    accentRgb: '129, 140, 248',
    previewGradient: 'linear-gradient(155deg, #040914 0%, #0e7490 55%, #312e81 100%)',
  },
  {
    id: 'stellar-rings',
    name: 'Stellar Rings',
    subtitle: 'Rotating orbital glass halos & dust',
    kind: 'rings',
    bgStart: '#060616',
    bgMid: '#131030',
    bgEnd: '#050612',
    primaryRgb: '129, 140, 248',
    secondaryRgb: '34, 211, 238',
    accentRgb: '216, 180, 254',
    previewGradient: 'linear-gradient(135deg, #060616 0%, #3730a3 55%, #22d3ee 100%)',
  },
  {
    id: 'emerald-bioglass',
    name: 'Emerald Bioglass',
    subtitle: 'Organic glowing cells & deep sea glass',
    kind: 'bioglass',
    bgStart: '#030d10',
    bgMid: '#062024',
    bgEnd: '#040a12',
    primaryRgb: '16, 185, 129',
    secondaryRgb: '6, 182, 212',
    accentRgb: '110, 231, 183',
    previewGradient: 'linear-gradient(135deg, #030d10 0%, #047857 52%, #0891b2 100%)',
  },
  {
    id: 'amber-horizon',
    name: 'Amber Horizon',
    subtitle: 'Warm gold refraction & dusk indigo waves',
    kind: 'horizon',
    bgStart: '#0a0714',
    bgMid: '#241326',
    bgEnd: '#090918',
    primaryRgb: '251, 191, 36',
    secondaryRgb: '244, 114, 182',
    accentRgb: '96, 165, 250',
    previewGradient: 'linear-gradient(135deg, #0f0a1d 0%, #831843 52%, #d97706 100%)',
  },
  {
    id: 'frost-mirror',
    name: 'Frost Mirror',
    subtitle: 'Glacial silver crystal planes & soft arcs',
    kind: 'frost',
    bgStart: '#050b16',
    bgMid: '#122136',
    bgEnd: '#070e1c',
    primaryRgb: '186, 230, 253',
    secondaryRgb: '125, 211, 252',
    accentRgb: '224, 242, 254',
    previewGradient: 'linear-gradient(135deg, #050b16 0%, #1e3a5f 55%, #7dd3fc 100%)',
  },
  {
    id: 'wormhole-tunnel',
    name: 'Wormhole Tunnel',
    subtitle: 'Depth-projected warp rings in motion',
    kind: 'tunnel',
    bgStart: '#040412',
    bgMid: '#100c2d',
    bgEnd: '#050616',
    primaryRgb: '56, 189, 248',
    secondaryRgb: '168, 85, 247',
    accentRgb: '34, 211, 238',
    previewGradient: 'radial-gradient(circle at center, #22d3ee 0%, #6d28d9 42%, #040412 100%)',
  },
  {
    id: 'solar-eclipse',
    name: 'Solar Eclipse',
    subtitle: 'Dark corona glass sphere & rim embers',
    kind: 'eclipse',
    bgStart: '#05050c',
    bgMid: '#140e24',
    bgEnd: '#080614',
    primaryRgb: '251, 146, 60',
    secondaryRgb: '139, 92, 246',
    accentRgb: '253, 224, 71',
    previewGradient: 'radial-gradient(circle at 60% 42%, #fb923c 0%, #4c1d95 45%, #05050c 85%)',
  },
];

export function getBackgroundById(id: string | undefined): BackgroundScene {
  return BACKGROUND_SCENES.find((b) => b.id === id) ?? BACKGROUND_SCENES[0];
}

export function getNextBackground(currentId: string): BackgroundScene {
  const idx = BACKGROUND_SCENES.findIndex((b) => b.id === currentId);
  return BACKGROUND_SCENES[(idx + 1) % BACKGROUND_SCENES.length];
}

export function getPrevBackground(currentId: string): BackgroundScene {
  const idx = BACKGROUND_SCENES.findIndex((b) => b.id === currentId);
  const safe = idx <= 0 ? BACKGROUND_SCENES.length - 1 : idx - 1;
  return BACKGROUND_SCENES[safe];
}

export function getRandomBackground(currentId: string): BackgroundScene {
  if (BACKGROUND_SCENES.length <= 1) return BACKGROUND_SCENES[0];
  const candidates = BACKGROUND_SCENES.filter((b) => b.id !== currentId);
  return candidates[Math.floor(Math.random() * candidates.length)];
}
