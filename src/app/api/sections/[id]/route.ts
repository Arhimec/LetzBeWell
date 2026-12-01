import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createPageCmsServices } from '@/modules/page-cms';

interface RouteContext {
  params: Promise<{ id: string }>;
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

    const { sectionService } = createPageCmsServices();
    const section = await sectionService.updateSection(id, body, editor.id);
    return NextResponse.json({ section }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/sections/[id]', method: 'PATCH' });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    verifyCsrfOrigin(request);
    const editor = await requireEditor(request);
    const { id } = await context.params;

    const { sectionService } = createPageCmsServices();
    const result = await sectionService.deleteSection(id, editor.id);
    return NextResponse.json({ sections: result.sections }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/sections/[id]', method: 'DELETE' });
  }
}
