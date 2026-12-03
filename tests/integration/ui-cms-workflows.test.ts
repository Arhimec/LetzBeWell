import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { POST as logoutPost } from '@/app/api/auth/logout/route';
import { GET as sessionGet } from '@/app/api/auth/session/route';
import { POST as pageCreatePost } from '@/app/api/pages/route';
import { GET as navPagesGet } from '@/app/api/pages/nav/route';
import { DELETE as pageDelete, GET as pageGet } from '@/app/api/pages/[slugOrId]/route';
import { POST as sectionAddPost } from '@/app/api/pages/[slugOrId]/sections/route';
import { PUT as sectionReorderPut } from '@/app/api/pages/[slugOrId]/sections/reorder/route';
import { DELETE as sectionDelete, PATCH as sectionPatch } from '@/app/api/sections/[id]/route';
import { SectionRenderer } from '@/components/cms/SectionRenderer';
import { buildSiteNavItems } from '@/components/shell/navigation';
import { resetCachedDatabase } from '@/db/client';
import { createAuthService, getSharedRateLimiter } from '@/modules/auth-media';
import { createPageCmsServices, type NavPageDTO, type PageWithSectionsDTO } from '@/modules/page-cms';

function extractCookiePair(setCookie: string | null): string {
  if (!setCookie) throw new Error('Expected Set-Cookie header');
  return setCookie.split(';')[0] ?? '';
}

describe('End-to-End Editor Self-Service CMS UI Workflow', () => {
  let tmpRoot: string;

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-ui-e2e-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'ui-e2e.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    process.env.TRUST_PROXY = 'true';
    resetCachedDatabase();
    getSharedRateLimiter().reset();

    await createAuthService().bootstrapEditor({
      email: 'staff@letzbewell.lu',
      password: 'StaffEditor2026!',
      displayName: 'Claire Staff',
    });
    await createPageCmsServices().seedInitialPages();
  });

  afterAll(async () => {
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('completes login -> create page -> add/edit/reorder/delete sections -> render live -> delete page -> logout', async () => {
    // 1. Editor signs in
    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'staff@letzbewell.lu', password: 'StaffEditor2026!' }),
      })
    );
    expect(loginRes.status).toBe(200);
    const cookie = extractCookiePair(loginRes.headers.get('set-cookie'));

    // 2. Editor creates a custom page in Page Manager
    const createPageRes = await pageCreatePost(
      new Request('http://localhost:3000/api/pages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          title: 'Volunteer With Us',
          slug: 'volunteer-with-us',
          showInNav: true,
        }),
      })
    );
    expect(createPageRes.status).toBe(201);
    const createdPage = ((await createPageRes.json()) as { page: PageWithSectionsDTO }).page;

    // 3. Site navigation immediately includes the new page
    const navRes = await navPagesGet();
    const navJson = (await navRes.json()) as { items: NavPageDTO[] };
    const navLinks = buildSiteNavItems(navJson.items);
    expect(navLinks.some((item) => item.href === '/volunteer-with-us')).toBe(true);

    // 4. Add two sections (rich_text and cta_banner)
    const addSec1 = await sectionAddPost(
      new Request(`http://localhost:3000/api/pages/${createdPage.id}/sections`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie, origin: 'http://localhost:3000' },
        body: JSON.stringify({
          blockType: 'rich_text',
          content: {
            eyebrow: 'Join Us',
            heading: 'Why Volunteer?',
            bodyHtml: '<p>Help families thrive across Luxembourg.</p>',
            tone: 'amber',
          },
        }),
      }),
      { params: Promise.resolve({ slugOrId: createdPage.id }) }
    );
    expect(addSec1.status).toBe(201);
    const sec1Id = ((await addSec1.json()) as { section: { id: string } }).section.id;

    const addSec2 = await sectionAddPost(
      new Request(`http://localhost:3000/api/pages/${createdPage.id}/sections`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie, origin: 'http://localhost:3000' },
        body: JSON.stringify({
          blockType: 'cta_banner',
          content: {
            heading: 'Apply Today',
            body: 'Send us a quick message to get started.',
            primaryCta: { label: 'Contact Us', href: '/contact' },
            tone: 'mint',
          },
        }),
      }),
      { params: Promise.resolve({ slugOrId: createdPage.id }) }
    );
    expect(addSec2.status).toBe(201);
    const sec2Id = ((await addSec2.json()) as { section: { id: string } }).section.id;

    // 5. Edit first section live
    const patchRes = await sectionPatch(
      new Request(`http://localhost:3000/api/sections/${sec1Id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', cookie, origin: 'http://localhost:3000' },
        body: JSON.stringify({
          content: {
            eyebrow: 'Join Us',
            heading: 'Why Volunteer in Luxembourg?',
            bodyHtml: '<p>Updated live by non-technical staff.</p>',
            tone: 'amber',
          },
        }),
      }),
      { params: Promise.resolve({ id: sec1Id }) }
    );
    expect(patchRes.status).toBe(200);

    // 6. Reorder sections so CTA banner comes first
    const reorderRes = await sectionReorderPut(
      new Request(`http://localhost:3000/api/pages/${createdPage.id}/sections/reorder`, {
        method: 'PUT',
        headers: { 'content-type': 'application/json', cookie, origin: 'http://localhost:3000' },
        body: JSON.stringify({ orderedSectionIds: [sec2Id, sec1Id] }),
      }),
      { params: Promise.resolve({ slugOrId: createdPage.id }) }
    );
    expect(reorderRes.status).toBe(200);

    // 7. Fetch public page and render via SectionRenderer to verify live output & order
    const publicRes = await pageGet(
      new Request('http://localhost:3000/api/pages/volunteer-with-us'),
      { params: Promise.resolve({ slugOrId: 'volunteer-with-us' }) }
    );
    expect(publicRes.status).toBe(200);
    const livePage = ((await publicRes.json()) as { page: PageWithSectionsDTO }).page;
    expect(livePage.sections.map((s) => s.id)).toEqual([sec2Id, sec1Id]);

    const renderedHtml = livePage.sections
      .map((section) => renderToStaticMarkup(React.createElement(SectionRenderer, { section })))
      .join('');
    expect(renderedHtml).toContain('Apply Today');
    expect(renderedHtml).toContain('Why Volunteer in Luxembourg?');
    expect(renderedHtml.indexOf('Apply Today')).toBeLessThan(
      renderedHtml.indexOf('Why Volunteer in Luxembourg?')
    );

    // 8. Delete one section and then delete the entire custom page
    const delSecRes = await sectionDelete(
      new Request(`http://localhost:3000/api/sections/${sec2Id}`, {
        method: 'DELETE',
        headers: { cookie, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: sec2Id }) }
    );
    expect(delSecRes.status).toBe(200);

    const delPageRes = await pageDelete(
      new Request(`http://localhost:3000/api/pages/${createdPage.id}`, {
        method: 'DELETE',
        headers: { cookie, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ slugOrId: createdPage.id }) }
    );
    expect(delPageRes.status).toBe(204);

    // 9. Log out (header or footer) and verify session is cleared
    const logoutRes = await logoutPost(
      new Request('http://localhost:3000/api/auth/logout', {
        method: 'POST',
        headers: { cookie, origin: 'http://localhost:3000' },
      })
    );
    expect(logoutRes.status).toBe(204);

    const sessionRes = await sessionGet(
      new Request('http://localhost:3000/api/auth/session', { headers: { cookie } })
    );
    const sessionJson = (await sessionRes.json()) as { authenticated: boolean };
    expect(sessionJson.authenticated).toBe(false);
  });

  it('allows Editors to add, replace, and clear custom photos on existing seeded page sections', async () => {
    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'staff@letzbewell.lu', password: 'StaffEditor2026!' }),
      })
    );
    expect(loginRes.status).toBe(200);
    const cookie = extractCookiePair(loginRes.headers.get('set-cookie'));

    const homeRes = await pageGet(new Request('http://localhost:3000/api/pages/home'), {
      params: Promise.resolve({ slugOrId: 'home' }),
    });
    expect(homeRes.status).toBe(200);
    const homePage = ((await homeRes.json()) as { page: PageWithSectionsDTO }).page;
    const heroSection = homePage.sections.find((s) => s.blockType === 'hero');
    expect(heroSection).toBeDefined();

    // 1. Upload/attach custom hero photo on existing Home hero section
    const mediaId = '550e8400-e29b-41d4-a716-446655440000';
    const mediaUrl = `/api/media/${mediaId}`;
    const attachRes = await sectionPatch(
      new Request(`http://localhost:3000/api/sections/${heroSection!.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', cookie, origin: 'http://localhost:3000' },
        body: JSON.stringify({
          content: {
            ...heroSection!.content,
            imageUrl: mediaUrl,
            imageMediaId: mediaId,
            imageAlt: 'Community celebration photo',
          },
        }),
      }),
      { params: Promise.resolve({ id: heroSection!.id }) }
    );
    expect(attachRes.status).toBe(200);
    const updatedHero = ((await attachRes.json()) as { section: PageWithSectionsDTO['sections'][number] }).section;
    const htmlWithPhoto = renderToStaticMarkup(
      React.createElement(SectionRenderer, { section: updatedHero })
    );
    expect(htmlWithPhoto).toContain(mediaUrl);
    expect(htmlWithPhoto).toContain('Community celebration photo');

    // 2. Clear custom hero photo and verify graceful fallback to official LetzBeWell logo
    const clearRes = await sectionPatch(
      new Request(`http://localhost:3000/api/sections/${heroSection!.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', cookie, origin: 'http://localhost:3000' },
        body: JSON.stringify({
          content: {
            ...heroSection!.content,
            imageUrl: '',
            imageMediaId: '',
            imageAlt: '',
          },
        }),
      }),
      { params: Promise.resolve({ id: heroSection!.id }) }
    );
    expect(clearRes.status).toBe(200);
    const clearedHero = ((await clearRes.json()) as { section: PageWithSectionsDTO['sections'][number] }).section;
    const htmlFallback = renderToStaticMarkup(
      React.createElement(SectionRenderer, { section: clearedHero })
    );
    expect(htmlFallback).not.toContain(mediaUrl);
    expect(htmlFallback).toContain('/images/letzbewell-logo.jpg');
  });

  it('ships zero Tailwind CDN runtime scripts in production source files', async () => {
    const layoutSource = await fs.readFile(
      path.join(process.cwd(), 'src/app/layout.tsx'),
      'utf8'
    );
    expect(layoutSource).not.toContain('cdn.tailwindcss.com');
    expect(layoutSource).toContain('Bricolage_Grotesque');
    expect(layoutSource).toContain('DM_Sans');
  });
});
