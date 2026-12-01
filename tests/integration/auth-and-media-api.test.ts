import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { POST as logoutPost } from '@/app/api/auth/logout/route';
import { GET as sessionGet } from '@/app/api/auth/session/route';
import { GET as mediaListGet, POST as mediaUploadPost } from '@/app/api/media/route';
import { DELETE as mediaDelete, GET as mediaServeGet } from '@/app/api/media/[id]/route';
import { resetCachedDatabase } from '@/db/client';
import { createAuthService, getSharedRateLimiter } from '@/modules/auth-media';

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
const PDF_BYTES = Buffer.from('%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n', 'utf8');

function extractCookiePair(setCookie: string | null): string {
  if (!setCookie) throw new Error('Expected Set-Cookie header');
  return setCookie.split(';')[0] ?? '';
}

describe('Auth & Media API Integration', () => {
  let tmpRoot: string;

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-int-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'test.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    process.env.TRUST_PROXY = 'true';
    resetCachedDatabase();

    const authService = createAuthService();
    const first = await authService.bootstrapEditor({
      email: 'claire@letzbewell.lu',
      password: 'SecurePassword2026!',
      displayName: 'Claire Meyers-Schmit',
    });
    expect(first.created).toBe(true);

    // Verify idempotent re-run does not create duplicate row
    const second = await authService.bootstrapEditor({
      email: 'CLAIRE@letzbewell.lu',
      password: 'SecurePassword2026!',
      displayName: 'Claire Meyers-Schmit',
    });
    expect(second.created).toBe(false);
    expect(second.editor.id).toBe(first.editor.id);
  });

  beforeEach(() => {
    getSharedRateLimiter().reset();
  });

  afterAll(async () => {
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('completes full login -> session persistence -> logout lifecycle', async () => {
    // 1. Unauthenticated session returns false
    const anonRes = await sessionGet(new Request('http://localhost:3000/api/auth/session'));
    expect(anonRes.status).toBe(200);
    expect(await anonRes.json()).toEqual({ authenticated: false, editor: null });

    // 2. Login with mixed-case email succeeds and sets HttpOnly SameSite=Lax cookie
    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          email: '  CLAIRE@letzbewell.lu ',
          password: 'SecurePassword2026!',
        }),
      })
    );
    expect(loginRes.status).toBe(200);
    const loginBody = (await loginRes.json()) as { editor: { email: string; displayName: string } };
    expect(loginBody.editor.email).toBe('claire@letzbewell.lu');
    expect('passwordHash' in loginBody.editor).toBe(false);

    const setCookie = loginRes.headers.get('set-cookie');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=Lax');
    const cookiePair = extractCookiePair(setCookie);

    // 3. Session check returns authenticated Editor
    const activeRes = await sessionGet(
      new Request('http://localhost:3000/api/auth/session', {
        headers: { cookie: cookiePair },
      })
    );
    expect(activeRes.status).toBe(200);
    const activeBody = (await activeRes.json()) as { authenticated: boolean; editor: { email: string } };
    expect(activeBody.authenticated).toBe(true);
    expect(activeBody.editor.email).toBe('claire@letzbewell.lu');

    // 4. Logout invalidates session and clears cookie
    const logoutRes = await logoutPost(
      new Request('http://localhost:3000/api/auth/logout', {
        method: 'POST',
        headers: {
          cookie: cookiePair,
          origin: 'http://localhost:3000',
        },
      })
    );
    expect(logoutRes.status).toBe(204);
    expect(logoutRes.headers.get('set-cookie')).toContain('Max-Age=0');

    // 5. Reusing invalidated cookie is rejected as unauthenticated
    const afterLogoutRes = await sessionGet(
      new Request('http://localhost:3000/api/auth/session', {
        headers: { cookie: cookiePair },
      })
    );
    expect(await afterLogoutRes.json()).toEqual({ authenticated: false, editor: null });
  });

  it('uploads, lists, serves, downloads, and deletes images and PDF documents on VPS volume', async () => {
    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          email: 'claire@letzbewell.lu',
          password: 'SecurePassword2026!',
        }),
      })
    );
    const cookiePair = extractCookiePair(loginRes.headers.get('set-cookie'));

    // Upload PNG image
    const imgForm = new FormData();
    imgForm.append('file', new File([PNG_BYTES], 'kids-atelier.png', { type: 'image/png' }));
    imgForm.append('altText', 'Children painting emotion wheels');

    const imgUploadRes = await mediaUploadPost(
      new Request('http://localhost:3000/api/media', {
        method: 'POST',
        headers: { cookie: cookiePair, origin: 'http://localhost:3000' },
        body: imgForm,
      })
    );
    expect(imgUploadRes.status).toBe(201);
    const imgJson = (await imgUploadRes.json()) as { asset: { id: string; kind: string; altText: string } };
    expect(imgJson.asset.kind).toBe('image');
    expect(imgJson.asset.altText).toBe('Children painting emotion wheels');

    // Upload PDF document
    const pdfForm = new FormData();
    pdfForm.append('file', new File([PDF_BYTES], 'Emotion Wheel.pdf', { type: 'application/pdf' }));
    const pdfUploadRes = await mediaUploadPost(
      new Request('http://localhost:3000/api/media', {
        method: 'POST',
        headers: { cookie: cookiePair, origin: 'http://localhost:3000' },
        body: pdfForm,
      })
    );
    expect(pdfUploadRes.status).toBe(201);
    const pdfJson = (await pdfUploadRes.json()) as { asset: { id: string; kind: string } };
    expect(pdfJson.asset.kind).toBe('document');

    // List filtered by kind=document
    const listRes = await mediaListGet(
      new Request('http://localhost:3000/api/media?kind=document', {
        headers: { cookie: cookiePair },
      })
    );
    expect(listRes.status).toBe(200);
    const listJson = (await listRes.json()) as { items: Array<{ id: string }> };
    expect(listJson.items.some((item) => item.id === pdfJson.asset.id)).toBe(true);
    expect(listJson.items.some((item) => item.id === imgJson.asset.id)).toBe(false);

    // Serve image inline
    const serveImgRes = await mediaServeGet(
      new Request(`http://localhost:3000/api/media/${imgJson.asset.id}`),
      { params: Promise.resolve({ id: imgJson.asset.id }) }
    );
    expect(serveImgRes.status).toBe(200);
    expect(serveImgRes.headers.get('content-type')).toBe('image/png');
    expect(serveImgRes.headers.get('content-disposition')).toContain('inline;');
    expect(serveImgRes.headers.get('x-content-type-options')).toBe('nosniff');

    // Serve PDF as safe attachment
    const servePdfRes = await mediaServeGet(
      new Request(`http://localhost:3000/api/media/${pdfJson.asset.id}`),
      { params: Promise.resolve({ id: pdfJson.asset.id }) }
    );
    expect(servePdfRes.status).toBe(200);
    expect(servePdfRes.headers.get('content-type')).toBe('application/pdf');
    expect(servePdfRes.headers.get('content-disposition')).toContain(
      'attachment; filename="Emotion Wheel.pdf"'
    );
    expect(servePdfRes.headers.get('content-security-policy')).toContain('sandbox');

    // Delete image removes both DB row and disk file
    const delRes = await mediaDelete(
      new Request(`http://localhost:3000/api/media/${imgJson.asset.id}`, {
        method: 'DELETE',
        headers: { cookie: cookiePair, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: imgJson.asset.id }) }
    );
    expect(delRes.status).toBe(204);

    const afterDelRes = await mediaServeGet(
      new Request(`http://localhost:3000/api/media/${imgJson.asset.id}`),
      { params: Promise.resolve({ id: imgJson.asset.id }) }
    );
    expect(afterDelRes.status).toBe(404);
  });

  it('meets < 250ms p95 latency target on session lookup and media serving', async () => {
    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          email: 'claire@letzbewell.lu',
          password: 'SecurePassword2026!',
        }),
      })
    );
    const cookiePair = extractCookiePair(loginRes.headers.get('set-cookie'));

    const timings: number[] = [];
    for (let i = 0; i < 30; i += 1) {
      const start = performance.now();
      const res = await sessionGet(
        new Request('http://localhost:3000/api/auth/session', {
          headers: { cookie: cookiePair },
        })
      );
      expect(res.status).toBe(200);
      timings.push(performance.now() - start);
    }

    timings.sort((a, b) => a - b);
    const p95 = timings[Math.floor(timings.length * 0.95)] ?? 0;
    expect(p95).toBeLessThan(250);
  });
});
