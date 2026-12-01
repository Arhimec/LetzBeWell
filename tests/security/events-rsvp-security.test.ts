import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { POST as eventCreatePost } from '@/app/api/events/route';
import { DELETE as eventDelete, PATCH as eventPatch } from '@/app/api/events/[id]/route';
import { POST as eventRsvpPost } from '@/app/api/events/[id]/rsvp/route';
import { GET as registrationsGet } from '@/app/api/events/[id]/registrations/route';
import { resetCachedDatabase } from '@/db/client';
import { createAuthService, getSharedRateLimiter } from '@/modules/auth-media';
import {
  setMailTransportForTesting,
  type TransactionalEmailMessage,
} from '@/modules/events-programs';

function extractCookiePair(setCookie: string | null): string {
  if (!setCookie) throw new Error('Expected Set-Cookie header');
  return setCookie.split(';')[0] ?? '';
}

describe('Events & RSVP Security Controls', () => {
  let tmpRoot: string;
  let editorCookie: string;
  let seededEventId: string;
  const capturedEmails: TransactionalEmailMessage[] = [];

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-evt-sec-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'evt-sec.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    process.env.TRUST_PROXY = 'true';
    resetCachedDatabase();
    getSharedRateLimiter().reset();

    await createAuthService().bootstrapEditor({
      email: 'editor@letzbewell.lu',
      password: 'SecEventPass2026!',
      displayName: 'Event Security Editor',
    });

    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'SecEventPass2026!' }),
      })
    );
    editorCookie = extractCookiePair(loginRes.headers.get('set-cookie'));

    const createRes = await eventCreatePost(
      new Request('http://localhost:3000/api/events', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          title: 'Security Workshop',
          category: 'Workplace',
          startsAt: '2027-05-01T10:00:00Z',
          endsAt: '2027-05-01T12:00:00Z',
          location: 'Kirchberg',
          maxCapacity: 50,
        }),
      })
    );
    seededEventId = ((await createRes.json()) as { event: { id: string } }).event.id;
  });

  beforeEach(() => {
    getSharedRateLimiter().reset();
    capturedEmails.length = 0;
    setMailTransportForTesting({
      sendMail: async (msg) => {
        capturedEmails.push(msg);
        return { status: 'sent' };
      },
    });
  });

  afterAll(async () => {
    setMailTransportForTesting(null);
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('rejects unauthenticated access (401) to Editor event mutations and attendee lists', async () => {
    const createRes = await eventCreatePost(
      new Request('http://localhost:3000/api/events', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          title: 'Unauthorized',
          category: 'Kids',
          startsAt: '2027-06-01T10:00:00Z',
          endsAt: '2027-06-01T11:00:00Z',
          location: 'Lux',
          maxCapacity: 10,
        }),
      })
    );
    expect(createRes.status).toBe(401);

    const patchRes = await eventPatch(
      new Request(`http://localhost:3000/api/events/${seededEventId}`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ title: 'Tampered' }),
      }),
      { params: Promise.resolve({ id: seededEventId }) }
    );
    expect(patchRes.status).toBe(401);

    const delRes = await eventDelete(
      new Request(`http://localhost:3000/api/events/${seededEventId}`, {
        method: 'DELETE',
        headers: { origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: seededEventId }) }
    );
    expect(delRes.status).toBe(401);

    const regRes = await registrationsGet(
      new Request(`http://localhost:3000/api/events/${seededEventId}/registrations`),
      { params: Promise.resolve({ id: seededEventId }) }
    );
    expect(regRes.status).toBe(401);
  });

  it('rejects cross-origin RSVP & Editor mutations with 403 CSRF error', async () => {
    const csrfRsvp = await eventRsvpPost(
      new Request(`http://localhost:3000/api/events/${seededEventId}/rsvp`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
        body: JSON.stringify({ fullName: 'Eve', email: 'eve@example.lu', seatsCount: 1 }),
      }),
      { params: Promise.resolve({ id: seededEventId }) }
    );
    expect(csrfRsvp.status).toBe(403);
  });

  it('enforces RSVP IP rate limit (429 + Retry-After) and HTML-escapes malicious guest names in confirmation emails', async () => {
    // First RSVP with HTML injection payload in fullName
    const xssRsvp = await eventRsvpPost(
      new Request(`http://localhost:3000/api/events/${seededEventId}/rsvp`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
          'x-forwarded-for': '203.0.113.88',
        },
        body: JSON.stringify({
          fullName: '<script>alert(1)</script>Guest',
          email: 'safe@example.lu',
          seatsCount: 1,
        }),
      }),
      { params: Promise.resolve({ id: seededEventId }) }
    );
    expect(xssRsvp.status).toBe(201);
    expect(capturedEmails[0]?.html).not.toContain('<script>');
    expect(capturedEmails[0]?.html).toContain('&lt;script&gt;');

    // Exhaust remaining 14 requests in the 15-request window
    for (let i = 0; i < 14; i += 1) {
      const res = await eventRsvpPost(
        new Request(`http://localhost:3000/api/events/${seededEventId}/rsvp`, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            origin: 'http://localhost:3000',
            'x-forwarded-for': '203.0.113.88',
          },
          body: JSON.stringify({
            fullName: `Guest ${i}`,
            email: `g${i}@example.lu`,
            seatsCount: 1,
          }),
        }),
        { params: Promise.resolve({ id: seededEventId }) }
      );
      expect(res.status).toBe(201);
    }

    // 16th request from same IP must be rate-limited (429)
    const blocked = await eventRsvpPost(
      new Request(`http://localhost:3000/api/events/${seededEventId}/rsvp`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
          'x-forwarded-for': '203.0.113.88',
        },
        body: JSON.stringify({ fullName: 'Spam', email: 'spam@example.lu', seatsCount: 1 }),
      }),
      { params: Promise.resolve({ id: seededEventId }) }
    );
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('retry-after'))).toBeGreaterThan(0);
  });
});
