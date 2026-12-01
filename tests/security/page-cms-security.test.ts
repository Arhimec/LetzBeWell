import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { POST as pagesCreatePost } from '@/app/api/pages/route';
import { DELETE as pageDelete, GET as pageGet, PATCH as pagePatch } from '@/app/api/pages/[slugOrId]/route';
import { POST as sectionAddPost } from '@/app/api/pages/[slugOrId]/sections/route';
import { PUT as sectionsReorderPut } from '@/app/api/pages/[slugOrId]/sections/reorder/route';
import { DELETE as sectionDelete, PATCH as sectionPatch } from '@/app/api/sections/[id]/route';
import { resetCachedDatabase } from '@/db/client';
import { createAuthService, getSharedRateLimiter } from '@/modules/auth-media';
import { createPageCmsServices } from '@/modules/page-cms';

function extractCookiePair(setCookie: string | null): string {
  if (!setCookie) throw new Error('Expected Set-Cookie header');
  return setCookie.split(';')[0] ?? '';
}

describe('Page & Section CMS Security Controls', () => {
  let tmpRoot: string;
  let editorCookie: string;

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-cms-sec-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'cms-sec.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    resetCachedDatabase();
    getSharedRateLimiter().reset();

    await createAuthService().bootstrapEditor({
      email: 'editor@letzbewell.lu',
      password: 'SecCmsPassword2026!',
      displayName: 'Security Editor',
    });
    await createPageCmsServices().seedInitialPages();

    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'SecCmsPassword2026!' }),
      })
    );
    editorCookie = extractCookiePair(loginRes.headers.get('set-cookie'));
  });

  afterAll(async () => {
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('rejects unauthenticated requests (401) across all page & section mutation routes', async () => {
    const createRes = await pagesCreatePost(
      new Request('http://localhost:3000/api/pages', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ title: 'Unauthorized Page' }),
      })
    );
    expect(createRes.status).toBe(401);

    const patchPageRes = await pagePatch(
      new Request('http://localhost:3000/api/pages/about', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ title: 'Hacked' }),
      }),
      { params: Promise.resolve({ slugOrId: 'about' }) }
    );
    expect(patchPageRes.status).toBe(401);

    const delPageRes = await pageDelete(
      new Request('http://localhost:3000/api/pages/about', {
        method: 'DELETE',
        headers: { origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ slugOrId: 'about' }) }
    );
    expect(delPageRes.status).toBe(401);

    const addSecRes = await sectionAddPost(
      new Request('http://localhost:3000/api/pages/about/sections', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          blockType: 'rich_text',
          content: { heading: 'Hack', bodyHtml: '<p>Hi</p>', tone: 'neutral' },
        }),
      }),
      { params: Promise.resolve({ slugOrId: 'about' }) }
    );
    expect(addSecRes.status).toBe(401);

    const reorderRes = await sectionsReorderPut(
      new Request('http://localhost:3000/api/pages/about/sections/reorder', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ orderedSectionIds: [] }),
      }),
      { params: Promise.resolve({ slugOrId: 'about' }) }
    );
    expect(reorderRes.status).toBe(401);

    const patchSecRes = await sectionPatch(
      new Request('http://localhost:3000/api/sections/550e8400-e29b-41d4-a716-446655440000', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ content: {} }),
      }),
      { params: Promise.resolve({ id: '550e8400-e29b-41d4-a716-446655440000' }) }
    );
    expect(patchSecRes.status).toBe(401);

    const delSecRes = await sectionDelete(
      new Request('http://localhost:3000/api/sections/550e8400-e29b-41d4-a716-446655440000', {
        method: 'DELETE',
        headers: { origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: '550e8400-e29b-41d4-a716-446655440000' }) }
    );
    expect(delSecRes.status).toBe(401);
  });

  it('rejects cross-origin CMS mutations with 403 CSRF error even with valid cookie', async () => {
    const res = await pagesCreatePost(
      new Request('http://localhost:3000/api/pages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'https://evil.example',
        },
        body: JSON.stringify({ title: 'CSRF Page' }),
      })
    );
    expect(res.status).toBe(403);
  });

  it('sanitizes stored XSS vectors in rich_text sections before persisting to DB', async () => {
    const addRes = await sectionAddPost(
      new Request('http://localhost:3000/api/pages/about/sections', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          blockType: 'rich_text',
          content: {
            heading: 'XSS Defense Test',
            bodyHtml:
              '<p>Safe text</p><scr<script>ipt>alert(1)</script><img src=x onerror=alert(2)><a href="javascript:alert(3)">click</a>',
            tone: 'neutral',
          },
        }),
      }),
      { params: Promise.resolve({ slugOrId: 'about' }) }
    );
    expect(addRes.status).toBe(201);

    // Fetch live public page and verify zero XSS payload survived
    const publicRes = await pageGet(new Request('http://localhost:3000/api/pages/about'), {
      params: Promise.resolve({ slugOrId: 'about' }),
    });
    const publicText = await publicRes.text();
    expect(publicText).toContain('Safe text');
    expect(publicText).not.toContain('<script');
    expect(publicText).not.toContain('onerror');
    expect(publicText).not.toContain('javascript:');
  });
});
