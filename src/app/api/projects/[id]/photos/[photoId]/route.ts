import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createResourcesShowcaseServices } from '@/modules/resources-showcase';

interface RouteContext {
  params: Promise<{ id: string; photoId: string }>;
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    verifyCsrfOrigin(request);
    const editor = await requireEditor(request);
    const { id, photoId } = await context.params;

    const { projectService } = createResourcesShowcaseServices();
    const project = await projectService.removePhoto(id, photoId, editor.id);
    return NextResponse.json({ project }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/projects/[id]/photos/[photoId]', method: 'DELETE' });
  }
}
