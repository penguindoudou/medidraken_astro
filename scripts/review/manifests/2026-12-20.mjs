// Review batch of 20 Dec 2026: PR #8 (technical SEO fixes: links, redirects, hidden headings, Alpine.js).
// Schema: scripts/review/README.md. prRef = the numbers in the PR description, shown on each card. Card ids are the keys Simon's answers are saved under: keep them stable.

const SEO = 'https://claude-elegant-fermat-wcg3j6-medidraken.simonsaysautomate.workers.dev';
const LIVE = 'https://www.medidraken.com';
const PR = 'https://github.com/penguindoudou/medidraken_astro/pull/8';
const H1 = (url) => ({ label: 'Main heading (H1) in the page code', before: { type: 'regex', side: 'before', url, pattern: '<h1[^>]*>(.*?)</h1>', max: 2 }, after: { type: 'regex', url, pattern: '<h1[^>]*>(.*?)</h1>', max: 2 } });
const HIDDEN = 'Hidden: Google and screen readers read it; it isn’t shown, so the page looks the same (screenshots).';

export default {
  id: '2026-12-20',
  title: 'Technical SEO fixes (PR #8)',
  intro: 'Broken links, redirects, missing main headings and a script that held up the page.',
  before: LIVE,
  groups: [
    {
      id: 'pr8',
      title: 'Technical SEO fixes: links, redirects, headings',
      pr: PR,
      after: SEO,
      intro:
        'Found in a technical audit of the whole site. Visitors see no difference except three wording fixes in Google and the browser tab; Google sees working links, fewer redirects and a main heading on every page. "Before" is the live site.',
    },
  ],
  cards: [
    // The opening-hours question (top remaining finding 1) is not here: Simon decided it on 20 Dec
    // (plans/growth/decisions.md: they stay 09–20 every day, flexible).

    // ---------------- wording ----------------
    {
      id: 'title-instruktor',
      prRef: 'wording 1',
      group: 'pr8',
      impact: 'seo',
      wording: true,
      files: ['src/pages/kurser/instruktorsutbildning.astro'],
      kind: 'change',
      title: 'Title of the instructor training page',
      why: 'The page title is the blue link in Google and the browser tab’s name. "Instruktorsutbildning" lacked its ö, and now it matches the heading on the page.',
      link: '/kurser/instruktorsutbildning/',
      text: [{ before: 'Instruktorsutbildning', after: 'Instruktörsutbildning i Tai Chi & Qigong', note: 'Page title of /kurser/instruktorsutbildning/.' }],
      evidence: [
        { label: '<title> of /kurser/instruktorsutbildning/', before: { type: 'regex', side: 'before', url: '/kurser/instruktorsutbildning/', pattern: '<title>(.*?)</title>' }, after: { type: 'regex', url: '/kurser/instruktorsutbildning/', pattern: '<title>(.*?)</title>' } },
      ],
    },
    {
      id: 'meta-behandling',
      prRef: 'wording 2',
      group: 'pr8',
      impact: 'seo',
      wording: true,
      files: ['src/pages/behandling/index.astro'],
      kind: 'change',
      title: 'Google description of /behandling/: "and" → "och"',
      why: 'The meta description is the grey text under the blue link in Google. It had an English "and".',
      link: '/behandling/',
      text: [{ before: 'Minska smärta and stress med Akupunktur och Medicinsk Kinesisk Massage', after: 'Minska smärta och stress med Akupunktur och Medicinsk Kinesisk Massage', note: 'The rest of the description is unchanged.' }],
      evidence: [
        { label: 'Meta description of /behandling/', before: { type: 'regex', side: 'before', url: '/behandling/', pattern: '<meta name="description" content="([^"]*)"', max: 1 }, after: { type: 'regex', url: '/behandling/', pattern: '<meta name="description" content="([^"]*)"', max: 1 } },
      ],
    },
    {
      id: 'h1-kurser',
      prRef: 'item 5 · wording 3',
      group: 'pr8',
      impact: 'seo',
      files: ['src/pages/kurser/index.astro'],
      kind: 'change',
      title: 'New hidden main heading on /kurser/',
      why: 'The page had no main heading (H1), which tells Google what a page is about. The page title names the instructor training too, so Claude suggests the heading does as well.',
      link: '/kurser/',
      options: [
        { id: 'alt', label: 'Use "Kurser i Tai Chi och Medicinsk Qigong samt instruktörsutbildning"', rec: true },
        { id: 'accept', label: 'Accept "Kurser i Tai Chi och Medicinsk Qigong"' },
        { id: 'reject', label: 'Reject' },
      ],
      text: [{ before: '', after: 'Kurser i Tai Chi och Medicinsk Qigong', note: HIDDEN }],
      shots: [{ label: 'first screen of /kurser/ (phone)', path: '/kurser/', viewport: 'mobile', fold: true }],
      evidence: [H1('/kurser/')],
    },
    {
      id: 'h1-foretag',
      prRef: 'item 5 · wording 3',
      group: 'pr8',
      impact: 'seo',
      files: ['src/pages/for-foretag/index.astro'],
      kind: 'change',
      title: 'New hidden main heading on /for-foretag/',
      why: 'The page had no main heading (H1), which tells Google what a page is about.',
      link: '/for-foretag/',
      text: [{ before: '', after: 'Friskvård, event och samarbeten för företag', note: HIDDEN }],
      shots: [{ label: 'first screen of /for-foretag/ (phone)', path: '/for-foretag/', viewport: 'mobile', fold: true }],
      evidence: [H1('/for-foretag/')],
    },
    {
      id: 'h1-upplevelser',
      prRef: 'item 5 · wording 3',
      group: 'pr8',
      impact: 'seo',
      files: ['src/pages/upplevelser/index.astro'],
      kind: 'change',
      title: 'New hidden main heading on /upplevelser/',
      why: 'The page had no main heading (H1), which tells Google what a page is about.',
      link: '/upplevelser/',
      text: [{ before: '', after: 'Upplevelser: workshops, hälsodagar och hälsoresor', note: HIDDEN }],
      shots: [{ label: 'first screen of /upplevelser/ (phone)', path: '/upplevelser/', viewport: 'mobile', fold: true }],
      evidence: [H1('/upplevelser/')],
    },

    // ---------------- routine fixes ----------------
    {
      id: 'broken-links',
      prRef: 'item 1',
      group: 'pr8',
      impact: 'fix',
      files: ['src/pages/behandling/index.astro', 'src/pages/symtom/index.astro', 'src/pages/behandling/medicinsk-kinesisk-massage.astro', 'src/pages/behandling/oljemassage.astro', 'src/pages/kurser/tai-chi/index.astro', 'src/pages/kurser/medicinsk-qigong/index.astro', 'src/pages/na-dina-halsomal/index.astro', 'src/pages/symtom/huvudvark/index.astro'],
      kind: 'fix',
      title: 'Broken links fixed on 10 pages',
      why: 'Links on /behandling/, /symtom/, the massage, oljemassage, Tai Chi and Qigong pages and others pointed at old addresses and led to "page not found". Now they go to the right page.',
      link: '/behandling/',
      evidence: [
        { label: 'Links to old addresses on /behandling/', before: { type: 'regex', side: 'before', url: '/behandling/', pattern: 'href="(/symtom/(?:huvudvark-yrsel|somnproblem-insomnia|utbrandhet-trotthetssyndrom)[^"]*)"', max: 5 }, after: { type: 'regex', url: '/behandling/', pattern: 'href="(/symtom/(?:huvudvark-yrsel|somnproblem-insomnia|utbrandhet-trotthetssyndrom)[^"]*)"', max: 5 } },
        { label: 'That address opens', before: { type: 'status', side: 'before', url: '/symtom/huvudvark-yrsel/' }, after: { type: 'status', url: '/symtom/huvudvark/' } },
      ],
    },
    {
      id: 'old-301',
      prRef: 'item 2',
      group: 'pr8',
      impact: 'fix',
      files: ['astro.config.mjs'],
      kind: 'fix',
      title: '10 old addresses now forward to the right page (301)',
      why: 'In case Google or another site still has one of the old addresses, it now forwards to its page instead of "page not found".',
      link: '/symtom/somnproblem-insomnia/',
      evidence: [
        { label: '/symtom/somnproblem-insomnia/', before: { type: 'headers', side: 'before', url: '/symtom/somnproblem-insomnia/', headers: ['location'] }, after: { type: 'headers', url: '/symtom/somnproblem-insomnia/', headers: ['location'] } },
        { label: '/symtom/huvudvark-yrsel/', before: { type: 'headers', side: 'before', url: '/symtom/huvudvark-yrsel/', headers: ['location'] }, after: { type: 'headers', url: '/symtom/huvudvark-yrsel/', headers: ['location'] } },
      ],
    },
    {
      id: 'skip-redirect',
      prRef: 'item 3',
      group: 'pr8',
      impact: 'fix',
      files: ['src/pages/kurser/tai-chi/index.astro', 'src/pages/kurser/medicinsk-qigong/index.astro', 'src/pages/symtom/rygg-landrygg/akut-ryggont.astro'],
      kind: 'fix',
      title: '69 links no longer take a detour through a redirect',
      why: 'Links like /kurser or /kontakt?subject=… lacked the final slash, so each click first went through a redirect. Now they point straight at the page.',
      link: '/symtom/rygg-landrygg/akut-ryggont/',
      evidence: [
        { label: 'The booking link on /symtom/rygg-landrygg/akut-ryggont/', before: { type: 'regex', side: 'before', url: '/symtom/rygg-landrygg/akut-ryggont/', pattern: 'href="(/kontakt/?\\?subject=akut-ryggont[^"]*)"', max: 1 }, after: { type: 'regex', url: '/symtom/rygg-landrygg/akut-ryggont/', pattern: 'href="(/kontakt/?\\?subject=akut-ryggont[^"]*)"', max: 1 } },
        { label: 'Following the old form of that link', before: { type: 'headers', side: 'before', url: '/kontakt?subject=akut-ryggont', headers: ['location'] }, after: { text: '(no longer used: the link goes straight to /kontakt/)' } },
      ],
    },
    {
      id: 'index-html',
      prRef: 'item 4',
      group: 'pr8',
      impact: 'fix',
      files: ['astro.config.mjs'],
      kind: 'fix',
      title: '/index.html now forwards to the homepage',
      why: 'It showed "page not found"; old links and bookmarks to it now reach the homepage.',
      link: '/index.html',
      evidence: [{ label: '/index.html', before: { type: 'headers', side: 'before', url: '/index.html', headers: ['location'] }, after: { type: 'headers', url: '/index.html', headers: ['location'] } }],
    },
    {
      id: 'alpine-defer',
      prRef: 'items 6, 7',
      group: 'pr8',
      impact: 'fix',
      files: ['src/components/Header.astro', 'src/pages/kontakt.astro'],
      kind: 'fix',
      title: 'The menu script no longer holds up the page',
      why: 'Alpine.js (it runs the menu, the questions and the contact form) made the browser wait before showing anything below the header. It now loads alongside the page, at a fixed version. On /kontakt/, five small elements no longer flash before it starts.',
      link: '/kontakt/',
      evidence: [{ label: 'The script tag', before: { type: 'regex', side: 'before', url: '/', pattern: '(<script[^>]*alpinejs[^>]*>)', max: 1, raw: true }, after: { type: 'regex', url: '/', pattern: '(<script[^>]*alpinejs[^>]*>)', max: 1, raw: true } }],
    },
    {
      id: 'article-logo',
      prRef: 'item 8',
      group: 'pr8',
      impact: 'fix',
      files: ['src/pages/artiklar/[slug].astro'],
      kind: 'fix',
      title: 'Article data points at the real logo',
      why: 'The data Google reads about each article named a logo file that doesn’t exist. No articles are live yet, so nothing changes today.',
      link: '/',
      evidence: [
        { label: 'Logo file in the article data', before: { text: '/assets/images/logo.png' }, after: { text: '/assets/images/medidraken-logo_white_background.png' } },
        { label: 'That file opens', before: { type: 'status', side: 'before', url: '/assets/images/logo.png' }, after: { type: 'status', url: '/assets/images/medidraken-logo_white_background.png' } },
      ],
    },

    // ---------------- phone check ----------------
    {
      id: 'phone-kontakt',
      prRef: 'needs your eye 1',
      group: 'pr8',
      impact: 'conversion',
      files: ['src/components/Header.astro', 'src/pages/kontakt.astro'],
      kind: 'phone',
      title: '/kontakt/ on your own phone',
      why: 'The script behind the menu, the questions and the contact form now loads differently. Open /kontakt/ on the preview on your phone: open the menu, open a question, and tick a town box. Each should work as before.',
      link: '/kontakt/',
      options: [
        { id: 'ok', label: 'All three work', rec: true },
        { id: 'off', label: 'Something is off (comment)' },
      ],
    },
  ],
};
