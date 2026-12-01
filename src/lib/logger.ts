import pino from 'pino';
import { getEnvConfig } from './env';

export const logger = pino({
  level: getEnvConfig().logLevel,
  redact: {
    paths: [
      'password',
      'passwordHash',
      'token',
      'rawToken',
      'cookie',
      'req.headers.cookie',
      'req.headers.authorization',
      '*.password',
      '*.passwordHash',
      '*.token',
    ],
    censor: '[REDACTED]',
  },
});
