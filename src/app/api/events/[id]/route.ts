import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createEventServices } from '@/modules/events-programs';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { eventService } = createEventServices();
    const event = await eventService.getEventById(id);
    return NextResponse.json({ event }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/events/[id]', method: 'GET' });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    verifyCsrfOrigin(request);
    const editor = await requireEditor(request);
    const { id } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Invalid JSON request body');
    }

    const { eventService } = createEventServices();
    const event = await eventService.updateEvent(id, body, editor.id);
    return NextResponse.json({ event }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/events/[id]', method: 'PATCH' });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    verifyCsrfOrigin(request);
    const editor = await requireEditor(request);
    const { id } = await context.params;

    const { eventService } = createEventServices();
    await eventService.deleteEvent(id, editor.id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleApiError(error, { path: '/api/events/[id]', method: 'DELETE' });
  }
}
