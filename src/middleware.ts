import { defineMiddleware } from 'astro:middleware';

const INDEXABLE_HOST = 'www.medidraken.com';

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname, hostname } = context.url;

  // A dot in the path means a file request, such as /favicon.ico.
  if (!pathname.endsWith('/') && !pathname.includes('.')) {
    return context.redirect(pathname + '/', 301);
  }

  const response = await next();
  // Previews, workers.dev and the bare domain must never be indexed (static pages get this from public/_headers).
  if (hostname !== INDEXABLE_HOST) {
    try {
      response.headers.set('X-Robots-Tag', 'noindex');
    } catch {
      // Immutable headers (e.g. a proxied response): copy it with the header added.
      const copy = new Response(response.body, response);
      copy.headers.set('X-Robots-Tag', 'noindex');
      return copy;
    }
  }
  return response;
});
