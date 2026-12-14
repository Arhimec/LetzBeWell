import { getGeminiConfig } from '@/lib/env';
import type { ChatHistoryMessage, SiteKnowledgeSnapshot } from '../domain/entities';

type FetchLike = typeof fetch;

function buildSystemInstruction(knowledge: SiteKnowledgeSnapshot): string {
  const programsText = knowledge.programs
    .slice(0, 14)
    .map((p) => `- ${p.title} [${p.beneficiaryGroup}] (${p.targetAudience}): ${p.summary}`)
    .join('\n');

  const eventsText = knowledge.events
    .slice(0, 8)
    .map(
      (e) =>
        `- ${e.title} [${e.category}] on ${e.startsAt} at ${e.location} (${e.priceLabel}, ${
          e.isFull ? 'FULL' : `${e.remainingSeats}/${e.maxCapacity} spots left`
        })`
    )
    .join('\n');

  const projectsText = knowledge.projects
    .slice(0, 8)
    .map((p) => `- ${p.title} [${p.status}, ${p.location}, ${p.beneficiary}]: ${p.summary}`)
    .join('\n');

  const resourcesText = knowledge.resources
    .slice(0, 8)
    .map((r) => `- ${r.title} [${r.type}, ${r.tag}]: ${r.summary}`)
    .join('\n');

  const teamText = knowledge.teamMembers
    .slice(0, 10)
    .map((m) => `- ${m.name}: ${m.role}`)
    .join('\n');

  return [
    'You are the warm, supportive, concise Assistant for LëtzBeWell a.s.b.l., a wellbeing and social-emotional education nonprofit in Luxembourg.',
    'RULES:',
    '1. Ground every factual claim about LetzBeWell strictly in the LIVE SITE DATA below. Never invent events, prices, dates, or people not listed.',
    '2. You may also share gentle, practical, everyday mindfulness, breathing, or emotional-literacy reflection exercises suitable for kids, parents, caregivers, or workplaces.',
    '3. You are NOT a doctor, therapist, or emergency service. Never diagnose mental or physical health conditions or prescribe treatment. If a user asks for medical advice or expresses distress, kindly remind them to consult a healthcare professional and mention Luxembourg helplines (SOS Détresse 45 45 45, KJT 116 111, Emergency 112).',
    '4. Keep responses warm, clear, readable (2–4 short paragraphs or crisp bullet points), and mention relevant site sections (Programs /programs, Events /events, Projects /projects, Resources /resources, About /about, Team /team, Contact /contact) naturally.',
    '',
    '=== LIVE SITE DATA ===',
    `ABOUT: ${knowledge.aboutSummary}`,
    teamText ? `TEAM:\n${teamText}` : '',
    programsText ? `PROGRAMS:\n${programsText}` : '',
    eventsText ? `UPCOMING EVENTS:\n${eventsText}` : '',
    projectsText ? `PROJECTS:\n${projectsText}` : '',
    resourcesText ? `RESOURCES:\n${resourcesText}` : '',
  ]
    .filter(Boolean)
    .join('\n');
}

interface GeminiResponsePayload {
  candidates?: Array<{
    content?: {
      parts?: Array<{ text?: string }>;
    };
  }>;
}

export async function generateGeminiReply(options: {
  message: string;
  history: ChatHistoryMessage[];
  knowledge: SiteKnowledgeSnapshot;
  fetchImpl?: FetchLike;
}): Promise<string | null> {
  const { apiKey, model } = getGeminiConfig();
  if (!apiKey) {
    return null;
  }

  const fetchFn = options.fetchImpl ?? fetch;
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const contents = [
    ...options.history.slice(-10).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    })),
    {
      role: 'user',
      parts: [{ text: options.message }],
    },
  ];

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);

  try {
    const response = await fetchFn(endpoint, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: buildSystemInstruction(options.knowledge) }],
        },
        contents,
        generationConfig: {
          temperature: 0.55,
          maxOutputTokens: 600,
        },
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      return null;
    }

    const payload = (await response.json()) as GeminiResponsePayload;
    const text = payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text ?? '')
      .join('')
      .trim();

    return text || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}
