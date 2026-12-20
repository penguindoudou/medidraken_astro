// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import sitemap from '@astrojs/sitemap';
import { EnumChangefreq } from 'sitemap';
import cloudflare from '@astrojs/cloudflare';
import { appendFile } from 'node:fs/promises';

// With trailingSlash: 'always', the Cloudflare adapter writes each redirect source to _redirects with a
// slash appended ('/taiji.html' becomes '/taiji.html/'). The URLs people actually request, such as
// '/taiji.html', then never match: middleware skips dotted paths and the router 404s them. Extensionless
// ones only reached their target via a second hop (/taiji → /taiji/ → target). This adds each source
// without a trailing slash exactly as written, so Cloudflare answers it with one 301 before the worker runs.
function exactRedirectSources() {
  /** @type {Record<string, any>} */
  let redirectMap = {};
  return {
    name: 'exact-redirect-sources',
    hooks: {
      /** @param {{ config: import('astro').AstroConfig }} options */
      'astro:config:done': ({ config }) => {
        redirectMap = config.redirects;
      },
      /** @param {{ dir: URL, logger: import('astro').AstroIntegrationLogger }} options */
      'astro:build:done': async ({ dir, logger }) => {
        const lines = Object.entries(redirectMap)
          .filter(([from]) => !from.endsWith('/'))
          .map(([from, to]) =>
            typeof to === 'string' ? `${from} ${to} 301` : `${from} ${to.destination} ${to.status ?? 301}`,
          );
        await appendFile(new URL('./_redirects', dir), `\n${lines.join('\n')}\n`);
        logger.info(`Added ${lines.length} slash-less redirect sources to _redirects.`);
      },
    },
  };
}

export default defineConfig({
  output: 'server',
  adapter: cloudflare(),
  trailingSlash: 'always',
  redirects: {
    '/behandling/tuina-massage/': '/behandling/medicinsk-kinesisk-massage/',

    // Ghost pages from old site — redirect to canonical equivalents
    '/taiji.html':    '/kurser/tai-chi/',
    '/taiji':         '/kurser/tai-chi/',
    '/johannes.html': '/om-oss/',
    '/kurser.html':   '/kurser/',
    '/fest.html':     '/for-foretag/foretagsevent-aktiviteter/',

    // Renamed pages (old slug → new slug)
    '/behandlingar.html': '/behandling/',
    '/behandlingar':      '/behandling/',

    // Hälsoresor moved under upplevelser
    '/halsoresor':        '/upplevelser/halsoresor/',
    '/halsoresor.html':   '/upplevelser/halsoresor/',

    // Old index2 test/staging page → home
    '/index.html':        '/',
    '/index2':            '/',
    '/index2.html':       '/',

    // Pages that no longer exist → closest relevant destination
    '/ansikte':           '/',
    '/ansikte.html':      '/',
    '/zon':               '/',
    '/zon.html':          '/',
    '/privat':            '/kurser/',   // no general privatundervisning page
    '/privat.html':       '/kurser/',

    // Old top-level WP slugs that moved or were restructured
    '/qigong':            '/kurser/medicinsk-qigong/',
    '/qigong.html':       '/kurser/medicinsk-qigong/',
    '/akupunktur':        '/behandling/akupunktur/',
    '/akupunktur.html':   '/behandling/akupunktur/',
    '/helg':              '/kurser/',                    // both tai chi and qigong have helgkurser
    '/helg.html':         '/kurser/',
    '/forelasningar':     '/for-foretag/',               // lectures discontinued
    '/forelasningar.html':'/for-foretag/',

    // Old symptom and health-goal slugs that internal links still pointed to (404s found in the Dec 2026 audit)
    '/symtom/huvudvark-yrsel':                          '/symtom/huvudvark/',
    '/symtom/huvudvark-yrsel/yrsel-balansproblem':      '/symtom/huvudvark/balansproblem/',
    '/symtom/huvudvark-yrsel/migran':                   '/symtom/huvudvark/migran/',
    '/symtom/huvudvark-yrsel/spanningshuvudvark-stresshuvudvark': '/symtom/huvudvark/spanningshuvudvark-stresshuvudvark/',
    '/symtom/huvudvark/spanningshuvudvark':             '/symtom/huvudvark/spanningshuvudvark-stresshuvudvark/',
    '/symtom/somnproblem-insomnia':                     '/symtom/somnproblem/',
    '/symtom/utbrandhet-trotthetssyndrom':              '/symtom/utbrandhet-trotthet/',
    '/symtom/ledvark-idrottsskador/tennisarmbage-musarm-vark-i-handleder': '/symtom/ledvark-idrottsskador/tennisarmbage-musarm/',
    '/na-dina-halsomal/starka-fokus-mental-styrka':     '/na-dina-halsomal/stark-fokus-mental-styrka/',
    '/na-dina-halsomal/starka-immunforsvaret-bygga-motstandskraft': '/na-dina-halsomal/starka-motstandskraften/',

    '/kontakt.html':      '/kontakt/',
    '/404.html':          '/',
  },
  // Downloaded at build time and self-hosted, so pages make no render-blocking request to fonts.googleapis.com.
  fonts: [
    {
      provider: fontProviders.google(),
      name: 'Inter',
      cssVariable: '--font-inter',
      weights: [300, 400, 500, 600, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['sans-serif'],
    },
    // Two Lora entries (Astro merges them) keep italic at weight 400 only. A bold italic file would change
    // how the `italic font-bold` headings render.
    {
      provider: fontProviders.google(),
      name: 'Lora',
      cssVariable: '--font-lora',
      weights: [400, 500, 600, 700],
      styles: ['normal'],
      subsets: ['latin'],
      fallbacks: ['serif'],
    },
    {
      provider: fontProviders.google(),
      name: 'Lora',
      cssVariable: '--font-lora',
      weights: [400],
      styles: ['italic'],
      subsets: ['latin'],
      fallbacks: ['serif'],
    },
  ],
  devToolbar: {
    enabled: false
  },
  vite: {
    plugins: [tailwindcss()],
    optimizeDeps: {
      exclude: ['astro/compiler-runtime', 'mrmime']
    },
    ssr: {
      optimizeDeps: {
        exclude: ['astro/compiler-runtime', 'mrmime']
      }
    },
    server: {
      watch: {
        ignored: ['**/legacy_wp_site/**']
      }
    },
    build: {
      rollupOptions: {
        external: [/^\/legacy_wp_site\/.*/]
      }
    }
  },

  site: 'https://www.medidraken.com',
  integrations: [exactRedirectSources(), sitemap({
    filter: (page) => !page.includes('/legal/'),
    serialize(item) {
      if (item.url === 'https://www.medidraken.com/') {
        item.changefreq = EnumChangefreq.WEEKLY;
        item.priority = 1.0;
      }
      else if (item.url.includes('/symtom/') || item.url.includes('/na-dina-halsomal/')) {
        item.changefreq = EnumChangefreq.MONTHLY;
        item.priority = 0.8;
      }
      else if (item.url.includes('/kurser/')) {
        item.changefreq = EnumChangefreq.WEEKLY;
        item.priority = 0.7;
      }
      else {
        item.changefreq = EnumChangefreq.MONTHLY;
        item.priority = 0.6;
      }
      item.lastmod = new Date().toISOString().split('T')[0];
      return item;
    }
  })]
});