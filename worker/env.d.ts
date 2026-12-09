// Augments the `cloudflare:workers` `env` type used by db/index.ts and lib/*.
declare namespace Cloudflare {
  interface Env {
    DB: D1Database;
    SHARE_IMAGES: KVNamespace;
    ADMIN_EMAILS?: string;
    ASSETS: Fetcher;
    IMAGES?: {
      input(stream: ReadableStream): {
        transform(options: Record<string, unknown>): {
          output(options: { format: string; quality: number }): Promise<{ response(): Response }>;
        };
      };
    };
  }
}
