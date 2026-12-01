import { createAuthService } from '@/modules/auth-media';
import { getDatabaseHandle } from '@/db/client';

async function main() {
  const email = process.env.INITIAL_EDITOR_EMAIL ?? process.argv[2];
  const password = process.env.INITIAL_EDITOR_PASSWORD ?? process.argv[3];
  const displayName = process.env.INITIAL_EDITOR_NAME ?? process.argv[4] ?? 'LetzBeWell Editor';

  if (!email || !password) {
    console.error(
      'Usage: INITIAL_EDITOR_EMAIL=... INITIAL_EDITOR_PASSWORD=... npm run bootstrap:editor'
    );
    console.error('   or: npm run bootstrap:editor -- <email> <password> [displayName]');
    process.exit(1);
  }

  const authService = createAuthService();
  try {
    const result = await authService.bootstrapEditor({ email, password, displayName });
    console.log(
      result.created
        ? `Created Editor account: ${result.editor.email} (${result.editor.displayName})`
        : `Updated Editor account: ${result.editor.email} (${result.editor.displayName})`
    );
  } finally {
    getDatabaseHandle().close();
  }
}

main().catch((err) => {
  console.error('Failed to bootstrap Editor account:', err instanceof Error ? err.message : err);
  process.exit(1);
});
