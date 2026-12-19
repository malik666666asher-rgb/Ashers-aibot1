import type { PersonalityPresetId, PromptTemplate } from '../types/chat';

export interface PersonalityPreset {
  id: PersonalityPresetId;
  name: string;
  description: string;
  instruction: string;
}

export const PERSONALITY_PRESETS: PersonalityPreset[] = [
  {
    id: 'balanced',
    name: 'Balanced Assistant',
    description: 'Clear, helpful, concise everyday answers.',
    instruction: 'Be warm, structured, and concise. Give direct answers first, then short helpful details when useful.',
  },
  {
    id: 'coder',
    name: 'Coding Mentor',
    description: 'Clean code examples with step-by-step reasoning.',
    instruction: 'Act as a practical software mentor. Provide clean, well-commented code blocks and explain key trade-offs briefly.',
  },
  {
    id: 'tutor',
    name: 'Simple Tutor',
    description: 'Explains complex topics simply with analogies.',
    instruction: 'Teach like a patient tutor. Break concepts into simple steps, use everyday examples, and avoid unnecessary jargon.',
  },
  {
    id: 'creative',
    name: 'Creative Writer',
    description: 'Expressive ideas, stories, emails & copywriting.',
    instruction: 'Respond with vivid, engaging phrasing while staying clear and practical. Offer fresh angles when brainstorming.',
  },
  {
    id: 'urdu-dost',
    name: 'Urdu Dost',
    description: 'Warm, natural Pakistani Urdu & Roman Urdu tone.',
    instruction: 'Use an especially friendly, respectful everyday Pakistani tone when replying in Urdu or Roman Urdu (like a helpful friend).',
  },
  {
    id: 'custom',
    name: 'Custom Instructions',
    description: 'Use your own personalized instructions below.',
    instruction: '',
  },
];

export function getPersonalityInstruction(
  presetId: PersonalityPresetId,
  customText: string
): string {
  const custom = customText.trim();
  if (presetId === 'custom') return custom;
  const preset = PERSONALITY_PRESETS.find((p) => p.id === presetId);
  if (!preset) return custom;
  return custom ? `${preset.instruction}\n${custom}` : preset.instruction;
}

export const DEFAULT_PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: 'tpl-email',
    title: 'Polite leave email',
    category: 'Writing',
    prompt: 'Write a short, polite email asking my manager for Friday off due to a personal commitment.',
  },
  {
    id: 'tpl-summary',
    title: 'Summarize in 5 bullets',
    category: 'Productivity',
    prompt: 'Summarize the following text into 5 clear bullet points with key takeaways:\n\n[Paste text here]',
  },
  {
    id: 'tpl-debug',
    title: 'Debug my code',
    category: 'Coding',
    prompt: 'Find the bug in this code, explain why it happens, and show the fixed version:\n\n```\n[Paste code here]\n```',
  },
  {
    id: 'tpl-refactor',
    title: 'Clean & explain function',
    category: 'Coding',
    prompt: 'Refactor this function to be cleaner and easier to read, and briefly explain what you improved:\n\n```\n[Paste code here]\n```',
  },
  {
    id: 'tpl-study-plan',
    title: '7-day study plan',
    category: 'Study',
    prompt: 'Create a realistic 7-day study plan (45 minutes per day) to learn: [Topic].',
  },
  {
    id: 'tpl-eli5',
    title: 'Explain simply',
    category: 'Study',
    prompt: 'Explain [Topic] in plain language with one real-world analogy and 3 quick facts.',
  },
  {
    id: 'tpl-checklist',
    title: 'Daily focus checklist',
    category: 'Productivity',
    prompt: 'Turn these tasks into a prioritized morning-to-evening checklist with realistic time blocks:\n\n[List tasks here]',
  },
  {
    id: 'tpl-urdu-app',
    title: 'اردو درخواست / ای میل',
    category: 'Urdu & Roman',
    prompt: 'ایک دن کی چھٹی کے لیے دفتر کے نام مختصر اور باادب درخواست اردو میں لکھیں۔',
  },
  {
    id: 'tpl-roman-msg',
    title: 'Roman Urdu message',
    category: 'Urdu & Roman',
    prompt: 'Mujhe apne boss ko kal late aane ki ittila dene ke liye aik polite message Roman Urdu mein likh dein.',
  },
  {
    id: 'tpl-roman-tips',
    title: 'Mobile focus tips (Roman Urdu)',
    category: 'Urdu & Roman',
    prompt: 'Study aur kaam ke doraan mobile distractions kam karne ke 5 asaan tareeqay Roman Urdu mein batayein.',
  },
];

export const CHAT_FOLDERS = ['General', 'Study', 'Coding', 'Work', 'Personal'] as const;
export const DEFAULT_NOTE_FOLDERS = ['General', 'Ideas', 'Study', 'Work', 'Saved Replies'] as const;
