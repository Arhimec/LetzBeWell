import { getDatabaseHandle } from './client';
import { logger } from '@/lib/logger';

function main() {
  const handle = getDatabaseHandle();
  logger.info('Database schema initialized successfully');
  handle.close();
}

main();
