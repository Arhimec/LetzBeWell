import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { enforceRateLimit, verifyCsrfOrigin } from '@/modules/auth-media';
import { createChatAssistantService } from '@/modules/chat-assistant';

export async function GET() {
  try {
    const service = createChatAssistantService();
    return NextResponse.json(service.getStatus(), { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/chat', method: 'GET' });
  }
}

export async function POST(request: Request) {
  try {
    verifyCsrfOrigin(request);
    enforceRateLimit(request, 'chat');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Invalid JSON request body');
    }

    const service = createChatAssistantService();
    const reply = await service.respond(body);
    return NextResponse.json({ reply }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/chat', method: 'POST' });
  }
}
