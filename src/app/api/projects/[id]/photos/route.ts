import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createResourcesShowcaseServices } from '@/modules/resources-showcase';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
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

    const { projectService } = createResourcesShowcaseServices();
    const result = await projectService.attachPhoto(id, body, editor.id);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleApiError(error, { path: '/api/projects/[id]/photos', method: 'POST' });
  }
}
