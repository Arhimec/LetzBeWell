import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { POST as projectCreatePost } from '@/app/api/projects/route';
import { DELETE as projectDelete, PATCH as projectPatch } from '@/app/api/projects/[id]/route';
import { POST as projectPhotoAttachPost } from '@/app/api/projects/[id]/photos/route';
import { DELETE as projectPhotoRemoveDelete } from '@/app/api/projects/[id]/photos/[photoId]/route';
import { POST as resourceCreatePost } from '@/app/api/resources/route';
import { DELETE as resourceDelete, PATCH as resourcePatch } from '@/app/api/resources/[id]/route';
import { resetCachedDatabase } from '@/db/client';
import {
  createAuthService,
  createMediaService,
  getSharedRateLimiter,
} from '@/modules/auth-media';
import { createResourcesShowcaseServices } from '@/modules/resources-showcase';

const VALID_PNG = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01, 0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
  0xde,
]);
const VALID_PDF = Buffer.from('%PDF-1.7\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n', 'utf8');

function extractCookiePair(setCookie: string | null): string {
  if (!setCookie) throw new Error('Expected Set-Cookie header');
  return setCookie.split(';')[0] ?? '';
}

describe('Resources Hub & Projects Showcase Security Controls', () => {
  let tmpRoot: string;
  let editorCookie: string;
  let editorId: string;
  let seededResourceId: string;
  let seededProjectId: string;

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-res-sec-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'showcase-sec.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    process.env.TRUST_PROXY = 'true';
    resetCachedDatabase();
    getSharedRateLimiter().reset();

    const { editor } = await createAuthService().bootstrapEditor({
      email: 'editor@letzbewell.lu',
      password: 'SecurityEditor2026!',
      displayName: 'Security Editor',
    });
    editorId = editor.id;

    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'SecurityEditor2026!' }),
      })
    );
    editorCookie = extractCookiePair(loginRes.headers.get('set-cookie'));

    const { seedInitialShowcase, resourceService, projectService } =
      createResourcesShowcaseServices();
    await seedInitialShowcase();
    seededResourceId = (await resourceService.listResources())[0]?.id ?? '';
    seededProjectId = (await projectService.listProjects())[0]?.id ?? '';
  });

  afterAll(async () => {
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('rejects unauthenticated mutations (401) and cross-origin CSRF mutations (403)', async () => {
    expect(
      (
        await resourceCreatePost(
          new Request('http://localhost:3000/api/resources', {
            method: 'POST',
            headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
            body: JSON.stringify({
              type: 'link',
              title: 'Unauth',
              summary: 'Summary',
              tag: 'Tag',
              externalUrl: 'https://example.org',
            }),
          })
        )
      ).status
    ).toBe(401);

    expect(
      (
        await resourcePatch(
          new Request(`http://localhost:3000/api/resources/${seededResourceId}`, {
            method: 'PATCH',
            headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
            body: JSON.stringify({ title: 'Tampered' }),
          }),
          { params: Promise.resolve({ id: seededResourceId }) }
        )
      ).status
    ).toBe(401);

    expect(
      (
        await resourceDelete(
          new Request(`http://localhost:3000/api/resources/${seededResourceId}`, {
            method: 'DELETE',
            headers: { origin: 'http://localhost:3000' },
          }),
          { params: Promise.resolve({ id: seededResourceId }) }
        )
      ).status
    ).toBe(401);

    expect(
      (
        await projectCreatePost(
          new Request('http://localhost:3000/api/projects', {
            method: 'POST',
            headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
            body: JSON.stringify({
              title: 'Unauth Project',
              status: 'present',
              beneficiary: 'Kids',
              location: 'Lux',
              summary: 'Summary',
            }),
          })
        )
      ).status
    ).toBe(401);

    expect(
      (
        await projectPatch(
          new Request(`http://localhost:3000/api/projects/${seededProjectId}`, {
            method: 'PATCH',
            headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
            body: JSON.stringify({ title: 'Tampered' }),
          }),
          { params: Promise.resolve({ id: seededProjectId }) }
        )
      ).status
    ).toBe(401);

    expect(
      (
        await projectDelete(
          new Request(`http://localhost:3000/api/projects/${seededProjectId}`, {
            method: 'DELETE',
            headers: { origin: 'http://localhost:3000' },
          }),
          { params: Promise.resolve({ id: seededProjectId }) }
        )
      ).status
    ).toBe(401);

    expect(
      (
        await projectPhotoAttachPost(
          new Request(`http://localhost:3000/api/projects/${seededProjectId}/photos`, {
            method: 'POST',
            headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
            body: JSON.stringify({ mediaAssetId: '11111111-1111-4111-8111-111111111111' }),
          }),
          { params: Promise.resolve({ id: seededProjectId }) }
        )
      ).status
    ).toBe(401);

    expect(
      (
        await projectPhotoRemoveDelete(
          new Request(
            `http://localhost:3000/api/projects/${seededProjectId}/photos/11111111-1111-4111-8111-111111111111`,
            {
              method: 'DELETE',
              headers: { origin: 'http://localhost:3000' },
            }
          ),
          {
            params: Promise.resolve({
              id: seededProjectId,
              photoId: '11111111-1111-4111-8111-111111111111',
            }),
          }
        )
      ).status
    ).toBe(401);

    // Cross-origin CSRF rejected with 403 even with Editor cookie
    const csrfRes = await projectCreatePost(
      new Request('http://localhost:3000/api/projects', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'https://evil.example',
        },
        body: JSON.stringify({
          title: 'CSRF Project',
          status: 'present',
          beneficiary: 'Kids',
          location: 'Lux',
          summary: 'Summary',
        }),
      })
    );
    expect(csrfRes.status).toBe(403);
  });

  it('sanitizes article XSS payloads, rejects script-only articles, and blocks unsafe link URLs', async () => {
    // Mixed safe + XSS HTML is sanitized cleanly
    const xssArticleRes = await resourceCreatePost(
      new Request('http://localhost:3000/api/resources', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          type: 'article',
          title: 'Safe Article With XSS Attempt',
          summary: 'Summary',
          tag: 'Safety',
          articleHtml:
            '<p>Safe <strong>text</strong></p><script>alert(1)</script><img src=x onerror=alert(2)><a href="javascript:alert(3)">click</a>',
        }),
      })
    );
    expect(xssArticleRes.status).toBe(201);
    const xssArticle = ((await xssArticleRes.json()) as { resource: { articleHtml: string } })
      .resource;
    expect(xssArticle.articleHtml).toContain('<p>Safe <strong>text</strong></p>');
    expect(xssArticle.articleHtml).not.toContain('<script');
    expect(xssArticle.articleHtml).not.toContain('onerror');
    expect(xssArticle.articleHtml).not.toContain('javascript:');

    // Script-only article sanitizes to empty and is rejected (400)
    const scriptOnlyRes = await resourceCreatePost(
      new Request('http://localhost:3000/api/resources', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          type: 'article',
          title: 'Pure XSS',
          summary: 'Summary',
          tag: 'Safety',
          articleHtml: '<script>alert("xss")</script>',
        }),
      })
    );
    expect(scriptOnlyRes.status).toBe(400);

    // Unsafe external link schemes rejected (400)
    const badLinkRes = await resourceCreatePost(
      new Request('http://localhost:3000/api/resources', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          type: 'link',
          title: 'Bad Link',
          summary: 'Summary',
          tag: 'Safety',
          externalUrl: 'javascript:alert(1)',
        }),
      })
    );
    expect(badLinkRes.status).toBe(400);
  });

  it('enforces strict MediaAsset.kind boundaries (400) across file, picture, cover, and gallery APIs', async () => {
    const mediaService = createMediaService();
    const pdfAsset = await mediaService.upload({
      buffer: VALID_PDF,
      originalFilename: 'doc.pdf',
      declaredMime: 'application/pdf',
      uploadedBy: editorId,
    });
    const pngAsset = await mediaService.upload({
      buffer: VALID_PNG,
      originalFilename: 'pic.png',
      declaredMime: 'image/png',
      uploadedBy: editorId,
    });

    // Image attached to file resource -> 400
    const imgAsFile = await resourceCreatePost(
      new Request('http://localhost:3000/api/resources', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          type: 'file',
          title: 'Wrong Kind File',
          summary: 'Summary',
          tag: 'Test',
          mediaAssetId: pngAsset.id,
        }),
      })
    );
    expect(imgAsFile.status).toBe(400);

    // Document attached to picture resource -> 400
    const pdfAsPic = await resourceCreatePost(
      new Request('http://localhost:3000/api/resources', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          type: 'picture',
          title: 'Wrong Kind Picture',
          summary: 'Summary',
          tag: 'Test',
          mediaAssetId: pdfAsset.id,
        }),
      })
    );
    expect(pdfAsPic.status).toBe(400);

    // Document attached as project cover -> 400
    const pdfAsCover = await projectPatch(
      new Request(`http://localhost:3000/api/projects/${seededProjectId}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ coverMediaId: pdfAsset.id }),
      }),
      { params: Promise.resolve({ id: seededProjectId }) }
    );
    expect(pdfAsCover.status).toBe(400);

    // Document attached to project photo gallery -> 400
    const pdfAsGallery = await projectPhotoAttachPost(
      new Request(`http://localhost:3000/api/projects/${seededProjectId}/photos`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ mediaAssetId: pdfAsset.id }),
      }),
      { params: Promise.resolve({ id: seededProjectId }) }
    );
    expect(pdfAsGallery.status).toBe(400);
  });
});
