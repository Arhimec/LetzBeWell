import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { POST as programCreatePost } from '@/app/api/programs/route';
import { DELETE as programDelete, PATCH as programPatch } from '@/app/api/programs/[id]/route';
import {
  GET as inquiriesListGet,
  POST as inquirySubmitPost,
} from '@/app/api/program-inquiries/route';
import { GET as contactListGet, POST as contactSubmitPost } from '@/app/api/contact/route';
import { resetCachedDatabase } from '@/db/client';
import { getSharedRateLimiter } from '@/modules/auth-media';
import {
  createProgramAndContactServices,
  setMailTransportForTesting,
} from '@/modules/events-programs';

describe('Programs, Inquiries & Contact Security Controls', () => {
  let tmpRoot: string;
  let seededProgramId: string;

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-prog-sec-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'prog-sec.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    process.env.TRUST_PROXY = 'true';
    resetCachedDatabase();

    const { seedInitialPrograms, programService } = createProgramAndContactServices();
    await seedInitialPrograms();
    const all = await programService.listPrograms();
    seededProgramId = all[0]?.id ?? '';
  });

  beforeEach(() => {
    getSharedRateLimiter().reset();
    setMailTransportForTesting({
      sendMail: async () => ({ status: 'logged' }),
    });
  });

  afterAll(async () => {
    setMailTransportForTesting(null);
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('rejects unauthenticated access (401) to Program mutations and Editor Inboxes', async () => {
    expect(
      (
        await programCreatePost(
          new Request('http://localhost:3000/api/programs', {
            method: 'POST',
            headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
            body: JSON.stringify({
              title: 'Unauth',
              beneficiaryGroup: 'kids',
              summary: 's',
              details: 'd',
              targetAudience: 't',
            }),
          })
        )
      ).status
    ).toBe(401);

    expect(
      (
        await programPatch(
          new Request(`http://localhost:3000/api/programs/${seededProgramId}`, {
            method: 'PATCH',
            headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
            body: JSON.stringify({ title: 'Tampered' }),
          }),
          { params: Promise.resolve({ id: seededProgramId }) }
        )
      ).status
    ).toBe(401);

    expect(
      (
        await programDelete(
          new Request(`http://localhost:3000/api/programs/${seededProgramId}`, {
            method: 'DELETE',
            headers: { origin: 'http://localhost:3000' },
          }),
          { params: Promise.resolve({ id: seededProgramId }) }
        )
      ).status
    ).toBe(401);

    expect(
      (await inquiriesListGet(new Request('http://localhost:3000/api/program-inquiries'))).status
    ).toBe(401);

    expect((await contactListGet(new Request('http://localhost:3000/api/contact'))).status).toBe(
      401
    );
  });

  it('rejects cross-origin CSRF submissions (403) and enforces IP rate limits (429) on inquiry & contact forms', async () => {
    const csrfRes = await inquirySubmitPost(
      new Request('http://localhost:3000/api/program-inquiries', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
        body: JSON.stringify({
          requesterName: 'Evil',
          email: 'evil@example.com',
          message: 'CSRF',
          programIds: [seededProgramId],
        }),
      })
    );
    expect(csrfRes.status).toBe(403);

    // Exhaust 10 contact requests from same IP
    for (let i = 0; i < 10; i += 1) {
      const res = await contactSubmitPost(
        new Request('http://localhost:3000/api/contact', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            origin: 'http://localhost:3000',
            'x-forwarded-for': '203.0.113.55',
          },
          body: JSON.stringify({
            senderName: `User ${i}`,
            email: `u${i}@example.lu`,
            topic: 'General',
            message: 'Hello',
          }),
        })
      );
      expect(res.status).toBe(201);
    }

    const blockedContact = await contactSubmitPost(
      new Request('http://localhost:3000/api/contact', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
          'x-forwarded-for': '203.0.113.55',
        },
        body: JSON.stringify({
          senderName: 'Spammer',
          email: 'spam@example.lu',
          topic: 'General',
          message: 'Spam',
        }),
      })
    );
    expect(blockedContact.status).toBe(429);
    expect(Number(blockedContact.headers.get('retry-after'))).toBeGreaterThan(0);
  });
});
