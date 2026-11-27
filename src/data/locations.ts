// Single source of truth per clinic town. Components, schema and town pages read from here.
// Practitioners and fixed weekdays are deliberately left out: they are flexible and would go stale.
import type { ImageMetadata } from 'astro';
import { siteConfig } from './site.ts';
import { TOWN_SLUGS, TOWN_NAMES, type TownSlug } from './towns.ts';
import nykopingEntrance from '../assets/images/locations/nykoping-entrance.jpg';

export { TOWN_SLUGS, TOWN_NAMES, type TownSlug };

export type ServiceKey =
  | 'akupunktur'
  | 'medicinsk-kinesisk-massage'
  | 'oljemassage'
  | 'tai-chi'
  | 'medicinsk-qigong'
  | 'halsa-pa-arbetsplatsen'
  | 'foretagsevent';

export interface Service {
  name: string;
  /** General (neutral) page. Town versions live at /<town><path> when registered in localized-pages. */
  path: string;
  /** Used in schema descriptions. */
  short: string;
  kind: 'behandling' | 'kurs' | 'foretag';
}

export const services: Record<ServiceKey, Service> = {
  akupunktur: { name: 'Akupunktur', path: '/behandling/akupunktur/', short: 'akupunktur', kind: 'behandling' },
  'medicinsk-kinesisk-massage': {
    name: 'Medicinsk kinesisk massage',
    path: '/behandling/medicinsk-kinesisk-massage/',
    short: 'medicinsk kinesisk massage (Tui Na)',
    kind: 'behandling',
  },
  oljemassage: { name: 'Oljemassage', path: '/behandling/oljemassage/', short: 'oljemassage', kind: 'behandling' },
  'tai-chi': { name: 'Tai Chi', path: '/kurser/tai-chi/', short: 'Tai Chi', kind: 'kurs' },
  'medicinsk-qigong': { name: 'Medicinsk Qigong', path: '/kurser/medicinsk-qigong/', short: 'medicinsk Qigong', kind: 'kurs' },
  'halsa-pa-arbetsplatsen': {
    name: 'Hälsa på arbetsplatsen',
    path: '/for-foretag/halsa-pa-arbetsplatsen/',
    short: 'friskvård för företag',
    kind: 'foretag',
  },
  foretagsevent: {
    name: 'Företagsevent & aktiviteter',
    path: '/for-foretag/foretagsevent-aktiviteter/',
    short: 'företagsevent',
    kind: 'foretag',
  },
};

/**
 * Hours wording for the "Tider" box on town pages (owner, 2026-11-28): 09:00–20:00 is the usual guideline, framed as
 * "vanligtvis" like kontakt.astro, since other times can be arranged. Clock times only here and in the hours FAQ.
 */
export const HOURS_TEXT = 'Vanligtvis alla dagar mellan kl. 09:00 och 20:00, men vi är flexibla och hittar en tid som passar dig.';

export interface Location {
  slug: TownSlug;
  name: string;
  /** "i Nyköping", for headings and copy. */
  inName: string;
  /** 1 = most important. */
  priority: 1 | 2 | 3;
  address: { street: string; zip: string; city: string; full: string };
  /** Google Business Profile pin. */
  geo: { lat: number; lng: number };
  /** Stable profile link (cid), used for schema hasMap/sameAs. */
  gbpUrl: string;
  /** Street-level Maps link for "Visa på Google Maps". */
  mapUrl: string;
  embedUrl: string;
  entrancePhoto?: ImageMetadata;
  entrancePhotoAlt?: string;
  /** One or two sentences on how to recognise the door. Only verified facts. */
  findUs?: string;
  /** Where courses are held in this town (shown on the hub's course group). */
  courseNote?: string;
  parking: string[];
  transit: string[];
  landmarks: string[];
  offers: ServiceKey[];
}

const allServices: ServiceKey[] = [
  'akupunktur',
  'medicinsk-kinesisk-massage',
  'oljemassage',
  'tai-chi',
  'medicinsk-qigong',
  'halsa-pa-arbetsplatsen',
  'foretagsevent',
];

const a = siteConfig.addresses;

export const locations: Record<TownSlug, Location> = {
  nykoping: {
    slug: 'nykoping',
    name: TOWN_NAMES.nykoping,
    inName: 'i Nyköping',
    priority: 1,
    address: { street: a.nykoping.street, zip: a.nykoping.zip, city: a.nykoping.city, full: a.nykoping.full },
    geo: { lat: 58.7539233, lng: 17.0129832 },
    gbpUrl: 'https://maps.google.com/?cid=14491629792738829674',
    mapUrl: a.nykoping.mapUrl,
    embedUrl: a.nykoping.embedUrl,
    entrancePhoto: nykopingEntrance,
    entrancePhotoAlt:
      'Entrén till Medidraken Hälsans Mottagning på Östra Storgatan 2 i Nyköping, glasdörren mellan Rockbaren och Brovakten',
    courseNote: 'Kurserna hålls i bra lokaler inomhus, och utomhus när vädret är fint.',
    findUs:
      'Entrén är glasdörren med skylten "Medidraken Hälsans Mottagning", mellan Rockbaren och Brovakten på Östra Storgatan.',
    // Source: research 2026-11-27 (nykoping.se/trafik--resor/parkering, OpenStreetMap). Keep wording general so it does not go stale.
    // Culturum tip from Johannes (owner, 2026-11-27): usually vacant spaces, short walk. It is PAID: municipal car park in
    // the red zone (nykoping.se/trafik--resor/parkering, checked 2026-11-28). Rates left out on purpose (they change, and a
    // free-hour trial runs to Dec 2026); the signs on site are what applies.
    parking: [
      'Vårt tips: parkera vid Culturum (biblioteket). Där brukar det finnas lediga platser, och det är nära till mottagningen.',
      'Både Culturum och gatuparkeringen i centrum är avgiftsbelagda. Betala med kort eller app (t.ex. Parkster eller EasyPark). Tider och avgifter står på skyltarna.',
    ],
    transit: [
      'Närmaste busshållplatser är Östra Kvarngatan och Stadshuset, några minuters promenad bort.',
      'Från Nyköpings centralstation tar promenaden drygt 10 minuter.',
    ],
    landmarks: ['Ett par minuters promenad från Stora torget och Sankt Nicolai kyrka.'],
    offers: allServices,
  },
  gnesta: {
    slug: 'gnesta',
    name: TOWN_NAMES.gnesta,
    inName: 'i Gnesta',
    priority: 2,
    address: { street: a.gnesta.street, zip: a.gnesta.zip, city: a.gnesta.city, full: a.gnesta.full },
    geo: { lat: 59.0426694, lng: 17.3161085 },
    gbpUrl: 'https://maps.google.com/?cid=1076983961258570872',
    mapUrl: a.gnesta.mapUrl,
    embedUrl: a.gnesta.embedUrl,
    // Source: research 2026-11-27 (OSRM walking route, sormlandstrafiken.se); parking + stuga from owner 2026-11-27.
    // Not claimed: a direct pendeltåg to Stockholm (line 48 only runs to Södertälje). Not said on purpose: that the
    // owners live here, or that sessions sometimes happen in the main house or outdoors (varies, would confuse).
    // Owner 2026-11-28: knock on the main door; treatments are usually in the cottage.
    findUs:
      'Knacka på huvudentrén när du kommer. Behandlingarna ges oftast i vår egen behandlingsstuga på tomten, i en lugn och avskild miljö.',
    courseNote: 'När vädret är fint tränar vi gärna utomhus.',
    parking: ['Du parkerar direkt utanför mottagningen.'],
    transit: ['Från Gnesta station (pendeltåg från Södertälje eller Mälartåg) är det cirka 1 km, ungefär 15 minuters promenad.'],
    landmarks: ['Ett par hundra meter söder om Frejahallen och Frejaskolan.'],
    offers: allServices,
  },
  oxelosund: {
    slug: 'oxelosund',
    name: TOWN_NAMES.oxelosund,
    inName: 'i Oxelösund',
    priority: 3,
    address: { street: a.oxelosund.street, zip: a.oxelosund.zip, city: a.oxelosund.city, full: a.oxelosund.full },
    geo: { lat: 58.6746785, lng: 17.1114411 },
    gbpUrl: 'https://maps.google.com/?cid=12914674605422547507',
    mapUrl: a.oxelosund.mapUrl,
    embedUrl: a.oxelosund.embedUrl,
    // Source: research 2026-11-27 (OpenStreetMap stops, Transit timetable data). Line numbers left out on purpose
    // (could not be confirmed on sormlandstrafiken.se and would go stale). Parking from owner 2026-11-27.
    parking: ['Vi har en egen stor parkering precis utanför. Som kund parkerar du där gratis så länge ditt besök varar.'],
    transit: [
      'Närmaste busshållplats är Trädgårdsgatan, cirka 100 meter bort, med bussar till och från Nyköping. Aktuella tider finns på sormlandstrafiken.se.',
      'Hållplatsen Esplanaden ligger cirka 250 meter bort.',
    ],
    landmarks: ['En kort promenad nordost om Oxelösunds centrum, nära brandstationen.'],
    // Courses are advertised here too and start when there is enough interest.
    courseNote: 'Kurserna hålls i bra lokaler inomhus, och utomhus när vädret är fint.',
    offers: allServices,
  },
};

export const locationList: Location[] = TOWN_SLUGS.map((slug) => locations[slug]);
