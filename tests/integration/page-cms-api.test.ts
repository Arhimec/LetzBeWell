import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { GET as pagesListGet, POST as pagesCreatePost } from '@/app/api/pages/route';
import { GET as navPagesGet } from '@/app/api/pages/nav/route';
import {
  DELETE as pageDelete,
  GET as pageGet,
  PATCH as pagePatch,
} from '@/app/api/pages/[slugOrId]/route';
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

describe('Page & Section CMS API Integration', () => {
  let tmpRoot: string;
  let editorCookie: string;

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-cms-int-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'cms.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    resetCachedDatabase();
    getSharedRateLimiter().reset();

    await createAuthService().bootstrapEditor({
      email: 'editor@letzbewell.lu',
      password: 'CmsPassword2026!',
      displayName: 'CMS Editor',
    });

    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'CmsPassword2026!' }),
      })
    );
    editorCookie = extractCookiePair(loginRes.headers.get('set-cookie'));
  });

  afterAll(async () => {
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('idempotently seeds core prototype pages (home, about, team with HL initials)', async () => {
    const { seedInitialPages } = createPageCmsServices();
    const first = await seedInitialPages();
    expect(first.seededSlugs).toEqual(['home', 'about', 'team']);

    // Re-running seed does not duplicate or overwrite
    const second = await seedInitialPages();
    expect(second.seededSlugs).toEqual([]);

    const teamRes = await pageGet(new Request('http://localhost:3000/api/pages/team'), {
      params: Promise.resolve({ slugOrId: 'team' }),
    });
    expect(teamRes.status).toBe(200);
    const teamJson = (await teamRes.json()) as {
      page: { sections: Array<{ content: { members: Array<{ name: string; initials: string }> } }> };
    };
    const hanna = teamJson.page.sections[0]?.content.members.find(
      (m) => m.name === 'Hanna Lindqvist'
    );
    expect(hanna?.initials).toBe('HL');

    const navRes = await navPagesGet();
    const navJson = (await navRes.json()) as { items: Array<{ slug: string }> };
    expect(navJson.items.map((p) => p.slug)).toEqual(['home', 'about', 'team']);
  });

  it('creates, updates, enforces slug uniqueness/system guard, and cascade-deletes pages live', async () => {
    // Create custom page with auto-slugify
    const createRes = await pagesCreatePost(
      new Request('http://localhost:3000/api/pages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          title: 'Volunteer With Us!',
          description: 'Join LetzBeWell volunteers across Luxembourg.',
          showInNav: true,
          navOrder: 5,
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const created = (await createRes.json()) as { page: { id: string; slug: string } };
    expect(created.page.slug).toBe('volunteer-with-us');

    // Duplicate slug returns 409
    const dupRes = await pagesCreatePost(
      new Request('http://localhost:3000/api/pages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ title: 'Volunteer With Us!' }),
      })
    );
    expect(dupRes.status).toBe(409);

    // Rename & hide from nav live
    const patchRes = await pagePatch(
      new Request(`http://localhost:3000/api/pages/${created.page.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ title: 'Become a Volunteer', showInNav: false }),
      }),
      { params: Promise.resolve({ slugOrId: created.page.id }) }
    );
    expect(patchRes.status).toBe(200);
    const patched = (await patchRes.json()) as { page: { title: string; showInNav: boolean } };
    expect(patched.page.title).toBe('Become a Volunteer');
    expect(patched.page.showInNav).toBe(false);

    // Protected root home page cannot be deleted (400)
    const delHomeRes = await pageDelete(
      new Request('http://localhost:3000/api/pages/home', {
        method: 'DELETE',
        headers: { cookie: editorCookie, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ slugOrId: 'home' }) }
    );
    expect(delHomeRes.status).toBe(400);

    // Delete custom page succeeds (204) and returns 404 on subsequent GET
    const delRes = await pageDelete(
      new Request(`http://localhost:3000/api/pages/${created.page.id}`, {
        method: 'DELETE',
        headers: { cookie: editorCookie, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ slugOrId: created.page.id }) }
    );
    expect(delRes.status).toBe(204);

    const missingRes = await pageGet(
      new Request('http://localhost:3000/api/pages/volunteer-with-us'),
      { params: Promise.resolve({ slugOrId: 'volunteer-with-us' }) }
    );
    expect(missingRes.status).toBe(404);
  });

  it('adds, inserts mid-page, edits, atomically reorders, and deletes sections with order compaction', async () => {
    const pageRes = await pagesCreatePost(
      new Request('http://localhost:3000/api/pages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ title: 'Schools Guide' }),
      })
    );
    const { page } = (await pageRes.json()) as { page: { id: string; slug: string } };

    // Add Section A
    const secARes = await sectionAddPost(
      new Request(`http://localhost:3000/api/pages/${page.slug}/sections`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          blockType: 'rich_text',
          content: { heading: 'Section A', bodyHtml: '<p>First</p>', tone: 'amber' },
        }),
      }),
      { params: Promise.resolve({ slugOrId: page.slug }) }
    );
    expect(secARes.status).toBe(201);
    const secA = ((await secARes.json()) as { section: { id: string } }).section;

    // Add Section C
    const secCRes = await sectionAddPost(
      new Request(`http://localhost:3000/api/pages/${page.slug}/sections`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          blockType: 'cta_banner',
          content: {
            heading: 'Section C',
            body: 'Book a school atelier.',
            primaryCta: { label: 'Contact', href: '/contact' },
            tone: 'mint',
          },
        }),
      }),
      { params: Promise.resolve({ slugOrId: page.slug }) }
    );
    const secC = ((await secCRes.json()) as { section: { id: string } }).section;

    // Insert Section B directly after Section A
    const secBRes = await sectionAddPost(
      new Request(`http://localhost:3000/api/pages/${page.slug}/sections`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          blockType: 'rich_text',
          insertAfterSectionId: secA.id,
          content: { heading: 'Section B', bodyHtml: '<p>Middle</p>', tone: 'neutral' },
        }),
      }),
      { params: Promise.resolve({ slugOrId: page.slug }) }
    );
    const secBData = (await secBRes.json()) as {
      section: { id: string; sortOrder: number };
      sections: Array<{ id: string; sortOrder: number }>;
    };
    expect(secBData.section.sortOrder).toBe(1);
    expect(secBData.sections.map((s) => s.id)).toEqual([secA.id, secBData.section.id, secC.id]);

    // Edit Section B live
    const editBRes = await sectionPatch(
      new Request(`http://localhost:3000/api/sections/${secBData.section.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          content: { heading: 'Section B Updated', bodyHtml: '<p>Edited live!</p>', tone: 'coral' },
        }),
      }),
      { params: Promise.resolve({ id: secBData.section.id }) }
    );
    expect(editBRes.status).toBe(200);

    // Reject incomplete reorder list (400)
    const badReorderRes = await sectionsReorderPut(
      new Request(`http://localhost:3000/api/pages/${page.slug}/sections/reorder`, {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ orderedSectionIds: [secC.id, secA.id] }),
      }),
      { params: Promise.resolve({ slugOrId: page.slug }) }
    );
    expect(badReorderRes.status).toBe(400);

    // Valid atomic reorder: C, A, B
    const reorderRes = await sectionsReorderPut(
      new Request(`http://localhost:3000/api/pages/${page.slug}/sections/reorder`, {
        method: 'PUT',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ orderedSectionIds: [secC.id, secA.id, secBData.section.id] }),
      }),
      { params: Promise.resolve({ slugOrId: page.slug }) }
    );
    expect(reorderRes.status).toBe(200);
    const reordered = (await reorderRes.json()) as {
      sections: Array<{ id: string; sortOrder: number }>;
    };
    expect(reordered.sections.map((s) => s.id)).toEqual([secC.id, secA.id, secBData.section.id]);

    // Delete middle section (secA) and confirm contiguous compaction (0, 1)
    const delSecRes = await sectionDelete(
      new Request(`http://localhost:3000/api/sections/${secA.id}`, {
        method: 'DELETE',
        headers: { cookie: editorCookie, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: secA.id }) }
    );
    expect(delSecRes.status).toBe(200);
    const afterDel = (await delSecRes.json()) as {
      sections: Array<{ id: string; sortOrder: number }>;
    };
    expect(afterDel.sections.map((s) => [s.id, s.sortOrder])).toEqual([
      [secC.id, 0],
      [secBData.section.id, 1],
    ]);

    // Verify pages summary list reports accurate section count
    const listRes = await pagesListGet();
    const listJson = (await listRes.json()) as {
      items: Array<{ slug: string; sectionCount: number }>;
    };
    const schoolsSummary = listJson.items.find((p) => p.slug === 'schools-guide');
    expect(schoolsSummary?.sectionCount).toBe(2);
  });

  it('meets < 250ms p95 latency target on public page fetches', async () => {
    const timings: number[] = [];
    for (let i = 0; i < 30; i += 1) {
      const start = performance.now();
      const res = await pageGet(new Request('http://localhost:3000/api/pages/home'), {
        params: Promise.resolve({ slugOrId: 'home' }),
      });
      expect(res.status).toBe(200);
      timings.push(performance.now() - start);
    }
    timings.sort((a, b) => a - b);
    const p95 = timings[Math.floor(timings.length * 0.95)] ?? 0;
    expect(p95).toBeLessThan(250);
  });
});
