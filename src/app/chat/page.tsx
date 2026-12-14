import type { Metadata } from 'next';
import { ChatPageClient } from '@/components/chat/ChatPageClient';
import { getServerEvents, getServerPrograms, getServerResources } from '@/lib/cms-server';
import { createChatAssistantService } from '@/modules/chat-assistant';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Ask Us — Wellbeing Assistant',
  description:
    'Chat with the LëtzBeWell Assistant to explore wellbeing programs, upcoming events, educational resources, and gentle mindfulness prompts in Luxembourg.',
};

export default async function ChatPage() {
  const [programs, events, resources] = await Promise.all([
    getServerPrograms(),
    getServerEvents(),
    getServerResources(),
  ]);

  const status = createChatAssistantService().getStatus();
  const openEventCount = events.filter((e) => !e.isFull).length;

  return (
    <ChatPageClient
      initialProvider={status.provider}
      stats={{
        programCount: programs.length,
        openEventCount,
        resourceCount: resources.length,
      }}
    />
  );
}
