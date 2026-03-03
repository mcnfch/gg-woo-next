/**
 * Next.js instrumentation hook
 * Runs once at server startup before any request is handled.
 * Preloads secrets from Infisical into process.env so all existing code
 * that reads process.env continues to work without modification.
 */

export async function register() {
  // Only run in Node.js runtime (not Edge)
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    try {
      const { initSecretsClient, preloadSecrets } = await import('@/lib/secrets-client');

      await initSecretsClient();
      const secrets = await preloadSecrets();

      // Inject into process.env so existing code works unchanged
      let injected = 0;
      for (const [key, value] of Object.entries(secrets)) {
        // Don't override NEXT_PUBLIC_* (inlined at build time)
        // Don't override bootstrap vars (needed for secrets-client itself)
        if (!key.startsWith('NEXT_PUBLIC_') && !key.startsWith('INFISICAL_')) {
          process.env[key] = value;
          injected++;
        }
      }

      console.log(`[Secrets] Injected ${injected} secrets into process.env`);
    } catch (error) {
      console.error(
        '[Secrets] Failed to load from Infisical, falling back to .env:',
        error instanceof Error ? error.message : error
      );
      // .env is still loaded by Next.js, so the app works regardless
    }
  }
}
