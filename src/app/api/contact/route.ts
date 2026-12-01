import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { enforceRateLimit, requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createProgramAndContactServices } from '@/modules/events-programs';

export async function GET(request: Request) {
  try {
    await requireEditor(request);
    const { contactService } = createProgramAndContactServices();
    const items = await contactService.listMessages();
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/contact', method: 'GET' });
  }
}

export async function POST(request: Request) {
  try {
    verifyCsrfOrigin(request);
    enforceRateLimit(request, 'contact');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Invalid JSON request body');
    }

    const { contactService } = createProgramAndContactServices();
    const contactMessage = await contactService.submitMessage(body);
    return NextResponse.json({ contactMessage }, { status: 201 });
  } catch (error) {
    return handleApiError(error, { path: '/api/contact', method: 'POST' });
  }
}
