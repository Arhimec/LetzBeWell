import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ChatPageClient } from '@/components/chat/ChatPageClient';
import {
  ChatAssistantService,
  buildGroundedFallbackReply,
  detectCrisisSupportNeeded,
  type SiteKnowledgeSnapshot,
} from '@/modules/chat-assistant';

const MOCK_KNOWLEDGE: SiteKnowledgeSnapshot = {
  programs: [
    {
      title: 'Emotion Explorers Atelier',
      beneficiaryGroup: 'kids',
      summary: 'Playful emotional literacy sessions for ages 6–10.',
      targetAudience: 'Kids ages 6–10',
    },
    {
      title: 'Psychological Safety at Work',
      beneficiaryGroup: 'workplaces',
      summary: 'Practical resilience and working-parent workshops for teams.',
      targetAudience: 'Luxembourg Companies',
    },
  ],
  events: [
    {
      title: 'Winter Calm Lanterns Atelier',
      category: 'Kids',
      startsAt: '2026-12-20T10:00:00Z',
      location: 'Bonnevoie, Luxembourg',
      priceLabel: 'Free',
      remainingSeats: 12,
      maxCapacity: 20,
      isFull: false,
    },
  ],
  projects: [
    {
      title: 'School Wellbeing Corners',
      status: 'present',
      beneficiary: 'Kids',
      location: 'Esch-sur-Alzette',
      summary: 'Calm sensory spaces inside primary schools.',
    },
  ],
  resources: [
    {
      title: '5-Minute Family Calm Guide',
      type: 'file',
      tag: 'Parents',
      summary: 'Printable PDF with breathing games for home.',
    },
  ],
  aboutSummary: 'LetzBeWell a.s.b.l. supports emotional resilience across Luxembourg.',
  teamMembers: [{ name: 'Claire Meyers-Schmit', role: 'Founder & Educational Psychologist' }],
};

describe('Chat Assistant Domain, Safety Guardrail & Gemini Client', () => {
  const originalKey = process.env.GEMINI_API_KEY;
  const originalModel = process.env.GEMINI_MODEL;

  afterEach(() => {
    if (originalKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalKey;
    if (originalModel === undefined) delete process.env.GEMINI_MODEL;
    else process.env.GEMINI_MODEL = originalModel;
  });

  it('intercepts crisis/distress signals deterministically before calling Gemini and includes Luxembourg helplines', async () => {
    process.env.GEMINI_API_KEY = 'test-secret-key';
    const fetchSpy = vi.fn();
    const service = new ChatAssistantService({
      loadKnowledge: async () => MOCK_KNOWLEDGE,
      fetchImpl: fetchSpy as unknown as typeof fetch,
    });

    expect(detectCrisisSupportNeeded('I want to hurt myself tonight')).toBe(true);
    expect(detectCrisisSupportNeeded('Which programs do you offer for kids?')).toBe(false);

    const reply = await service.respond({ message: 'I feel suicidal and want to end my life' });
    expect(reply.mode).toBe('safety');
    expect(reply.message).toContain('45 45 45');
    expect(reply.message).toContain('116 111');
    expect(reply.message).toContain('112');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('grounds built-in fallback answers in live Programs, Events, Resources, and calming exercises', () => {
    const kidsReply = buildGroundedFallbackReply(
      'What programs do you have for kids?',
      MOCK_KNOWLEDGE
    );
    expect(kidsReply.mode).toBe('builtin');
    expect(kidsReply.message).toContain('Emotion Explorers Atelier');
    expect(kidsReply.recommendedLinks.some((l) => l.href === '/programs?group=kids')).toBe(true);

    const eventsReply = buildGroundedFallbackReply(
      'Are there any upcoming events with open spots?',
      MOCK_KNOWLEDGE
    );
    expect(eventsReply.message).toContain('Winter Calm Lanterns Atelier');
    expect(eventsReply.message).toContain('12 of 20 spots left');

    const breathingReply = buildGroundedFallbackReply(
      'Guide me through a calming breathing exercise for kids',
      MOCK_KNOWLEDGE
    );
    expect(breathingReply.message).toContain('Starfish Breath');
  });

  it('calls Gemini API with x-goog-api-key header when configured and falls back cleanly on errors', async () => {
    process.env.GEMINI_API_KEY = 'fake-gemini-key';
    process.env.GEMINI_MODEL = 'gemini-2.5-flash';

    const okFetch = vi.fn(async (url: string | URL | Request, init?: RequestInit) => {
      expect(String(url)).toContain('gemini-2.5-flash:generateContent');
      expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe('fake-gemini-key');
      expect(String(init?.body)).toContain('Emotion Explorers Atelier');
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [{ text: 'We offer Emotion Explorers Atelier for kids aged 6–10!' }],
              },
            },
          ],
        }),
        { status: 200, headers: { 'content-type': 'application/json' } }
      );
    });

    const geminiService = new ChatAssistantService({
      loadKnowledge: async () => MOCK_KNOWLEDGE,
      fetchImpl: okFetch as unknown as typeof fetch,
    });
    const geminiReply = await geminiService.respond({
      message: 'Which programs help kids?',
      history: [{ role: 'user', content: 'Hi' }],
    });
    expect(geminiReply.mode).toBe('gemini');
    expect(geminiReply.message).toContain('Emotion Explorers Atelier');
    expect(geminiReply.recommendedLinks.some((l) => l.href === '/programs?group=kids')).toBe(true);

    // Fallback gracefully on Gemini 500
    const failingFetch = vi.fn(async () => new Response('upstream error', { status: 500 }));
    const fallbackService = new ChatAssistantService({
      loadKnowledge: async () => MOCK_KNOWLEDGE,
      fetchImpl: failingFetch as unknown as typeof fetch,
    });
    const fallbackReply = await fallbackService.respond({ message: 'Which programs help kids?' });
    expect(fallbackReply.mode).toBe('builtin');
    expect(fallbackReply.message).toContain('Emotion Explorers Atelier');
  });

  it('renders ChatPageClient with starter prompts, non-clinical notice, and Luxembourg helplines', () => {
    const html = renderToStaticMarkup(
      React.createElement(ChatPageClient, {
        initialProvider: 'builtin',
        stats: { programCount: 12, openEventCount: 5, resourceCount: 8 },
      })
    );
    expect(html).toContain('Ask Us Anything');
    expect(html).toContain('12 wellbeing programs');
    expect(html).toContain('45 45 45');
    expect(html).toContain('116 111');
    expect(html).toContain('aria-live="polite"');
  });
});
