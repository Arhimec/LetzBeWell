import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import {
  createResourcesShowcaseServices,
  resourceTypeQuerySchema,
} from '@/modules/resources-showcase';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const rawType = url.searchParams.get('type');
    const type = rawType ? resourceTypeQuerySchema.parse(rawType) : undefined;

    const { resourceService } = createResourcesShowcaseServices();
    const items = await resourceService.listResources(type);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/resources', method: 'GET' });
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

    const { resourceService } = createResourcesShowcaseServices();
    const resource = await resourceService.createResource(body, editor.id);
    return NextResponse.json({ resource }, { status: 201 });
  } catch (error) {
    return handleApiError(error, { path: '/api/resources', method: 'POST' });
  }
}
