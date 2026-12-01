import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createEventServices, eventCategoryQuerySchema } from '@/modules/events-programs';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const categoryParam = url.searchParams.get('category') ?? undefined;
    const includeSpotlight = url.searchParams.get('spotlight') === 'true';
    const category = eventCategoryQuerySchema.parse(categoryParam);

    const { eventService } = createEventServices();
    const items = await eventService.listEvents(category);

    if (includeSpotlight) {
      const spotlight = await eventService.getNextSpotlightEvent();
      return NextResponse.json({ items, spotlight }, { status: 200 });
    }

    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/events', method: 'GET' });
  }
}

export async function POST(request: Request) {
  try {
    verifyCsrfOrigin(request);
    const editor = await requireEditor(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Invalid JSON request body');
    }

    const { eventService } = createEventServices();
    const event = await eventService.createEvent(body, editor.id);
    return NextResponse.json({ event }, { status: 201 });
  } catch (error) {
    return handleApiError(error, { path: '/api/events', method: 'POST' });
  }
}
