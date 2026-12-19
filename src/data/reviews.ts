// Google review links per clinic. The place IDs were derived from each profile's Maps feature ID
// (the 0x…:0x… pair in site.ts mapUrl) and checked against Google Maps on 2026-12-19.
// The short links /omdome/<town>/ (astro.config.mjs redirects) go to `writeUrl`; the QR cards print them.
export const reviewLinks = {
  nykoping: {
    town: 'Nyköping',
    placeId: 'ChIJ7Ynz_20tX0YRamWqPIScHMk',
    profileUrl: 'https://maps.google.com/?cid=14491629792738829674',
  },
  gnesta: {
    town: 'Gnesta',
    placeId: 'ChIJhXM-BnEtX0YReDSc5zQ38g4',
    profileUrl: 'https://maps.google.com/?cid=1076983961258570872',
  },
  oxelosund: {
    town: 'Oxelösund',
    placeId: 'ChIJU0j5_eXNWEYRMxL49SAkOrM',
    profileUrl: 'https://maps.google.com/?cid=12914674605422547507',
  },
} as const;

export type ReviewTown = keyof typeof reviewLinks;

export const writeReviewUrl = (town: ReviewTown) =>
  `https://search.google.com/local/writereview?placeid=${reviewLinks[town].placeId}`;

export const reviewShortPath = (town: ReviewTown) => `/omdome/${town}/`;
