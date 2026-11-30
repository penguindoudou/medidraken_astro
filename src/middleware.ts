import { defineMiddleware } from 'astro:middleware';

export const onRequest = defineMiddleware((context, next) => {
  const { pathname } = context.url;

  // A dot in the path means a file request, such as /favicon.ico.
  if (pathname.endsWith('/') || pathname.includes('.')) {
    return next();
  }

  return context.redirect(pathname + '/', 301);
});
