import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { GET as contactInboxGet, POST as contactSubmitPost } from '@/app/api/contact/route';
import { POST as eventCreatePost } from '@/app/api/events/route';
import { GET as registrationsGet } from '@/app/api/events/[id]/registrations/route';
import { POST as eventRsvpPost } from '@/app/api/events/[id]/rsvp/route';
import {
  GET as inquiriesInboxGet,
  POST as inquirySubmitPost,
} from '@/app/api/program-inquiries/route';
import { GET as projectsListGet } from '@/app/api/projects/route';
import { POST as projectPhotoAttachPost } from '@/app/api/projects/[id]/photos/route';
import { POST as resourceCreatePost } from '@/app/api/resources/route';
import { addProgramToBasket } from '@/components/programs/inquiry-basket';
import { resetCachedDatabase } from '@/db/client';
import {
  createAuthService,
  createMediaService,
  getSharedRateLimiter,
} from '@/modules/auth-media';
import {
  createProgramAndContactServices,
  setMailTransportForTesting,
  type EventDTO,
  type EventRegistrationEntity,
  type ProgramInquiryEntity,
} from '@/modules/events-programs';
import { createResourcesShowcaseServices, type ResourceDTO } from '@/modules/resources-showcase';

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

describe('Bolt 007 End-to-End Engagement & Editor Inbox Workflows', () => {
  let tmpRoot: string;
  let editorCookie: string;
  let editorId: string;

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-b007-e2e-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'engagement.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    process.env.TRUST_PROXY = 'true';
    resetCachedDatabase();
    getSharedRateLimiter().reset();

    setMailTransportForTesting({
      sendMail: async () => ({ status: 'sent' }),
    });

    const { editor } = await createAuthService().bootstrapEditor({
      email: 'team@letzbewell.lu',
      password: 'EngagementEditor2026!',
      displayName: 'LetzBeWell Team',
    });
    editorId = editor.id;

    const loginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'team@letzbewell.lu', password: 'EngagementEditor2026!' }),
      })
    );
    editorCookie = extractCookiePair(loginRes.headers.get('set-cookie'));
  });

  afterAll(async () => {
    setMailTransportForTesting(null);
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('runs Events live seat countdown -> Full state (409) -> Registrants viewer flow', async () => {
    const createRes = await eventCreatePost(
      new Request('http://localhost:3000/api/events', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          title: 'Small Caregiver Circle',
          category: 'Adults',
          startsAt: '2027-03-10T18:00:00Z',
          endsAt: '2027-03-10T20:00:00Z',
          location: 'Bonnevoie',
          language: 'EN',
          priceLabel: 'Free',
          description: 'Intimate circle.',
          maxCapacity: 2,
        }),
      })
    );
    expect(createRes.status).toBe(201);
    const created = ((await createRes.json()) as { event: EventDTO }).event;

    // Guest reserves all 2 seats -> event becomes Full
    const rsvp1 = await eventRsvpPost(
      new Request(`http://localhost:3000/api/events/${created.id}/rsvp`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          fullName: 'Sophie Laurent',
          email: 'sophie@example.lu',
          seatsCount: 2,
        }),
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(rsvp1.status).toBe(201);
    const rsvp1Json = (await rsvp1.json()) as { event: EventDTO };
    expect(rsvp1Json.event.seatsRemaining).toBe(0);
    expect(rsvp1Json.event.isFull).toBe(true);

    // Second guest gets 409 Conflict cleanly
    const rsvp2 = await eventRsvpPost(
      new Request(`http://localhost:3000/api/events/${created.id}/rsvp`, {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          fullName: 'Late Guest',
          email: 'late@example.lu',
          seatsCount: 1,
        }),
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(rsvp2.status).toBe(409);

    // Editor opens Registrants drawer
    const regRes = await registrationsGet(
      new Request(`http://localhost:3000/api/events/${created.id}/registrations`, {
        headers: { cookie: editorCookie },
      }),
      { params: Promise.resolve({ id: created.id }) }
    );
    expect(regRes.status).toBe(200);
    const regJson = (await regRes.json()) as { registrations: EventRegistrationEntity[] };
    expect(regJson.registrations).toHaveLength(1);
    expect(regJson.registrations[0]?.fullName).toBe('Sophie Laurent');
  });

  it('runs Program Shop multi-group basket inquiry, Resources real download, Projects gallery, and Contact inbox', async () => {
    // 1. Program Shop multi-program inquiry across Kids + Workplaces
    const { seedInitialPrograms, programService } = createProgramAndContactServices();
    await seedInitialPrograms();
    const allPrograms = await programService.listPrograms();
    const kidsProg = allPrograms.find((p) => p.beneficiaryGroup === 'kids');
    const workProg = allPrograms.find((p) => p.beneficiaryGroup === 'workplaces');
    expect(kidsProg && workProg).toBeTruthy();

    let basket: string[] = [];
    basket = addProgramToBasket(basket, kidsProg!.id);
    basket = addProgramToBasket(basket, workProg!.id);

    const inqRes = await inquirySubmitPost(
      new Request('http://localhost:3000/api/program-inquiries', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          requesterName: 'Marc Weber',
          email: 'marc@luxorg.lu',
          organization: 'LuxOrg',
          groupSize: '30',
          message: 'Interested in both programs.',
          programIds: basket,
        }),
      })
    );
    expect(inqRes.status).toBe(201);

    const inqInbox = await inquiriesInboxGet(
      new Request('http://localhost:3000/api/program-inquiries', {
        headers: { cookie: editorCookie },
      })
    );
    expect(inqInbox.status).toBe(200);
    const inqList = ((await inqInbox.json()) as { items: ProgramInquiryEntity[] }).items;
    expect(inqList[0]?.selectedPrograms).toHaveLength(2);

    // 2. Resources file upload with special-character title & Projects gallery + Home featured feed
    const mediaService = createMediaService();
    const pdf = await mediaService.upload({
      buffer: VALID_PDF,
      originalFilename: 'oconnor-guide.pdf',
      declaredMime: 'application/pdf',
      uploadedBy: editorId,
    });
    const png = await mediaService.upload({
      buffer: VALID_PNG,
      originalFilename: 'project-photo.png',
      declaredMime: 'image/png',
      altText: 'Project workshop photo',
      uploadedBy: editorId,
    });

    const fileResourceRes = await resourceCreatePost(
      new Request('http://localhost:3000/api/resources', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({
          type: 'file',
          title: "O'Connor's Multilingual Guide",
          summary: 'Printable toolkit.',
          tag: 'Parents',
          mediaAssetId: pdf.id,
        }),
      })
    );
    expect(fileResourceRes.status).toBe(201);
    const fileRes = ((await fileResourceRes.json()) as { resource: ResourceDTO }).resource;
    expect(fileRes.downloadUrl).toBe(`/api/media/${pdf.id}?download=1`);

    const { seedInitialShowcase } = createResourcesShowcaseServices();
    await seedInitialShowcase();

    const featuredRes = await projectsListGet(
      new Request('http://localhost:3000/api/projects?featured=true')
    );
    const featured = ((await featuredRes.json()) as { items: Array<{ id: string }> }).items;
    expect(featured).toHaveLength(2);

    const attachPhotoRes = await projectPhotoAttachPost(
      new Request(`http://localhost:3000/api/projects/${featured[0]!.id}/photos`, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          cookie: editorCookie,
          origin: 'http://localhost:3000',
        },
        body: JSON.stringify({ mediaAssetId: png.id, caption: 'Opening session', setAsCover: true }),
      }),
      { params: Promise.resolve({ id: featured[0]!.id }) }
    );
    expect(attachPhotoRes.status).toBe(201);

    // 3. Contact submission + Staff Contact Inbox
    const contactRes = await contactSubmitPost(
      new Request('http://localhost:3000/api/contact', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({
          senderName: 'Elena K.',
          email: 'elena@example.lu',
          topic: 'Volunteering & Grants',
          message: 'Would love to volunteer in Esch-sur-Alzette.',
        }),
      })
    );
    expect(contactRes.status).toBe(201);

    const contactInboxRes = await contactInboxGet(
      new Request('http://localhost:3000/api/contact', {
        headers: { cookie: editorCookie },
      })
    );
    expect(contactInboxRes.status).toBe(200);
    const contactList = ((await contactInboxRes.json()) as { items: Array<{ senderName: string }> })
      .items;
    expect(contactList.some((m) => m.senderName === 'Elena K.')).toBe(true);
  });
});
