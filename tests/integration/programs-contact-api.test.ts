import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { GET as programsListGet, POST as programCreatePost } from '@/app/api/programs/route';
import {
  DELETE as programDelete,
  GET as programGet,
  PATCH as programPatch,
} from '@/app/api/programs/[id]/route';
import {
  GET as inquiriesListGet,
  POST as inquirySubmitPost,
} from '@/app/api/program-inquiries/route';
import { GET as contactListGet, POST as contactSubmitPost } from '@/app/api/contact/route';
import { resetCachedDatabase } from '@/db/client';
import { createAuthService, getSharedRateLimiter } from '@/modules/auth-media';
import {
  createProgramAndContactServices,
  setMailTransportForTesting,
  type TransactionalEmailMessage,
} from '@/modules/events-programs';

function extractCookiePair(setCookie: string | null): string {
  if (!setCookie) throw new Error('Expected Set-Cookie header');
  return setCookie.split(';')[0] ?? '';
}

describe('Programs Catalog, Multi-Program Inquiries & Contact API Integration', () => {
  let tmpRoot: string;
  let editorCookie: string;
  const sentEmails: TransactionalEmailMessage[] = [];

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-prog-int-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'programs.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    process.env.TRUST_PROXY = 'true';
    resetCachedDatabase();
    getSharedRateLimiter().reset();

    await createAuthService().bootstrapEditor({
      email: 'editor@letzbewell.lu',
      password: 'ProgramEditor2026!',
      displayName: 'Program Editor',
    });

    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'ProgramEditor2026!' }),
      })
    );
    editorCookie = extractCookiePair(loginRes.headers.get('set-cookie'));
  });

  beforeEach(() => {
    getSharedRateLimiter().reset();
    sentEmails.length = 0;
    setMailTransportForTesting({
      sendMail: async (msg) => {
        sentEmails.push(msg);
        return { status: 'sent' };
      },
    });
  });

  afterAll(async () => {
    setMailTransportForTesting(null);
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('idempotently seeds all 12 prototype beneficiary programs and filters by group', async () => {
    const { seedInitialPrograms } = createProgramAndContactServices();
    expect((await seedInitialPrograms()).seededCount).toBe(12);
    expect((await seedInitialPrograms()).seededCount).toBe(0);

    const allRes = await programsListGet(new Request('http://localhost:3000/api/programs'));
    expect(allRes.status).toBe(200);
    const allJson = (await allRes.json()) as { items: Array<{ beneficiaryGroup: string }> };
    expect(allJson.items).toHaveLength(12);

    const workRes = await programsListGet(
      new Request('http://localhost:3000/api/programs?group=workplaces')
    );
    expect(workRes.status).toBe(200);
    const workJson = (await workRes.json()) as { items: Array<{ beneficiaryGroup: string }> };
    expect(workJson.items).toHaveLength(3);
    expect(workJson.items.every((p) => p.beneficiaryGroup === 'workplaces')).toBe(true);
  });

  it('supports Editor Program CRUD, multi-program inquiry with visitor+staff emails, and preserves snapshots after deletion', async () => {
    // Create 2 programs
    const createA = await programCreatePost(
      new Request('http://localhost:3000/api/programs', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          title: 'Seasonal School Empathy Lab',
          beneficiaryGroup: 'kids',
          summary: 'Interactive empathy workshop.',
          details: 'Full curriculum for cycles 2-4.',
          targetAudience: 'Primary Schools',
        }),
      })
    );
    expect(createA.status).toBe(201);
    const progA = ((await createA.json()) as { program: { id: string; title: string } }).program;

    const createB = await programCreatePost(
      new Request('http://localhost:3000/api/programs', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          title: 'Manager Burnout Clinic',
          beneficiaryGroup: 'workplaces',
          summary: 'Half-day leadership lab.',
          details: 'Covers psychological safety & working-parent flexibility.',
          targetAudience: 'HR & Team Leads',
        }),
      })
    );
    const progB = ((await createB.json()) as { program: { id: string } }).program;

    // Update progA title
    const patchRes = await programPatch(
      new Request(`http://localhost:3000/api/programs/${progA.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ title: 'Empathy & Resilience Lab' }),
      }),
      { params: Promise.resolve({ id: progA.id }) }
    );
    expect(patchRes.status).toBe(200);

    // Submit multi-program inquiry (inquiry only — no payment)
    const inqRes = await inquirySubmitPost(
      new Request('http://localhost:3000/api/program-inquiries', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          requesterName: 'Marc Schmit',
          email: 'marc@luxcompany.lu',
          organization: 'LuxCo',
          groupSize: '25 participants',
          message: 'Interested in running both programs in Q1.',
          programIds: [progA.id, progB.id],
        }),
      })
    );
    expect(inqRes.status).toBe(201);
    const inqJson = (await inqRes.json()) as {
      inquiry: {
        id: string;
        emailStatus: string;
        selectedPrograms: Array<{ programId: string; title: string }>;
      };
    };
    expect(inqJson.inquiry.emailStatus).toBe('sent');
    expect(inqJson.inquiry.selectedPrograms.map((p) => p.title)).toEqual([
      'Empathy & Resilience Lab',
      'Manager Burnout Clinic',
    ]);
    // Both visitor receipt + staff alert dispatched
    expect(sentEmails).toHaveLength(2);

    // Delete progA from catalog — must succeed cleanly without FK restriction (ADR-005)
    const delRes = await programDelete(
      new Request(`http://localhost:3000/api/programs/${progA.id}`, {
        method: 'DELETE',
        headers: { cookie: editorCookie, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: progA.id }) }
    );
    expect(delRes.status).toBe(204);

    // Verify deleted program returns 404
    const getDeleted = await programGet(
      new Request(`http://localhost:3000/api/programs/${progA.id}`),
      { params: Promise.resolve({ id: progA.id }) }
    );
    expect(getDeleted.status).toBe(404);

    // Historical inquiry in Editor inbox STILL preserves snapshotted title of deleted progA
    const inboxRes = await inquiriesListGet(
      new Request('http://localhost:3000/api/program-inquiries', {
        headers: { cookie: editorCookie },
      })
    );
    expect(inboxRes.status).toBe(200);
    const inboxJson = (await inboxRes.json()) as {
      items: Array<{ id: string; selectedPrograms: Array<{ title: string }> }>;
    };
    const saved = inboxJson.items.find((i) => i.id === inqJson.inquiry.id);
    expect(saved?.selectedPrograms.map((p) => p.title)).toContain('Empathy & Resilience Lab');

    // New inquiry referencing now-deleted progA is cleanly rejected with 400
    const staleInq = await inquirySubmitPost(
      new Request('http://localhost:3000/api/program-inquiries', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          requesterName: 'Late Visitor',
          email: 'late@example.lu',
          message: 'Please book this.',
          programIds: [progA.id],
        }),
      })
    );
    expect(staleInq.status).toBe(400);
  });

  it('persists contact messages, sends staff SMTP alert with Reply-To, and handles SMTP outage gracefully', async () => {
    const contactRes = await contactSubmitPost(
      new Request('http://localhost:3000/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          senderName: 'Anne-Marie K.',
          email: 'anne@example.lu',
          topic: 'Kids & Schools',
          message: 'Would love to collaborate with our commune Maison Relais.',
        }),
      })
    );
    expect(contactRes.status).toBe(201);
    expect(sentEmails).toHaveLength(1);
    expect(sentEmails[0]?.replyTo).toBe('anne@example.lu');

    // Oversized message (> 5,000 chars) rejected with 400
    const tooLongRes = await contactSubmitPost(
      new Request('http://localhost:3000/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          senderName: 'Long Sender',
          email: 'long@example.lu',
          topic: 'General',
          message: 'x'.repeat(5001),
        }),
      })
    );
    expect(tooLongRes.status).toBe(400);

    // SMTP outage still persists message with emailStatus='failed'
    setMailTransportForTesting({
      sendMail: async () => {
        throw new Error('SMTP 503 unavailable');
      },
    });
    const resilientRes = await contactSubmitPost(
      new Request('http://localhost:3000/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          senderName: 'Resilient Sender',
          email: 'resilient@example.lu',
          topic: 'General',
          message: 'Still saves even if mail server is down.',
        }),
      })
    );
    expect(resilientRes.status).toBe(201);
    const resilientJson = (await resilientRes.json()) as {
      contactMessage: { emailStatus: string };
    };
    expect(resilientJson.contactMessage.emailStatus).toBe('failed');

    // Editor inbox lists both persisted messages
    const inboxRes = await contactListGet(
      new Request('http://localhost:3000/api/contact', {
        headers: { cookie: editorCookie },
      })
    );
    expect(inboxRes.status).toBe(200);
    const inboxJson = (await inboxRes.json()) as { items: Array<{ senderName: string }> };
    expect(inboxJson.items.length).toBeGreaterThanOrEqual(2);
  });

  it('meets < 250ms p95 latency target on GET /api/programs', async () => {
    const timings: number[] = [];
    for (let i = 0; i < 30; i += 1) {
      const start = performance.now();
      const res = await programsListGet(new Request('http://localhost:3000/api/programs'));
      expect(res.status).toBe(200);
      timings.push(performance.now() - start);
    }
    timings.sort((a, b) => a - b);
    expect(timings[Math.floor(timings.length * 0.95)] ?? 0).toBeLessThan(250);
  });
});
