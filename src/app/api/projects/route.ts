import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import {
  createResourcesShowcaseServices,
  projectStatusQuerySchema,
} from '@/modules/resources-showcase';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const rawStatus = url.searchParams.get('status');
    const rawFeatured = url.searchParams.get('featured');

    const status = rawStatus ? projectStatusQuerySchema.parse(rawStatus) : undefined;
    const featured = rawFeatured === 'true';

    const { projectService } = createResourcesShowcaseServices();
    const items = await projectService.listProjects({ status, featured });
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/projects', method: 'GET' });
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

    const { projectService } = createResourcesShowcaseServices();
    const project = await projectService.createProject(body, editor.id);
    return NextResponse.json({ project }, { status: 201 });
  } catch (error) {
    return handleApiError(error, { path: '/api/projects', method: 'POST' });
  }
}
