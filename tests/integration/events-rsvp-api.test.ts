import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { GET as eventsListGet, POST as eventCreatePost } from '@/app/api/events/route';
import {
  DELETE as eventDelete,
  GET as eventGet,
  PATCH as eventPatch,
} from '@/app/api/events/[id]/route';
import { POST as eventRsvpPost } from '@/app/api/events/[id]/rsvp/route';
import { GET as registrationsGet } from '@/app/api/events/[id]/registrations/route';
import { resetCachedDatabase } from '@/db/client';
import { createAuthService, getSharedRateLimiter } from '@/modules/auth-media';
import {
  createEventServices,
  setMailTransportForTesting,
  type TransactionalEmailMessage,
} from '@/modules/events-programs';

function extractCookiePair(setCookie: string | null): string {
  if (!setCookie) throw new Error('Expected Set-Cookie header');
  return setCookie.split(';')[0] ?? '';
}

describe('Events, Atomic RSVP & SMTP Integration', () => {
  let tmpRoot: string;
  let editorCookie: string;
  const sentEmails: TransactionalEmailMessage[] = [];

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-evt-int-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'events.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    process.env.TRUST_PROXY = 'true';
    resetCachedDatabase();
    getSharedRateLimiter().reset();

    await createAuthService().bootstrapEditor({
      email: 'editor@letzbewell.lu',
      password: 'EventEditor2026!',
      displayName: 'Event Editor',
    });

    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'EventEditor2026!' }),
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

  it('idempotently seeds 5 prototype Luxembourg events and supports category + spotlight queries', async () => {
    const { seedInitialEvents } = createEventServices();
    expect((await seedInitialEvents()).seededCount).toBe(5);
    expect((await seedInitialEvents()).seededCount).toBe(0);

    const allRes = await eventsListGet(
      new Request('http://localhost:3000/api/events?spotlight=true')
    );
    expect(allRes.status).toBe(200);
    const allJson = (await allRes.json()) as {
      items: Array<{ id: string; title: string; category: string; startsAt: string }>;
      spotlight: { id: string; title: string; isFull: boolean } | null;
    };
    expect(allJson.items).toHaveLength(5);
    expect(allJson.spotlight).not.toBeNull();
    expect(allJson.spotlight?.isFull).toBe(false);
    expect(allJson.items.some((item) => item.id === allJson.spotlight?.id)).toBe(true);

    const kidsRes = await eventsListGet(
      new Request('http://localhost:3000/api/events?category=Kids')
    );
    const kidsJson = (await kidsRes.json()) as { items: Array<{ category: string }> };
    expect(kidsJson.items).toHaveLength(1);
    expect(kidsJson.items[0]?.category).toBe('Kids');
  });

  it('guarantees 0% overbooking under 10 concurrent guest RSVPs competing for 3 seats', async () => {
    const createRes = await eventCreatePost(
      new Request('http://localhost:3000/api/events', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          title: 'Intimate Caregiver Circle',
          category: 'Adults',
          startsAt: '2027-03-10T18:00:00Z',
          endsAt: '2027-03-10T20:00:00Z',
          location: 'Luxembourg City',
          maxCapacity: 3,
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const { event } = (await createRes.json()) as { event: { id: string } };

    // Fire 10 simultaneous 1-seat RSVP requests from distinct IPs
    const responses = await Promise.all(
      Array.from({ length: 10 }, (_, idx) =>
        eventRsvpPost(
          new Request(`http://localhost:3000/api/events/${event.id}/rsvp`, {
            method: 'POST',
            headers: {
              'content-type': 'application/json',
              origin: 'http://localhost:3000',
              'x-forwarded-for': `198.51.100.${idx + 1}`,
            },
            body: JSON.stringify({
              fullName: `Guest ${idx + 1}`,
              email: `guest${idx + 1}@example.lu`,
              seatsCount: 1,
            }),
          }),
          { params: Promise.resolve({ id: event.id }) }
        )
      )
    );

    const successes = responses.filter((r) => r.status === 201);
    const conflicts = responses.filter((r) => r.status === 409);

    expect(successes).toHaveLength(3);
    expect(conflicts).toHaveLength(7);
    expect(sentEmails).toHaveLength(3);

    // Confirm final DB state shows exact 3/3 full and 3 registrations
    const finalEventRes = await eventGet(
      new Request(`http://localhost:3000/api/events/${event.id}`),
      { params: Promise.resolve({ id: event.id }) }
    );
    const finalEventJson = (await finalEventRes.json()) as {
      event: { seatsReserved: number; seatsRemaining: number; isFull: boolean };
    };
    expect(finalEventJson.event.seatsReserved).toBe(3);
    expect(finalEventJson.event.seatsRemaining).toBe(0);
    expect(finalEventJson.event.isFull).toBe(true);

    // Editor cannot reduce maxCapacity below 3 reserved seats (400)
    const shrinkRes = await eventPatch(
      new Request(`http://localhost:3000/api/events/${event.id}`, {
        method: 'PATCH',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ maxCapacity: 2 }),
      }),
      { params: Promise.resolve({ id: event.id }) }
    );
    expect(shrinkRes.status).toBe(400);

    // Editor views attendee list
    const regListRes = await registrationsGet(
      new Request(`http://localhost:3000/api/events/${event.id}/registrations`, {
        headers: { cookie: editorCookie },
      }),
      { params: Promise.resolve({ id: event.id }) }
    );
    expect(regListRes.status).toBe(200);
    const regListJson = (await regListRes.json()) as {
      registrations: Array<{ emailStatus: string }>;
    };
    expect(regListJson.registrations).toHaveLength(3);
    expect(regListJson.registrations.every((r) => r.emailStatus === 'sent')).toBe(true);

    // Delete event succeeds (204)
    const delRes = await eventDelete(
      new Request(`http://localhost:3000/api/events/${event.id}`, {
        method: 'DELETE',
        headers: { cookie: editorCookie, origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: event.id }) }
    );
    expect(delRes.status).toBe(204);
  });

  it('persists guest RSVP cleanly with emailStatus="failed" when SMTP transport errors', async () => {
    setMailTransportForTesting({
      sendMail: async () => {
        throw new Error('SMTP connection timed out');
      },
    });

    const createRes = await eventCreatePost(
      new Request('http://localhost:3000/api/events', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          title: 'Resilient SMTP Test Workshop',
          category: 'Community',
          startsAt: '2027-04-01T10:00:00Z',
          endsAt: '2027-04-01T12:00:00Z',
          location: 'Esch-sur-Alzette',
          maxCapacity: 10,
        }),
      })
    );
    const { event } = (await createRes.json()) as { event: { id: string } };

    const rsvpRes = await eventRsvpPost(
      new Request(`http://localhost:3000/api/events/${event.id}/rsvp`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ fullName: 'Sophie Weber', email: 'sophie@example.lu', seatsCount: 2 }),
      }),
      { params: Promise.resolve({ id: event.id }) }
    );
    expect(rsvpRes.status).toBe(201);
    const body = (await rsvpRes.json()) as {
      event: { seatsReserved: number; seatsRemaining: number };
      registration: { emailStatus: string; emailError: string | null };
    };
    expect(body.event.seatsReserved).toBe(2);
    expect(body.event.seatsRemaining).toBe(8);
    expect(body.registration.emailStatus).toBe('failed');
    expect(body.registration.emailError).toContain('SMTP connection timed out');
  });

  it('meets < 250ms p95 latency target on GET /api/events', async () => {
    const timings: number[] = [];
    for (let i = 0; i < 30; i += 1) {
      const start = performance.now();
      const res = await eventsListGet(new Request('http://localhost:3000/api/events'));
      expect(res.status).toBe(200);
      timings.push(performance.now() - start);
    }
    timings.sort((a, b) => a - b);
    const p95 = timings[Math.floor(timings.length * 0.95)] ?? 0;
    expect(p95).toBeLessThan(250);
  });
});
