import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { POST as loginPost } from '@/app/api/auth/login/route';
import { GET as mediaListGet, POST as mediaUploadPost } from '@/app/api/media/route';
import { DELETE as mediaDelete } from '@/app/api/media/[id]/route';
import { resetCachedDatabase } from '@/db/client';
import {
  LocalDiskBlobStore,
  MediaService,
  createAuthService,
  getSharedRateLimiter,
  type MediaAssetRepository,
} from '@/modules/auth-media';

const PNG_BYTES = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00]);

describe('Auth & Media Security Controls', () => {
  let tmpRoot: string;

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-sec-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'sec.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.COOKIE_SECURE = 'false';
    process.env.TRUST_PROXY = 'true';
    resetCachedDatabase();

    await createAuthService().bootstrapEditor({
      email: 'editor@letzbewell.lu',
      password: 'ValidPassword2026!',
      displayName: 'Security Test Editor',
    });
  });

  beforeEach(() => {
    getSharedRateLimiter().reset();
  });

  afterAll(async () => {
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('rejects unauthenticated and tampered-cookie requests to protected media endpoints with 401', async () => {
    const listRes = await mediaListGet(new Request('http://localhost:3000/api/media'));
    expect(listRes.status).toBe(401);

    const form = new FormData();
    form.append('file', new File([PNG_BYTES], 'test.png', { type: 'image/png' }));
    const uploadRes = await mediaUploadPost(
      new Request('http://localhost:3000/api/media', {
        method: 'POST',
        headers: {
          cookie: 'lbw_session=tampered-invalid-token-0000000000000000000000',
          origin: 'http://localhost:3000',
        },
        body: form,
      })
    );
    expect(uploadRes.status).toBe(401);

    const delRes = await mediaDelete(
      new Request('http://localhost:3000/api/media/550e8400-e29b-41d4-a716-446655440000', {
        method: 'DELETE',
        headers: { origin: 'http://localhost:3000' },
      }),
      { params: Promise.resolve({ id: '550e8400-e29b-41d4-a716-446655440000' }) }
    );
    expect(delRes.status).toBe(401);
  });

  it('returns identical generic error for unknown email and wrong password', async () => {
    const unknownRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'nobody@letzbewell.lu', password: 'WrongPassword!' }),
      })
    );
    const wrongPassRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json', origin: 'http://localhost:3000' },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'WrongPassword!' }),
      })
    );

    expect(unknownRes.status).toBe(401);
    expect(wrongPassRes.status).toBe(401);
    expect(await unknownRes.json()).toEqual(await wrongPassRes.json());
  });

  it('blocks cross-origin state-changing requests via CSRF Origin guard (403)', async () => {
    const evilOriginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'https://evil-attacker.example',
        },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'ValidPassword2026!' }),
      })
    );
    expect(evilOriginRes.status).toBe(403);

    const nullOriginRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'null',
        },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'ValidPassword2026!' }),
      })
    );
    expect(nullOriginRes.status).toBe(403);
  });

  it('enforces IP rate limiting (429 + Retry-After) on brute-force login attempts using X-Forwarded-For', async () => {
    for (let i = 0; i < 10; i += 1) {
      const res = await loginPost(
        new Request('http://localhost:3000/api/auth/login', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            origin: 'http://localhost:3000',
            'x-forwarded-for': '203.0.113.42, 10.0.0.1',
          },
          body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'WrongPassword!' }),
        })
      );
      expect(res.status).toBe(401);
    }

    const blockedRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
          'x-forwarded-for': '203.0.113.42, 10.0.0.1',
        },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'ValidPassword2026!' }),
      })
    );
    expect(blockedRes.status).toBe(429);
    expect(Number(blockedRes.headers.get('retry-after'))).toBeGreaterThan(0);

    // Different client IP is unaffected
    const otherIpRes = await loginPost(
      new Request('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
          'x-forwarded-for': '198.51.100.7',
        },
        body: JSON.stringify({ email: 'editor@letzbewell.lu', password: 'ValidPassword2026!' }),
      })
    );
    expect(otherIpRes.status).toBe(200);
  }, 15_000);

  it('rolls back disk blob if database persistence fails during upload (no orphan files)', async () => {
    const rollbackDir = path.join(tmpRoot, 'rollback-uploads');
    const blobStore = new LocalDiskBlobStore(rollbackDir);
    const failingRepo: MediaAssetRepository = {
      create: async () => {
        throw new Error('Simulated DB write failure');
      },
      findById: async () => null,
      listAll: async () => [],
      deleteById: async () => false,
    };

    const service = new MediaService(failingRepo, blobStore);
    await expect(
      service.upload({
        buffer: PNG_BYTES,
        originalFilename: 'orphan-test.png',
        declaredMime: 'image/png',
        uploadedBy: '550e8400-e29b-41d4-a716-446655440000',
      })
    ).rejects.toThrow('Simulated DB write failure');

    const filesOnDisk = await fs.readdir(rollbackDir);
    expect(filesOnDisk).toHaveLength(0);
  });
});
