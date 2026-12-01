import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createPageCmsServices } from '@/modules/page-cms';

interface RouteContext {
  params: Promise<{ slugOrId: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { slugOrId } = await context.params;
    const { pageService } = createPageCmsServices();
    const page = await pageService.getPageBySlugOrId(slugOrId);
    return NextResponse.json({ page }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/pages/[slugOrId]', method: 'GET' });
  }
}

export async function PATCH(request: Request, context: RouteContext) {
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

    const { pageService } = createPageCmsServices();
    const page = await pageService.updatePage(slugOrId, body, editor.id);
    return NextResponse.json({ page }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/pages/[slugOrId]', method: 'PATCH' });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    verifyCsrfOrigin(request);
    const editor = await requireEditor(request);
    const { slugOrId } = await context.params;

    const { pageService } = createPageCmsServices();
    await pageService.deletePage(slugOrId, editor.id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleApiError(error, { path: '/api/pages/[slugOrId]', method: 'DELETE' });
  }
}
