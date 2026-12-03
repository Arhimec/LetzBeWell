import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createPageCmsServices } from '@/modules/page-cms';

export async function GET() {
  try {
    const { siteSettingsService } = createPageCmsServices();
    const typography = await siteSettingsService.getTypographySettings();
    return NextResponse.json({ typography }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/site-settings/typography', method: 'GET' });
  }
}

export async function PUT(request: Request) {
  try {
    verifyCsrfOrigin(request);
    const editor = await requireEditor(request);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Invalid JSON request body');
    }

    const { siteSettingsService } = createPageCmsServices();
    const typography = await siteSettingsService.updateTypographySettings(body, {
      editorId: editor.id,
    });
    return NextResponse.json({ typography }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/site-settings/typography', method: 'PUT' });
  }
}

export async function DELETE(request: Request) {
  try {
    verifyCsrfOrigin(request);
    const editor = await requireEditor(request);

    const { siteSettingsService } = createPageCmsServices();
    const typography = await siteSettingsService.resetTypographySettings({
      editorId: editor.id,
    });
    return NextResponse.json({ typography }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/site-settings/typography', method: 'DELETE' });
  }
}
