import { getGeminiConfig } from '@/lib/env';
import { logger } from '@/lib/logger';
import {
  STARTER_PROMPTS,
  type ChatReplyDTO,
  type SiteKnowledgeSnapshot,
} from '../domain/entities';
import { buildCrisisSupportReply, detectCrisisSupportNeeded } from '../domain/safety';
import { buildGroundedFallbackReply, suggestLinksAndPrompts } from './fallback-responder';
import { generateGeminiReply } from './gemini-client';
import { loadLiveSiteKnowledge } from './knowledge-loader';
import { chatRequestSchema } from './schemas';

export interface ChatServiceDependencies {
  loadKnowledge?: () => Promise<SiteKnowledgeSnapshot>;
  fetchImpl?: typeof fetch;
}

export class ChatAssistantService {
  private readonly loadKnowledge: () => Promise<SiteKnowledgeSnapshot>;
  private readonly fetchImpl?: typeof fetch;

  constructor(deps: ChatServiceDependencies = {}) {
    this.loadKnowledge = deps.loadKnowledge ?? loadLiveSiteKnowledge;
    this.fetchImpl = deps.fetchImpl;
  }

  getStatus(): { provider: 'gemini' | 'builtin'; starterPrompts: readonly string[] } {
    const { apiKey } = getGeminiConfig();
    return {
      provider: apiKey ? 'gemini' : 'builtin',
      starterPrompts: STARTER_PROMPTS,
    };
  }

  async respond(rawInput: unknown): Promise<ChatReplyDTO> {
    const parsed = chatRequestSchema.parse(rawInput);

    // 1. Deterministic crisis/distress guardrail runs BEFORE any external LLM call
    if (detectCrisisSupportNeeded(parsed.message)) {
      logger.warn(
        { event: 'ChatSafetyGuardrailTriggered' },
        'Crisis support response served by safety guardrail'
      );
      return buildCrisisSupportReply();
    }

    // 2. Load live grounded site content from SQLite
    const knowledge = await this.loadKnowledge();

    // 3. Try Gemini AI if GEMINI_API_KEY is configured; gracefully fall back to built-in grounded responder
    const geminiText = await generateGeminiReply({
      message: parsed.message,
      history: parsed.history,
      knowledge,
      fetchImpl: this.fetchImpl,
    });

    if (geminiText) {
      const { recommendedLinks, suggestions } = suggestLinksAndPrompts(parsed.message, geminiText);
      logger.info({ event: 'ChatReplyGenerated', mode: 'gemini' }, 'Generated Gemini chat reply');
      return {
        message: geminiText,
        mode: 'gemini',
        recommendedLinks,
        suggestions,
      };
    }

    logger.info({ event: 'ChatReplyGenerated', mode: 'builtin' }, 'Generated built-in chat reply');
    return buildGroundedFallbackReply(parsed.message, knowledge);
  }
}
