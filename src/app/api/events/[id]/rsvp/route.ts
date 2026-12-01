import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { enforceRateLimit, verifyCsrfOrigin } from '@/modules/auth-media';
import { createEventServices } from '@/modules/events-programs';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  try {
    verifyCsrfOrigin(request);
    enforceRateLimit(request, 'rsvp');
    const { id } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Invalid JSON request body');
    }

    const { eventService } = createEventServices();
    const result = await eventService.registerGuest(id, body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error, { path: '/api/events/[id]/rsvp', method: 'POST' });
  }
}
