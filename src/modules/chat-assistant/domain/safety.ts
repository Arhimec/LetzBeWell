import { LUXEMBOURG_HELPLINES, type ChatReplyDTO } from './entities';

const CRISIS_PATTERNS: RegExp[] = [
  /\b(kill myself|killing myself|end my life|take my own life|want to die|wish i were dead)\b/i,
  /\b(suicid(e|al)|self[- ]?harm|cut(ting)? myself|hurt(ing)? myself|overdos(e|ing))\b/i,
  /\b(no reason to live|can'?t go on living|better off dead)\b/i,
  /\b(immediate danger|someone is hurting me|domestic violence emergency|child abuse right now)\b/i,
];

export function detectCrisisSupportNeeded(message: string): boolean {
  const normalized = message.trim();
  if (!normalized) return false;
  return CRISIS_PATTERNS.some((pattern) => pattern.test(normalized));
}

export function buildCrisisSupportReply(): ChatReplyDTO {
  const helplineLines = LUXEMBOURG_HELPLINES.map(
    (h) => `• **${h.name}**: Call **${h.number}** (${h.detail})`
  ).join('\n');

  return {
    mode: 'safety',
    message: [
      "I hear that you may be going through a very difficult moment, and I want you to have immediate, real human support right away.",
      "LetzBeWell's assistant is an educational guide and cannot provide crisis or medical care, so please reach out to someone who can support you right now:",
      helplineLines,
      "If you are outside Luxembourg, please contact your local emergency number or a trusted person nearby. You don't have to carry this alone.",
    ].join('\n\n'),
    recommendedLinks: [
      {
        label: 'Contact LetzBeWell Team',
        href: '/contact',
        description: 'Reach our nonprofit team for non-urgent educational questions',
      },
      {
        label: 'Educational Resources',
        href: '/resources',
        description: 'Practical emotional wellbeing guides for families and educators',
      },
    ],
    suggestions: [
      'Guide me through a gentle grounding exercise',
      'Show parent and caregiver support resources',
    ],
  };
}
