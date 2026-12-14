import path from 'node:path';

export interface AppConfig {
  appUrl: string;
  dataDir: string;
  databasePath: string;
  uploadDir: string;
  gcsBucket: string | null;
  gcsMediaPrefix: string;
  cookieSecure: boolean;
  trustProxy: boolean;
  sessionTtlDays: number;
  logLevel: string;
  isProduction: boolean;
}

export function getEnvConfig(): AppConfig {
  const isProduction = process.env.NODE_ENV === 'production';
  const dataDir = path.resolve(process.env.DATA_DIR ?? './data');
  const databasePath = path.resolve(
    process.env.DATABASE_PATH ?? path.join(dataDir, 'letzbewell.db')
  );
  const uploadDir = path.resolve(process.env.UPLOAD_DIR ?? path.join(dataDir, 'uploads'));
  const gcsBucket = process.env.GCS_BUCKET?.trim() || null;
  const gcsMediaPrefix = (process.env.GCS_MEDIA_PREFIX?.trim() || 'uploads').replace(/^\/+|\/+$/g, '');
  const cookieSecureEnv = process.env.COOKIE_SECURE;
  const cookieSecure =
    cookieSecureEnv !== undefined ? cookieSecureEnv === 'true' : isProduction;
  const trustProxy = process.env.TRUST_PROXY === 'true';
  const parsedTtl = Number.parseInt(process.env.SESSION_TTL_DAYS ?? '7', 10);
  const sessionTtlDays = Number.isFinite(parsedTtl) && parsedTtl > 0 ? parsedTtl : 7;

  return {
    appUrl: process.env.APP_URL ?? 'http://localhost:3000',
    dataDir,
    databasePath,
    uploadDir,
    gcsBucket,
    gcsMediaPrefix,
    cookieSecure,
    trustProxy,
    sessionTtlDays,
    logLevel: process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'test' ? 'silent' : 'info'),
    isProduction,
  };
}

export interface SmtpConfig {
  host: string | null;
  port: number;
  secure: boolean;
  user: string | null;
  pass: string | null;
  from: string;
  orgNotificationEmail: string;
}

export function getSmtpConfig(): SmtpConfig {
  const host = process.env.SMTP_HOST?.trim() || null;
  const parsedPort = Number.parseInt(process.env.SMTP_PORT ?? '587', 10);
  const port = Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 587;
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;
  const user = process.env.SMTP_USER?.trim() || null;
  const pass = process.env.SMTP_PASS?.trim() || null;
  const from = process.env.SMTP_FROM?.trim() || 'LetzBeWell Luxembourg <hello@letzbewell.lu>';
  const orgNotificationEmail =
    process.env.ORG_NOTIFICATION_EMAIL?.trim() || 'hello@letzbewell.lu';

  return {
    host,
    port,
    secure,
    user,
    pass,
    from,
    orgNotificationEmail,
  };
}

export interface GeminiConfig {
  apiKey: string | null;
  model: string;
}

export function getGeminiConfig(): GeminiConfig {
  const apiKey = process.env.GEMINI_API_KEY?.trim() || null;
  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-2.5-flash';
  return { apiKey, model };
}
