export type ChatRole = 'user' | 'assistant';

export type ChatReplyMode = 'gemini' | 'builtin' | 'safety';

export interface ChatHistoryMessage {
  role: ChatRole;
  content: string;
}

export interface ChatRecommendedLink {
  label: string;
  href: string;
  description: string;
}

export interface ChatReplyDTO {
  message: string;
  mode: ChatReplyMode;
  recommendedLinks: ChatRecommendedLink[];
  suggestions: string[];
}

export interface SiteKnowledgeSnapshot {
  programs: Array<{
    title: string;
    beneficiaryGroup: string;
    summary: string;
    targetAudience: string;
  }>;
  events: Array<{
    title: string;
    category: string;
    startsAt: string;
    location: string;
    priceLabel: string;
    remainingSeats: number;
    maxCapacity: number;
    isFull: boolean;
  }>;
  projects: Array<{
    title: string;
    status: string;
    beneficiary: string;
    location: string;
    summary: string;
  }>;
  resources: Array<{
    title: string;
    type: string;
    tag: string;
    summary: string;
  }>;
  aboutSummary: string;
  teamMembers: Array<{
    name: string;
    role: string;
  }>;
}

export const STARTER_PROMPTS: readonly string[] = [
  'Which programs do you offer for kids and families?',
  'What upcoming events still have open spots?',
  'Guide me through a 1-minute calming breathing exercise',
  'How can our workplace partner with LetzBeWell?',
  'What free educational resources do you have?',
  'Tell me about LetzBeWell and your team in Luxembourg',
] as const;

export const LUXEMBOURG_HELPLINES = [
  {
    name: 'SOS Détresse Luxembourg',
    number: '45 45 45',
    detail: 'Confidential emotional support (LU, FR, DE, EN)',
  },
  {
    name: 'Kanner-Jugendtelefon (KJT)',
    number: '116 111',
    detail: 'Free support for children, teens & parents',
  },
  {
    name: 'Emergency Services (Luxembourg)',
    number: '112',
    detail: 'Immediate 24/7 emergency assistance',
  },
] as const;
