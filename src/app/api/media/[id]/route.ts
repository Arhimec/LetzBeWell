import { NextResponse } from 'next/server';
import { handleApiError } from '@/lib/api-handler';
import { createMediaService, requireEditor, verifyCsrfOrigin } from '@/modules/auth-media';

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const url = new URL(request.url);
    const forceDownload = url.searchParams.get('download') === '1';

    const mediaService = createMediaService();
    const { asset, buffer } = await mediaService.getAssetWithBuffer(id);

    const isAttachment = asset.kind === 'document' || forceDownload;
    const disposition = isAttachment
      ? `attachment; filename="${asset.originalFilename}"`
      : `inline; filename="${asset.originalFilename}"`;

    const headers: Record<string, string> = {
      'Content-Type': asset.mimeType,
      'Content-Length': String(buffer.length),
      'Content-Disposition': disposition,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable',
    };

    if (asset.kind === 'document') {
      headers['Content-Security-Policy'] = "default-src 'none'; sandbox";
    }

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers,
    });
  } catch (error) {
    return handleApiError(error, { path: '/api/media/[id]', method: 'GET' });
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    verifyCsrfOrigin(request);
    const editor = await requireEditor(request);
    const { id } = await context.params;

    const mediaService = createMediaService();
    await mediaService.deleteAsset(id, editor.id);

    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleApiError(error, { path: '/api/media/[id]', method: 'DELETE' });
  }
}
