import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as healthGet } from '@/app/api/health/route';
import { resetCachedDatabase } from '@/db/client';
import {
  GcsBlobStore,
  createAuthService,
  ensureInitialEditorFromEnv,
  type GcsBucketLike,
  type GcsFileLike,
} from '@/modules/auth-media';

function createMockGcsBucket(): { bucket: GcsBucketLike; objects: Map<string, Buffer> } {
  const objects = new Map<string, Buffer>();
  const bucket: GcsBucketLike = {
    file(name: string): GcsFileLike {
      return {
        async save(data: Buffer) {
          objects.set(name, Buffer.from(data));
        },
        async download() {
          const found = objects.get(name);
          if (!found) {
            throw new Error(`No such object: ${name}`);
          }
          return [Buffer.from(found)];
        },
        async delete(options?: { ignoreNotFound?: boolean }) {
          if (!objects.has(name) && !options?.ignoreNotFound) {
            throw new Error(`No such object: ${name}`);
          }
          objects.delete(name);
        },
        async exists() {
          return [objects.has(name)];
        },
      };
    },
  };
  return { bucket, objects };
}

describe('Google Cloud Run GcsBlobStore, Health Endpoint & First-Boot Editor Bootstrap', () => {
  let tmpRoot: string;
  const originalEmail = process.env.INITIAL_EDITOR_EMAIL;
  const originalPassword = process.env.INITIAL_EDITOR_PASSWORD;
  const originalName = process.env.INITIAL_EDITOR_NAME;
  const originalBucket = process.env.GCS_BUCKET;

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-cloudrun-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'cloudrun.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    delete process.env.GCS_BUCKET;
    resetCachedDatabase();
  });

  afterAll(async () => {
    process.env.INITIAL_EDITOR_EMAIL = originalEmail;
    process.env.INITIAL_EDITOR_PASSWORD = originalPassword;
    process.env.INITIAL_EDITOR_NAME = originalName;
    if (originalBucket === undefined) {
      delete process.env.GCS_BUCKET;
    } else {
      process.env.GCS_BUCKET = originalBucket;
    }
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('writes, reads, checks existence, deletes blobs in GCS prefix, and blocks path traversal', async () => {
    const { bucket, objects } = createMockGcsBucket();
    const store = new GcsBlobStore(bucket, '/uploads/');

    const payload = Buffer.from('hello-cloud-run-media', 'utf8');
    await store.write('11111111-1111-4111-8111-111111111111.pdf', payload);

    expect(objects.has('uploads/11111111-1111-4111-8111-111111111111.pdf')).toBe(true);
    expect(await store.exists('11111111-1111-4111-8111-111111111111.pdf')).toBe(true);

    const readBack = await store.read('11111111-1111-4111-8111-111111111111.pdf');
    expect(readBack.toString('utf8')).toBe('hello-cloud-run-media');

    await store.remove('11111111-1111-4111-8111-111111111111.pdf');
    expect(await store.exists('11111111-1111-4111-8111-111111111111.pdf')).toBe(false);

    // Deleting a non-existent object succeeds quietly (ignoreNotFound)
    await expect(store.remove('missing.pdf')).resolves.toBeUndefined();

    // Path traversal rejected
    await expect(store.write('../escape.pdf', payload)).rejects.toThrow(/Invalid stored filename/);
    await expect(store.read('nested/file.pdf')).rejects.toThrow(/Invalid stored filename/);
  });

  it('serves 200 on GET /api/health and idempotently bootstraps initial Editor from env once', async () => {
    process.env.INITIAL_EDITOR_EMAIL = 'cloud@letzbewell.lu';
    process.env.INITIAL_EDITOR_PASSWORD = 'CloudRunPassword2026!';
    process.env.INITIAL_EDITOR_NAME = 'Cloud Editor';

    const res = await healthGet();
    expect(res.status).toBe(200);
    const json = (await res.json()) as { status: string; storage: string; timestamp: string };
    expect(json.status).toBe('ok');
    expect(json.storage).toBe('local');
    expect(Date.parse(json.timestamp)).not.toBeNaN();

    // Initial editor should now be able to log in
    const login = await createAuthService().login({
      email: 'cloud@letzbewell.lu',
      password: 'CloudRunPassword2026!',
    });
    expect(login.editor.email).toBe('cloud@letzbewell.lu');

    // Second call does not overwrite existing editors
    const bootstrappedAgain = await ensureInitialEditorFromEnv();
    expect(bootstrappedAgain).toBe(false);
  });
});
