import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { createPageCmsServices } from '@/modules/page-cms';

export async function GET() {
  try {
    const { pageService } = createPageCmsServices();
    const items = await pageService.listNavPages();
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/pages/nav', method: 'GET' });
  }
}
