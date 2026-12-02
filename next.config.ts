import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  output: 'standalone',
  serverExternalPackages: ['better-sqlite3', 'pino', 'nodemailer', '@google-cloud/storage'],
};

export default nextConfig;
