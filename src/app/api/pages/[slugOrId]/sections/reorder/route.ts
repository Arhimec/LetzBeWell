import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createPageCmsServices } from '@/modules/page-cms';

interface RouteContext {
  params: Promise<{ slugOrId: string }>;
}

export async function PUT(request: Request, context: RouteContext) {
  try {
    verifyCsrfOrigin(request);
    const editor = await requireEditor(request);
    const { slugOrId } = await context.params;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Invalid JSON request body');
    }

    const { sectionService } = createPageCmsServices();
    const sections = await sectionService.reorderSections(slugOrId, body, editor.id);
    return NextResponse.json({ sections }, { status: 200 });
  } catch (error) {
    return handleApiError(error, {
      path: '/api/pages/[slugOrId]/sections/reorder',
      method: 'PUT',
    });
  }
}
