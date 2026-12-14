import { ChatAssistantService, type ChatServiceDependencies } from './application/chat-service';

export {
  LUXEMBOURG_HELPLINES,
  STARTER_PROMPTS,
  type ChatHistoryMessage,
  type ChatRecommendedLink,
  type ChatReplyDTO,
  type ChatReplyMode,
  type ChatRole,
  type SiteKnowledgeSnapshot,
} from './domain/entities';
export { buildCrisisSupportReply, detectCrisisSupportNeeded } from './domain/safety';
export { chatRequestSchema, type ChatRequestInput } from './application/schemas';
export { buildGroundedFallbackReply, suggestLinksAndPrompts } from './application/fallback-responder';
export { generateGeminiReply } from './application/gemini-client';
export { loadLiveSiteKnowledge } from './application/knowledge-loader';
export { ChatAssistantService } from './application/chat-service';

export function createChatAssistantService(deps?: ChatServiceDependencies): ChatAssistantService {
  return new ChatAssistantService(deps);
}
