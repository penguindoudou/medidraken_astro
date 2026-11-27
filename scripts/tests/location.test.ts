// Run: npm run test:location  (node --test, native TypeScript type stripping)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  splitTownPath,
  townsFor,
  localizeHref,
  withLocationParam,
  bookingHref,
} from '../../src/lib/location.ts';

const registry = {
  '/behandling/akupunktur/': ['nykoping', 'gnesta', 'oxelosund'] as const,
  '/kurser/tai-chi/': ['nykoping', 'gnesta'] as const,
};

test('splitTownPath', () => {
  assert.deepEqual(splitTownPath('/gnesta/behandling/akupunktur/'), { town: 'gnesta', basePath: '/behandling/akupunktur/' });
  assert.deepEqual(splitTownPath('/nykoping/'), { town: 'nykoping', basePath: '/' });
  assert.deepEqual(splitTownPath('/nykoping'), { town: 'nykoping', basePath: '/' });
  assert.deepEqual(splitTownPath('/behandling/akupunktur'), { town: null, basePath: '/behandling/akupunktur/' });
  assert.deepEqual(splitTownPath('/'), { town: null, basePath: '/' });
  assert.deepEqual(splitTownPath('/stockholm/behandling/'), { town: null, basePath: '/stockholm/behandling/' });
});

test('townsFor', () => {
  assert.deepEqual(townsFor('/kurser/tai-chi', registry), ['nykoping', 'gnesta']);
  assert.deepEqual(townsFor('/om-oss/', registry), []);
});

test('localizeHref rewrites only when a town version exists', () => {
  assert.equal(localizeHref('/behandling/akupunktur/', 'gnesta', registry), '/gnesta/behandling/akupunktur/');
  assert.equal(localizeHref('/behandling/akupunktur', 'gnesta', registry), '/gnesta/behandling/akupunktur/');
  assert.equal(localizeHref('/behandling/akupunktur/#faq', 'nykoping', registry), '/nykoping/behandling/akupunktur/#faq');
  assert.equal(localizeHref('/kurser/tai-chi/?a=1', 'oxelosund', registry), '/kurser/tai-chi/?a=1');
  assert.equal(localizeHref('/om-oss/', 'gnesta', registry), '/om-oss/');
});

test('localizeHref leaves external, town-prefixed and neutral links alone', () => {
  assert.equal(localizeHref('https://example.com/behandling/akupunktur/', 'gnesta', registry), 'https://example.com/behandling/akupunktur/');
  assert.equal(localizeHref('//cdn.example.com/x', 'gnesta', registry), '//cdn.example.com/x');
  assert.equal(localizeHref('#tidsbokning', 'gnesta', registry), '#tidsbokning');
  assert.equal(localizeHref('/nykoping/behandling/akupunktur/', 'gnesta', registry), '/nykoping/behandling/akupunktur/');
  assert.equal(localizeHref('/behandling/akupunktur/', null, registry), '/behandling/akupunktur/');
});

test('withLocationParam', () => {
  assert.equal(withLocationParam('/kontakt/#tidsbokning', 'gnesta'), '/kontakt/?location=gnesta#tidsbokning');
  assert.equal(
    withLocationParam('/kontakt/?subject=behandling&sub=terapeutisk#tidsbokning', 'oxelosund'),
    '/kontakt/?subject=behandling&sub=terapeutisk&location=oxelosund#tidsbokning',
  );
  assert.equal(withLocationParam('/kontakt/?location=nykoping', 'gnesta'), '/kontakt/?location=nykoping');
  assert.equal(withLocationParam('/om-oss/', 'gnesta'), '/om-oss/');
  assert.equal(withLocationParam('/kontakt/', null), '/kontakt/');
});

test('bookingHref', () => {
  assert.equal(bookingHref({ subject: 'behandling', sub: 'terapeutisk' }), '/kontakt/?subject=behandling&sub=terapeutisk#tidsbokning');
  assert.equal(
    bookingHref({ subject: 'behandling', sub: 'terapeutisk', town: 'gnesta' }),
    '/kontakt/?subject=behandling&sub=terapeutisk&location=gnesta#tidsbokning',
  );
  // Town hubs: only the clinic is preselected, no service
  assert.equal(bookingHref({ town: 'nykoping' }), '/kontakt/?location=nykoping#tidsbokning');
  assert.equal(bookingHref({}), '/kontakt/#tidsbokning');
});
