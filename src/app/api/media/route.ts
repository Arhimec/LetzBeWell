import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { ValidationError } from '@/lib/errors';
import {
  createMediaService,
  enforceRateLimit,
  mediaKindQuerySchema,
  requireEditor,
  verifyCsrfOrigin,
} from '@/modules/auth-media';

export async function GET(request: Request) {
  try {
    await requireEditor(request);

    const url = new URL(request.url);
    const kindParam = url.searchParams.get('kind') ?? undefined;
    const kind = mediaKindQuerySchema.parse(kindParam);

    const mediaService = createMediaService();
    const items = await mediaService.listAssets(kind);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return handleApiError(error, { path: '/api/media', method: 'GET' });
  }
}

export async function POST(request: Request) {
  try {
    verifyCsrfOrigin(request);
    enforceRateLimit(request, 'upload');
    const editor = await requireEditor(request);

    let formData: FormData;
    try {
      formData = await request.formData();
    } catch {
      throw new ValidationError('Expected multipart/form-data payload with a "file" field');
    }

    const file = formData.get('file');
    if (!(file instanceof File)) {
      throw new ValidationError('Missing required "file" field');
    }

    const altTextField = formData.get('altText');
    const altText = typeof altTextField === 'string' ? altTextField : '';

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const mediaService = createMediaService();
    const asset = await mediaService.upload({
      buffer,
      originalFilename: file.name || 'upload',
      declaredMime: file.type || '',
      altText,
      uploadedBy: editor.id,
    });

    return NextResponse.json({ asset }, { status: 201 });
  } catch (error) {
    return handleApiError(error, { path: '/api/media', method: 'POST' });
  }
}
