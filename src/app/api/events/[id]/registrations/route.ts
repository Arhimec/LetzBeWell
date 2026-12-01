import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { requireEditor } from '@/modules/auth-media';
import { createEventServices } from '@/modules/events-programs';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    await requireEditor(request);
    const { id } = await context.params;

    const { eventService } = createEventServices();
    const result = await eventService.listRegistrations(id);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/events/[id]/registrations', method: 'GET' });
  }
}
