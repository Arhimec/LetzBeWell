import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import {
  beneficiaryGroupQuerySchema,
  createProgramAndContactServices,
} from '@/modules/events-programs';

export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const groupParam = url.searchParams.get('group') ?? undefined;
    const group = beneficiaryGroupQuerySchema.parse(groupParam);

    const { programService } = createProgramAndContactServices();
    const items = await programService.listPrograms(group);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/programs', method: 'GET' });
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

    const { programService } = createProgramAndContactServices();
    const program = await programService.createProgram(body, editor.id);
    return NextResponse.json({ program }, { status: 201 });
  } catch (error) {
    return handleApiError(error, { path: '/api/programs', method: 'POST' });
  }
}
