import type { ConversationThemeId } from '../types/chat';

export interface ThemePalette {
  id: ConversationThemeId;
  name: string;
  description: string;
  primary: string;
  secondary: string;
  accent: string;
  primaryRgb: string;
  secondaryRgb: string;
  accentRgb: string;
  bgBase: string;
  bgDeep: string;
  userBubbleBg: string;
  userBubbleBorder: string;
  swatchGradient: string;
}

export const CONVERSATION_THEMES: Record<ConversationThemeId, ThemePalette> = {
  'neon-nexus': {
    id: 'neon-nexus',
    name: 'Neon Nexus',
    description: 'Electric blue, violet & cyan',
    primary: '#38BDF8',
    secondary: '#8B5CF6',
    accent: '#22D3EE',
    primaryRgb: '56, 189, 248',
    secondaryRgb: '139, 92, 246',
    accentRgb: '34, 211, 238',
    bgBase: '#050814',
    bgDeep: '#090D22',
    userBubbleBg: 'linear-gradient(135deg, rgba(56, 189, 248, 0.20), rgba(139, 92, 246, 0.22))',
    userBubbleBorder: 'rgba(103, 232, 249, 0.28)',
    swatchGradient: 'linear-gradient(135deg, #38BDF8 0%, #8B5CF6 55%, #22D3EE 100%)',
  },
  'cyber-emerald': {
    id: 'cyber-emerald',
    name: 'Cyber Emerald',
    description: 'Teal, cyan & electric mint',
    primary: '#10B981',
    secondary: '#06B6D4',
    accent: '#34D399',
    primaryRgb: '16, 185, 129',
    secondaryRgb: '6, 182, 212',
    accentRgb: '52, 211, 153',
    bgBase: '#040C10',
    bgDeep: '#071820',
    userBubbleBg: 'linear-gradient(135deg, rgba(16, 185, 129, 0.20), rgba(6, 182, 212, 0.20))',
    userBubbleBorder: 'rgba(52, 211, 153, 0.28)',
    swatchGradient: 'linear-gradient(135deg, #10B981 0%, #06B6D4 55%, #34D399 100%)',
  },
  'aurora-violet': {
    id: 'aurora-violet',
    name: 'Aurora Violet',
    description: 'Plasma violet, indigo & ice blue',
    primary: '#A855F7',
    secondary: '#6366F1',
    accent: '#60A5FA',
    primaryRgb: '168, 85, 247',
    secondaryRgb: '99, 102, 241',
    accentRgb: '96, 165, 250',
    bgBase: '#070514',
    bgDeep: '#120A28',
    userBubbleBg: 'linear-gradient(135deg, rgba(168, 85, 247, 0.22), rgba(99, 102, 241, 0.20))',
    userBubbleBorder: 'rgba(192, 132, 252, 0.28)',
    swatchGradient: 'linear-gradient(135deg, #A855F7 0%, #6366F1 55%, #60A5FA 100%)',
  },
  'solar-obsidian': {
    id: 'solar-obsidian',
    name: 'Solar Horizon',
    description: 'Cobalt, magenta & cyan prism',
    primary: '#3B82F6',
    secondary: '#EC4899',
    accent: '#06B6D4',
    primaryRgb: '59, 130, 246',
    secondaryRgb: '236, 72, 153',
    accentRgb: '6, 182, 212',
    bgBase: '#060712',
    bgDeep: '#150821',
    userBubbleBg: 'linear-gradient(135deg, rgba(59, 130, 246, 0.20), rgba(236, 72, 153, 0.18))',
    userBubbleBorder: 'rgba(244, 114, 182, 0.26)',
    swatchGradient: 'linear-gradient(135deg, #3B82F6 0%, #EC4899 55%, #06B6D4 100%)',
  },
};

export const THEME_LIST: ThemePalette[] = Object.values(CONVERSATION_THEMES);

export function getThemePalette(id: ConversationThemeId): ThemePalette {
  return CONVERSATION_THEMES[id] ?? CONVERSATION_THEMES['neon-nexus'];
}
