import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { GET as chatGet, POST as chatPost } from '@/app/api/chat/route';
import { resetCachedDatabase } from '@/db/client';
import { getSharedRateLimiter } from '@/modules/auth-media';
import type { ChatReplyDTO } from '@/modules/chat-assistant';

describe('Public /api/chat Integration & Security Controls', () => {
  let tmpRoot: string;
  const originalGeminiKey = process.env.GEMINI_API_KEY;

  beforeAll(async () => {
    tmpRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'lbw-chat-api-'));
    process.env.DATA_DIR = path.join(tmpRoot, 'data');
    process.env.DATABASE_PATH = path.join(tmpRoot, 'data', 'chat.db');
    process.env.UPLOAD_DIR = path.join(tmpRoot, 'uploads');
    process.env.APP_URL = 'http://localhost:3000';
    process.env.TRUST_PROXY = 'true';
    delete process.env.GEMINI_API_KEY;
    resetCachedDatabase();
    getSharedRateLimiter().reset();
  });

  afterAll(async () => {
    if (originalGeminiKey === undefined) delete process.env.GEMINI_API_KEY;
    else process.env.GEMINI_API_KEY = originalGeminiKey;
    resetCachedDatabase();
    await fs.rm(tmpRoot, { recursive: true, force: true });
  });

  it('serves status metadata, validates input, grounds replies in SQLite, and enforces safety & IP rate limits', async () => {
    // 1. GET /api/chat returns provider status and starter prompts
    const statusRes = await chatGet();
    expect(statusRes.status).toBe(200);
    const statusJson = (await statusRes.json()) as {
      provider: string;
      starterPrompts: string[];
    };
    expect(statusJson.provider).toBe('builtin');
    expect(statusJson.starterPrompts.length).toBeGreaterThanOrEqual(4);

    // 2. Reject empty message with 400
    const badRes = await chatPost(
      new Request('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
          'x-forwarded-for': '203.0.113.10',
        },
        body: JSON.stringify({ message: '   ' }),
      })
    );
    expect(badRes.status).toBe(400);

    // 3. Valid grounded question returns 200 with real seeded SQLite programs & links
    const okRes = await chatPost(
      new Request('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
          'x-forwarded-for': '203.0.113.11',
        },
        body: JSON.stringify({ message: 'Which programs do you offer for kids?' }),
      })
    );
    expect(okRes.status).toBe(200);
    const okJson = (await okRes.json()) as { reply: ChatReplyDTO };
    expect(okJson.reply.mode).toBe('builtin');
    expect(okJson.reply.recommendedLinks.some((l) => l.href.startsWith('/programs'))).toBe(true);

    // 4. Crisis message returns safety response with Luxembourg helplines
    const crisisRes = await chatPost(
      new Request('http://localhost:3000/api/chat', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          origin: 'http://localhost:3000',
          'x-forwarded-for': '203.0.113.12',
        },
        body: JSON.stringify({ message: 'I feel suicidal and need urgent help' }),
      })
    );
    expect(crisisRes.status).toBe(200);
    const crisisJson = (await crisisRes.json()) as { reply: ChatReplyDTO };
    expect(crisisJson.reply.mode).toBe('safety');
    expect(crisisJson.reply.message).toContain('45 45 45');

    // 5. IP rate limit triggers 429 + Retry-After after 25 requests from same IP
    const floodIp = '203.0.113.99';
    let lastStatus = 200;
    let retryAfter: string | null = null;
    for (let i = 0; i < 26; i++) {
      const res = await chatPost(
        new Request('http://localhost:3000/api/chat', {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            origin: 'http://localhost:3000',
            'x-forwarded-for': floodIp,
          },
          body: JSON.stringify({ message: 'Hello' }),
        })
      );
      lastStatus = res.status;
      retryAfter = res.headers.get('retry-after');
    }
    expect(lastStatus).toBe(429);
    expect(Number(retryAfter)).toBeGreaterThan(0);
  });
});
