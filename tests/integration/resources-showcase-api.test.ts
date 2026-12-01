import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { GET as mediaGet } from '@/app/api/media/[id]/route';
import { GET as projectsListGet, POST as projectCreatePost } from '@/app/api/projects/route';
import {
  DELETE as projectDelete,
  GET as projectGet,
  PATCH as projectPatch,
} from '@/app/api/projects/[id]/route';
import { POST as projectPhotoAttachPost } from '@/app/api/projects/[id]/photos/route';
import { DELETE as projectPhotoRemoveDelete } from '@/app/api/projects/[id]/photos/[photoId]/route';
import { GET as resourcesListGet, POST as resourceCreatePost } from '@/app/api/resources/route';
import {
  DELETE as resourceDelete,
  GET as resourceGet,
  PATCH as resourcePatch,
} from '@/app/api/resources/[id]/route';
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

describe('Resources Hub & Projects Showcase API Integration', () => {
  let tmpRoot: string;
  let editorCookie: string;
  let editorId: string;

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-res-int-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'showcase.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    process.env.TRUST_PROXY = 'true';
    resetCachedDatabase();
    getSharedRateLimiter().reset();

    const { editor } = await createAuthService().bootstrapEditor({
      email: 'editor@letzbewell.lu',
      password: 'ShowcaseEditor2026!',
      displayName: 'Showcase Editor',
    });
    editorId = editor.id;

    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'ShowcaseEditor2026!' }),
      })
    );
    editorCookie = extractCookiePair(loginRes.headers.get('set-cookie'));
  });

  beforeEach(() => {
    getSharedRateLimiter().reset();
  });

  afterAll(async () => {
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('idempotently seeds prototype resources & 6 projects and supports type/status/featured filters', async () => {
    const { seedInitialShowcase } = createResourcesShowcaseServices();
    const first = await seedInitialShowcase();
    expect(first).toEqual({ seededResources: 4, seededProjects: 6 });

    const second = await seedInitialShowcase();
    expect(second).toEqual({ seededResources: 0, seededProjects: 0 });

    // Filter resources by type
    const articlesRes = await resourcesListGet(
      new Request('http://localhost:3000/api/resources?type=article')
    );
    expect(articlesRes.status).toBe(200);
    const articlesJson = (await articlesRes.json()) as { items: Array<{ type: string }> };
    expect(articlesJson.items).toHaveLength(2);
    expect(articlesJson.items.every((item) => item.type === 'article')).toBe(true);

    // Filter projects by status and featured=true
    const pastRes = await projectsListGet(
      new Request('http://localhost:3000/api/projects?status=past')
    );
    expect(pastRes.status).toBe(200);
    const pastJson = (await pastRes.json()) as { items: Array<{ status: string }> };
    expect(pastJson.items).toHaveLength(2);
    expect(pastJson.items.every((item) => item.status === 'past')).toBe(true);

    const featuredRes = await projectsListGet(
      new Request('http://localhost:3000/api/projects?featured=true')
    );
    expect(featuredRes.status).toBe(200);
    const featuredJson = (await featuredRes.json()) as { items: Array<{ status: string }> };
    expect(featuredJson.items).toHaveLength(2);
    expect(featuredJson.items.every((item) => item.status === 'present')).toBe(true);
  });

  it('supports full CRUD for all 4 resource formats with real file/picture downloads and orphan cleanup', async () => {
    const mediaService = createMediaService();
    const pdfAsset = await mediaService.upload({
      buffer: VALID_PDF,
      originalFilename: 'emotion-wheel.pdf',
      declaredMime: 'application/pdf',
      altText: 'Emotion Wheel PDF',
      uploadedBy: editorId,
    });
    const imgAsset = await mediaService.upload({
      buffer: VALID_PNG,
      originalFilename: 'breathing-chart.png',
      declaredMime: 'image/png',
      altText: 'Breathing Poster',
      uploadedBy: editorId,
    });

    // 1. Create file resource
    const fileRes = await resourceCreatePost(
      new Request('http://localhost:3000/api/resources', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          type: 'file',
          title: 'Multilingual Emotion Wheel',
          summary: 'Printable classroom poster.',
          tag: 'Kids & Classrooms',
          badge: 'PDF Toolkit',
          mediaAssetId: pdfAsset.id,
        }),
      })
    );
    expect(fileRes.status).toBe(201);
    const fileJson = (await fileRes.json()) as {
      resource: { id: string; downloadUrl: string; fileSizeBytes: number; originalFilename: string };
    };
    expect(fileJson.resource.downloadUrl).toBe(`/api/media/${pdfAsset.id}?download=1`);
    expect(fileJson.resource.fileSizeBytes).toBe(VALID_PDF.length);
    expect(fileJson.resource.originalFilename).toBe('emotion-wheel.pdf');

    // 2. Create picture resource
    const picRes = await resourceCreatePost(
      new Request('http://localhost:3000/api/resources', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          type: 'picture',
          title: 'Calm Breathing Visual',
          summary: 'Visual wall anchor for classrooms.',
          tag: 'Mindfulness',
          mediaAssetId: imgAsset.id,
        }),
      })
    );
    expect(picRes.status).toBe(201);
    const picJson = (await picRes.json()) as {
      resource: { id: string; mediaUrl: string; altText: string };
    };
    expect(picJson.resource.mediaUrl).toBe(`/api/media/${imgAsset.id}`);
    expect(picJson.resource.altText).toBe('Breathing Poster');

    // 3. Patch file resource title & verify GET by id
    const patchRes = await resourcePatch(
      new Request(`http://localhost:3000/api/resources/${fileJson.resource.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ title: 'Emotion Wheel v2 (LU/FR/DE/EN)' }),
      }),
      { params: Promise.resolve({ id: fileJson.resource.id }) }
    );
    expect(patchRes.status).toBe(200);

    const getRes = await resourceGet(
      new Request(`http://localhost:3000/api/resources/${fileJson.resource.id}`),
      { params: Promise.resolve({ id: fileJson.resource.id }) }
    );
    expect(getRes.status).toBe(200);
    const getJson = (await getRes.json()) as { resource: { title: string } };
    expect(getJson.resource.title).toBe('Emotion Wheel v2 (LU/FR/DE/EN)');

    // 4. Delete file resource -> cleans up unreferenced PDF asset
    const delFileRes = await resourceDelete(
      new Request(`http://localhost:3000/api/resources/${fileJson.resource.id}`, {
        method: 'DELETE',
        headers: { cookie: editorCookie, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: fileJson.resource.id }) }
    );
    expect(delFileRes.status).toBe(204);

    // Underlying PDF asset should now be cleaned up (404)
    const missingPdf = await mediaGet(new Request(`http://localhost:3000/api/media/${pdfAsset.id}`), {
      params: Promise.resolve({ id: pdfAsset.id }),
    });
    expect(missingPdf.status).toBe(404);

    // Clean up picture resource too
    const delPicRes = await resourceDelete(
      new Request(`http://localhost:3000/api/resources/${picJson.resource.id}`, {
        method: 'DELETE',
        headers: { cookie: editorCookie, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: picJson.resource.id }) }
    );
    expect(delPicRes.status).toBe(204);
  });

  it('supports Project CRUD, multi-photo gallery cover fallback, and reference-counted shared asset preservation', async () => {
    const mediaService = createMediaService();
    const photo1Asset = await mediaService.upload({
      buffer: VALID_PNG,
      originalFilename: 'gallery-1.png',
      declaredMime: 'image/png',
      altText: 'Workshop room',
      uploadedBy: editorId,
    });
    const photo2Asset = await mediaService.upload({
      buffer: VALID_PNG,
      originalFilename: 'gallery-2.png',
      declaredMime: 'image/png',
      altText: 'Shared poster',
      uploadedBy: editorId,
    });

    // Also attach photo2Asset to a picture resource to verify reference-counted preservation!
    const sharedResCreate = await resourceCreatePost(
      new Request('http://localhost:3000/api/resources', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          type: 'picture',
          title: 'Shared Community Visual',
          summary: 'Reused in project gallery.',
          tag: 'Community',
          mediaAssetId: photo2Asset.id,
        }),
      })
    );
    expect(sharedResCreate.status).toBe(201);
    const sharedResourceId = (
      (await sharedResCreate.json()) as { resource: { id: string } }
    ).resource.id;

    // Create project without initial cover
    const createProjRes = await projectCreatePost(
      new Request('http://localhost:3000/api/projects', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          title: 'Autumn Mindfulness Pilot',
          status: 'present',
          beneficiary: 'Kids',
          location: 'Strassen',
          dateLabel: 'Fall 2026',
          summary: 'Pilot across 4 primary classrooms.',
          impact: '120 children reached.',
          presetTheme: 'mint',
        }),
      })
    );
    expect(createProjRes.status).toBe(201);
    const projectId = ((await createProjRes.json()) as { project: { id: string } }).project.id;

    // Attach photo 1 -> automatically becomes cover because coverMediaId was null
    const attach1Res = await projectPhotoAttachPost(
      new Request(`http://localhost:3000/api/projects/${projectId}/photos`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ mediaAssetId: photo1Asset.id, caption: 'First session' }),
      }),
      { params: Promise.resolve({ id: projectId }) }
    );
    expect(attach1Res.status).toBe(201);
    const attach1Json = (await attach1Res.json()) as {
      photo: { id: string };
      project: { coverMediaId: string; photos: Array<{ id: string }> };
    };
    expect(attach1Json.project.coverMediaId).toBe(photo1Asset.id);
    expect(attach1Json.project.photos).toHaveLength(1);

    // Attach photo 2 with setAsCover: true -> becomes new cover
    const attach2Res = await projectPhotoAttachPost(
      new Request(`http://localhost:3000/api/projects/${projectId}/photos`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          mediaAssetId: photo2Asset.id,
          caption: 'Group celebration',
          setAsCover: true,
        }),
      }),
      { params: Promise.resolve({ id: projectId }) }
    );
    expect(attach2Res.status).toBe(201);
    const attach2Json = (await attach2Res.json()) as {
      photo: { id: string };
      project: { coverMediaId: string; photos: Array<{ id: string }> };
    };
    expect(attach2Json.project.coverMediaId).toBe(photo2Asset.id);
    expect(attach2Json.project.photos).toHaveLength(2);

    // Remove cover photo 2 -> cover must fall back to photo 1 AND photo2Asset must survive (referenced by sharedResourceId)
    const remove2Res = await projectPhotoRemoveDelete(
      new Request(`http://localhost:3000/api/projects/${projectId}/photos/${attach2Json.photo.id}`, {
        method: 'DELETE',
        headers: { cookie: editorCookie, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: projectId, photoId: attach2Json.photo.id }) }
    );
    expect(remove2Res.status).toBe(200);
    const remove2Json = (await remove2Res.json()) as {
      project: { coverMediaId: string; photos: Array<{ id: string }> };
    };
    expect(remove2Json.project.coverMediaId).toBe(photo1Asset.id);
    expect(remove2Json.project.photos).toHaveLength(1);

    // Verify shared photo2Asset is STILL served (200)
    const stillAlive = await mediaGet(
      new Request(`http://localhost:3000/api/media/${photo2Asset.id}`),
      { params: Promise.resolve({ id: photo2Asset.id }) }
    );
    expect(stillAlive.status).toBe(200);

    // Update project impact & status
    const patchProjRes = await projectPatch(
      new Request(`http://localhost:3000/api/projects/${projectId}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ status: 'past', impact: '150 children reached.' }),
      }),
      { params: Promise.resolve({ id: projectId }) }
    );
    expect(patchProjRes.status).toBe(200);

    // Delete project -> cleans up now-unreferenced photo1Asset
    const delProjRes = await projectDelete(
      new Request(`http://localhost:3000/api/projects/${projectId}`, {
        method: 'DELETE',
        headers: { cookie: editorCookie, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: projectId }) }
    );
    expect(delProjRes.status).toBe(204);

    const deletedProjGet = await projectGet(
      new Request(`http://localhost:3000/api/projects/${projectId}`),
      { params: Promise.resolve({ id: projectId }) }
    );
    expect(deletedProjGet.status).toBe(404);

    const cleanedPhoto1 = await mediaGet(
      new Request(`http://localhost:3000/api/media/${photo1Asset.id}`),
      { params: Promise.resolve({ id: photo1Asset.id }) }
    );
    expect(cleanedPhoto1.status).toBe(404);

    // Now deleting the last remaining resource referencing photo2Asset frees it too!
    const delSharedRes = await resourceDelete(
      new Request(`http://localhost:3000/api/resources/${sharedResourceId}`, {
        method: 'DELETE',
        headers: { cookie: editorCookie, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: sharedResourceId }) }
    );
    expect(delSharedRes.status).toBe(204);

    const cleanedPhoto2 = await mediaGet(
      new Request(`http://localhost:3000/api/media/${photo2Asset.id}`),
      { params: Promise.resolve({ id: photo2Asset.id }) }
    );
    expect(cleanedPhoto2.status).toBe(404);
  });

  it('meets < 250ms p95 latency target on GET /api/resources and GET /api/projects', async () => {
    const resourceTimings: number[] = [];
    const projectTimings: number[] = [];

    for (let i = 0; i < 30; i += 1) {
      const rStart = performance.now();
      const rRes = await resourcesListGet(new Request('http://localhost:3000/api/resources'));
      expect(rRes.status).toBe(200);
      resourceTimings.push(performance.now() - rStart);

      const pStart = performance.now();
      const pRes = await projectsListGet(new Request('http://localhost:3000/api/projects'));
      expect(pRes.status).toBe(200);
      projectTimings.push(performance.now() - pStart);
    }

    resourceTimings.sort((a, b) => a - b);
    projectTimings.sort((a, b) => a - b);

    expect(resourceTimings[Math.floor(resourceTimings.length * 0.95)] ?? 0).toBeLessThan(250);
    expect(projectTimings[Math.floor(projectTimings.length * 0.95)] ?? 0).toBeLessThan(250);
  });
});
