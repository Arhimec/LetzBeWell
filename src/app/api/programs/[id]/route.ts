import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createProgramAndContactServices } from '@/modules/events-programs';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { programService } = createProgramAndContactServices();
    const program = await programService.getProgramById(id);
    return NextResponse.json({ program }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/programs/[id]', method: 'GET' });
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

    const { programService } = createProgramAndContactServices();
    const program = await programService.updateProgram(id, body, editor.id);
    return NextResponse.json({ program }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/programs/[id]', method: 'PATCH' });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    verifyCsrfOrigin(request);
    const editor = await requireEditor(request);
    const { id } = await context.params;

    const { programService } = createProgramAndContactServices();
    await programService.deleteProgram(id, editor.id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleApiError(error, { path: '/api/programs/[id]', method: 'DELETE' });
  }
}
