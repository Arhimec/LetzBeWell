import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createResourcesShowcaseServices } from '@/modules/resources-showcase';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const { resourceService } = createResourcesShowcaseServices();
    const resource = await resourceService.getResourceById(id);
    return NextResponse.json({ resource }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/resources/[id]', method: 'GET' });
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

    const { resourceService } = createResourcesShowcaseServices();
    const resource = await resourceService.updateResource(id, body, editor.id);
    return NextResponse.json({ resource }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/resources/[id]', method: 'PATCH' });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    verifyCsrfOrigin(request);
    const editor = await requireEditor(request);
    const { id } = await context.params;

    const { resourceService } = createResourcesShowcaseServices();
    await resourceService.deleteResource(id, editor.id);
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleApiError(error, { path: '/api/resources/[id]', method: 'DELETE' });
  }
}
