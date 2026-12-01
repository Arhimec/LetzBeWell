import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import { enforceRateLimit, requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';
import { createProgramAndContactServices } from '@/modules/events-programs';

export async function GET(request: Request) {
  try {
    await requireEditor(request);
    const { inquiryService } = createProgramAndContactServices();
    const items = await inquiryService.listInquiries();
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/program-inquiries', method: 'GET' });
  }
}

export async function POST(request: Request) {
  try {
    verifyCsrfOrigin(request);
    enforceRateLimit(request, 'inquiry');

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ValidationError('Invalid JSON request body');
    }

    const { inquiryService } = createProgramAndContactServices();
    const inquiry = await inquiryService.submitInquiry(body);
    return NextResponse.json({ inquiry }, { status: 201 });
  } catch (error) {
    return handleApiError(error, { path: '/api/program-inquiries', method: 'POST' });
  }
}
