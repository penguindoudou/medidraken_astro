// The Workers runtime module the Cloudflare adapter provides; only `env` is used here.
declare module 'cloudflare:workers' {
  export const env: Record<string, string | undefined>;
}
