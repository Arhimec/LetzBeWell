import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { GET as pageGet } from '@/app/api/pages/[slugOrId]/route';
import { PATCH as sectionPatch } from '@/app/api/sections/[id]/route';
import {
  DELETE as typographyDelete,
  GET as typographyGet,
  PUT as typographyPut,
} from '@/app/api/site-settings/typography/route';
import { SectionRenderer } from '@/components/cms/SectionRenderer';
import { resetCachedDatabase } from '@/db/client';
import { createAuthService, getSharedRateLimiter } from '@/modules/auth-media';
import {
  DEFAULT_SITE_TYPOGRAPHY,
  createPageCmsServices,
  type PageWithSectionsDTO,
  type SiteTypographySettings,
} from '@/modules/page-cms';

function extractCookiePair(setCookie: string | null): string {
  if (!setCookie) throw new Error('Expected Set-Cookie header');
  return setCookie.split(';')[0] ?? '';
}

describe('Site-Wide & Per-Section Typography API Workflows', () => {
  let tmpRoot: string;

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-typography-api-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'typography.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    process.env.TRUST_PROXY = 'true';
    resetCachedDatabase();
    getSharedRateLimiter().reset();

    await createAuthService().bootstrapEditor({
      email: 'editor@letzbewell.lu',
      password: 'TypoEditor2026!',
      displayName: 'Typography Editor',
    });
    await createPageCmsServices().seedInitialPages();
  });

  afterAll(async () => {
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('serves defaults publicly, enforces auth/validation on writes, persists updates, and resets cleanly', async () => {
    // 1. Public GET returns defaults
    const initialRes = await typographyGet();
    expect(initialRes.status).toBe(200);
    const initialJson = (await initialRes.json()) as { typography: SiteTypographySettings };
    expect(initialJson.typography).toEqual(DEFAULT_SITE_TYPOGRAPHY);

    // 2. Unauthenticated PUT & DELETE rejected with 401
    const unauthPut = await typographyPut(
      new Request('http://localhost:3000/api/site-settings/typography', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ headingFont: 'lora' }),
      })
    );
    expect(unauthPut.status).toBe(401);

    const unauthDel = await typographyDelete(
      new Request('http://localhost:3000/api/site-settings/typography', {
        method: 'DELETE',
        headers: { origin: 'http://localhost:3000' },
      })
    );
    expect(unauthDel.status).toBe(401);

    // 3. Sign in as Editor
    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'TypoEditor2026!' }),
      })
    );
    expect(loginRes.status).toBe(200);
    const cookie = extractCookiePair(loginRes.headers.get('set-cookie'));

    // 4. Invalid payload rejected with 400
    const badRes = await typographyPut(
      new Request('http://localhost:3000/api/site-settings/typography', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', cookie, origin: 'http://localhost:3000' },
        body: JSON.stringify({
          ...DEFAULT_SITE_TYPOGRAPHY,
          headingColor: 'not-a-hex-color',
        }),
      })
    );
    expect(badRes.status).toBe(400);

    // 5. Valid PUT persists site-wide typography
    const customSettings: SiteTypographySettings = {
      headingFont: 'playfair-display',
      bodyFont: 'nunito',
      baseSize: 'lg',
      headingColor: '#114233',
      bodyColor: '#26221C',
      mutedColor: '#4B3602',
    };
    const saveRes = await typographyPut(
      new Request('http://localhost:3000/api/site-settings/typography', {
        method: 'PUT',
        headers: { 'content-type': 'application/json', cookie, origin: 'http://localhost:3000' },
        body: JSON.stringify(customSettings),
      })
    );
    expect(saveRes.status).toBe(200);
    const savedJson = (await saveRes.json()) as { typography: SiteTypographySettings };
    expect(savedJson.typography).toEqual(customSettings);

    const readBackRes = await typographyGet();
    const readBackJson = (await readBackRes.json()) as { typography: SiteTypographySettings };
    expect(readBackJson.typography).toEqual(customSettings);

    // 6. DELETE resets to brand defaults
    const resetRes = await typographyDelete(
      new Request('http://localhost:3000/api/site-settings/typography', {
        method: 'DELETE',
        headers: { cookie, origin: 'http://localhost:3000' },
      })
    );
    expect(resetRes.status).toBe(200);
    const resetJson = (await resetRes.json()) as { typography: SiteTypographySettings };
    expect(resetJson.typography).toEqual(DEFAULT_SITE_TYPOGRAPHY);

    // 7. Per-section typography override persists via PATCH /api/sections/[id] and clears cleanly
    const homeRes = await pageGet(new Request('http://localhost:3000/api/pages/home'), {
      params: Promise.resolve({ slugOrId: 'home' }),
    });
    const homePage = ((await homeRes.json()) as { page: PageWithSectionsDTO }).page;
    const hero = homePage.sections.find((s) => s.blockType === 'hero');
    expect(hero).toBeDefined();

    const patchRes = await sectionPatch(
      new Request(`http://localhost:3000/api/sections/${hero!.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', cookie, origin: 'http://localhost:3000' },
        body: JSON.stringify({
          content: {
            ...hero!.content,
            typography: {
              headingFont: 'lora',
              headingSize: 'xl',
              headingColor: '#541E1E',
              textColor: '#26221C',
            },
          },
        }),
      }),
      { params: Promise.resolve({ id: hero!.id }) }
    );
    expect(patchRes.status).toBe(200);
    const patchedSection = (
      (await patchRes.json()) as { section: PageWithSectionsDTO['sections'][number] }
    ).section;
    const styledHtml = renderToStaticMarkup(
      React.createElement(SectionRenderer, { section: patchedSection })
    );
    expect(styledHtml).toContain('lbw-section-styled');
    expect(styledHtml).toContain('--sec-heading-color:#541E1E');

    const clearRes = await sectionPatch(
      new Request(`http://localhost:3000/api/sections/${hero!.id}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', cookie, origin: 'http://localhost:3000' },
        body: JSON.stringify({
          content: {
            ...hero!.content,
            typography: {},
          },
        }),
      }),
      { params: Promise.resolve({ id: hero!.id }) }
    );
    expect(clearRes.status).toBe(200);
    const clearedSection = (
      (await clearRes.json()) as { section: PageWithSectionsDTO['sections'][number] }
    ).section;
    expect(clearedSection.content.typography).toBeUndefined();
  });
});
