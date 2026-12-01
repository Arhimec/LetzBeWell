import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createPageCmsServices } from '@/modules/page-cms';

export async function GET() {
  try {
    const { pageService } = createPageCmsServices();
    const items = await pageService.listAllPages();
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/pages', method: 'GET' });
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

    const { pageService } = createPageCmsServices();
    const page = await pageService.createPage(body, { editorId: editor.id });
    return NextResponse.json({ page }, { status: 201 });
  } catch (error) {
    return handleApiError(error, { path: '/api/pages', method: 'POST' });
  }
}
