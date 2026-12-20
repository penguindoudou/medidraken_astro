// No practitioners or weekdays per town: nobody is fixed to one, and it would go stale.
import type { ImageMetadata } from 'astro';
import { siteConfig } from './site.ts';
import { TOWN_SLUGS, TOWN_NAMES, type TownSlug } from './towns.ts';
import nykopingEntrance from '../assets/images/locations/nykoping-entrance.jpg';
import nykopingRouteStation from '../assets/images/locations/routes/nykoping-centralstation.png';
import nykopingRouteBus from '../assets/images/locations/routes/nykoping-busstation.png';
import nykopingRouteStadshuset from '../assets/images/locations/routes/nykoping-stadshuset.png';
import nykopingRouteGripsholmsparken from '../assets/images/locations/routes/nykoping-gripsholmsparken.png';
import nykopingRouteStockholmsvagen from '../assets/images/locations/routes/nykoping-stockholmsvagen.png';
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

// Owner 2026-11-28: clock times only here and in the hours FAQ; other text says "efter överenskommelse".
export const HOURS_TEXT = 'Vanligtvis alla dagar mellan kl. 09:00 och 20:00, men vi är flexibla och hittar en tid som passar dig.';

/** Map images are rendered by scripts/route-maps/. */
export interface WalkingRoute {
  /** "Från Nyköpings centralstation" */
  from: string;
  /** Walking time as Google Maps states it (owner checked). */
  minutes: number;
  /** "1,4 km" */
  distance: string;
  /** Who gets off here, e.g. "Regionbussar, t.ex. från Oxelösund". City lines 1–3 may be named (unchanged since 2019);
   * regional line numbers stay out: they change. */
  servedBy?: string;
  /** Short turn-by-turn steps, matching the drawn route. */
  steps: string[];
  map: ImageMetadata;
  mapAlt: string;
  directionsUrl: string;
  /** Shown as its own fold-out with map. The rest share one compact "närmare hållplatser" fold.
   *  Only the routes the owner walked through (centralstation, busstation; 2026-12) are primary. */
  primary?: boolean;
}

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
  walkingRoutes?: WalkingRoute[];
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
    // Stops checked 2026-11-28 against Sörmlandstrafiken's planner (stop list + sample trips). "Östra Kvarngatan" and
    // "Källbrinken" are still in OpenStreetMap but are NOT stops any more: don't name them.
    transit: [
      // The nearby stops themselves are listed in LocationInfo's "Hållplatser närmare mottagningen" fold.
      'Vissa bussar från Gnesta och Trosa stannar vid Stockholmsvägen innan de kommer till busstationen, så där kan du kliva av närmare. Reseplaneraren visar om din buss gör det.',
    ],
    landmarks: ['Ett par minuters promenad från Stora torget och Sankt Nicolai kyrka.'],
    // Times and distances as Google Maps walking directions show them (owner checked 2026-11-28); steps match the streets
    // drawn in the map images. Nearby-stop links are the owner's, tracking params swapped for ?hl=sv. The station link
    // ends in !5i1 so Google opens the Brunnsgatan alternative, not its riverside default; the Stockholmsvägen link opens
    // the Skjutsaregatan one the same way. !5i1 only works if the counts before it are raised too (!4m15!4m14, as Google's
    // own URL after clicking an alternative); checked in Chromium 2026-12-20. servedBy from Sörmlandstrafiken sample trips
    // 2026-11-28 and 2026-12-20 (Stadshuset: city line 3; Gripsholmsparken: city line 1 + some regional runs from Gnesta;
    // Stockholmsvägen: city 1, 2 + regional 510/525/554/656/710/759). Areas per plans/seo/nykoping-access-and-areas.md.
    walkingRoutes: [
      {
        from: 'Från hållplats Stadshuset',
        minutes: 5,
        distance: '350 m',
        servedBy: 'Stadsbuss 3 från busstationen och Brandholmen',
        steps: [
          'Gå till Behmbrogatan och följ den norrut förbi Stora torget.',
          'Sväng höger in på gågatan Västra Storgatan och gå över Stadsbron.',
          'Mottagningen ligger direkt efter bron, på höger sida: Östra Storgatan 2.',
        ],
        map: nykopingRouteStadshuset,
        mapAlt:
          'Karta över gångvägen från hållplats Stadshuset via Behmbrogatan och Västra Storgatan över Stadsbron till Medidraken på Östra Storgatan 2',
        directionsUrl:
          'https://www.google.com/maps/dir/Stadshuset,+611+32+Nyk%C3%B6ping/Medidraken+H%C3%A4lsans+Mottagning,+%C3%96stra+Storgatan+2,+611+34+Nyk%C3%B6ping/@58.7530219,17.0086347,17z/data=!3m1!4b1!4m14!4m13!1m5!1m1!1s0x465f2d71e97049f3:0x67ac01c06e7451ed!2m2!1d17.0097089!2d58.75209!1m5!1m1!1s0x465f2d6dfff389ed:0xc91c9c843caa656a!2m2!1d17.0129832!2d58.7539233!3e2?hl=sv',
      },
      {
        from: 'Från hållplats Gripsholmsparken',
        minutes: 5,
        distance: '400 m',
        servedBy: 'Stadsbuss 1 från centralstationen, Oppeby, Harg och Bryngelstorp, och vissa regionbussar från Gnesta',
        steps: [
          'Gå västerut längs Östra Storgatan, mot ån.',
          'Mottagningen ligger på vänster sida, precis före Stadsbron: Östra Storgatan 2.',
        ],
        map: nykopingRouteGripsholmsparken,
        mapAlt: 'Karta över gångvägen från hållplats Gripsholmsparken rakt västerut längs Östra Storgatan till Medidraken på Östra Storgatan 2',
        directionsUrl:
          'https://www.google.com/maps/dir/Gripsholmsparken,+611+34+Nyk%C3%B6ping/Medidraken+H%C3%A4lsans+Mottagning,+%C3%96stra+Storgatan+2,+611+34+Nyk%C3%B6ping/@58.7546952,17.0132977,17z/data=!3m1!4b1!4m14!4m13!1m5!1m1!1s0x465f2d70adbf2a7b:0xe22f9c3095ff6990!2m2!1d17.0188101!2d58.75544!1m5!1m1!1s0x465f2d6dfff389ed:0xc91c9c843caa656a!2m2!1d17.0129832!2d58.7539233!3e2?hl=sv',
      },
      {
        from: 'Från hållplats Stockholmsvägen',
        minutes: 7,
        distance: '500 m',
        servedBy: 'Stadsbuss 1 och 2, bland annat från Arnö, Brandkärr och Oppeby, och regionbussar från Trosa och Tystberga',
        steps: [
          'Gå söderut längs Skjutsaregatan.',
          'Sväng höger in på Östra Storgatan.',
          'Mottagningen ligger på vänster sida, precis före Stadsbron: Östra Storgatan 2.',
        ],
        map: nykopingRouteStockholmsvagen,
        mapAlt: 'Karta över gångvägen från hållplats Stockholmsvägen via Skjutsaregatan och Östra Storgatan till Medidraken på Östra Storgatan 2',
        directionsUrl:
          'https://www.google.com/maps/dir/Stockholmsv%C3%A4gen,+611+33+Nyk%C3%B6ping/Medidraken+H%C3%A4lsans+Mottagning,+%C3%96stra+Storgatan+2,+611+34+Nyk%C3%B6ping/@58.7554074,17.0113586,17z/data=!3m1!4b1!4m15!4m14!1m5!1m1!1s0x465f2d76d75be0dd:0x6af1e4dad8cd6014!2m2!1d17.0153!2d58.756886!1m5!1m1!1s0x465f2d6dfff389ed:0xc91c9c843caa656a!2m2!1d17.0129832!2d58.7539233!3e2!5i1?hl=sv',
      },
      {
        from: 'Från Nyköpings busstation',
        primary: true,
        minutes: 13,
        distance: '950 m',
        servedBy: 'Regionbussar, t.ex. från Oxelösund',
        steps: [
          'Gå norrut längs Teatergatan till Västra Kvarngatan.',
          'Sväng höger och sedan direkt vänster in på Fruängsgatan.',
          'Sväng höger in på gågatan Västra Storgatan och följ den hela vägen över Stadsbron.',
          'Mottagningen ligger direkt efter bron, på höger sida: Östra Storgatan 2.',
        ],
        map: nykopingRouteBus,
        mapAlt:
          'Karta över gångvägen från Nyköpings busstation via Teatergatan och Västra Storgatan över Stadsbron till Medidraken på Östra Storgatan 2',
        directionsUrl:
          'https://www.google.com/maps/dir/Nyk%C3%B6ping+busstation,+611+31+Nyk%C3%B6ping/Medidraken+H%C3%A4lsans+Mottagning,+%C3%96stra+Storgatan+2,+611+34+Nyk%C3%B6ping/@58.7516443,17.0021917,16z/data=!3m1!4b1!4m14!4m13!1m5!1m1!1s0x465f2d6c5326e181:0xde812d3d3651f3a9!2m2!1d17.0016999!2d58.74931!1m5!1m1!1s0x465f2d6dfff389ed:0xc91c9c843caa656a!2m2!1d17.0129832!2d58.7539233!3e2?hl=sv',
      },
      {
        from: 'Från Nyköpings centralstation',
        primary: true,
        minutes: 19,
        distance: '1,4 km',
        servedBy: 'Tåg. Du kan också ta stadsbussen vidare till Gripsholmsparken.',
        steps: [
          'Gå österut längs Södra Bangårdsgatan.',
          'Sväng höger in på Brunnsgatan och följ den ner till gågatan Västra Storgatan.',
          'Sväng vänster och följ Västra Storgatan hela vägen över Stadsbron.',
          'Mottagningen ligger direkt efter bron, på höger sida: Östra Storgatan 2.',
        ],
        map: nykopingRouteStation,
        mapAlt:
          'Karta över gångvägen från Nyköpings centralstation via Södra Bangårdsgatan, Brunnsgatan och Västra Storgatan över Stadsbron till Medidraken på Östra Storgatan 2',
        directionsUrl:
          'https://www.google.com/maps/dir/Nyk%C3%B6ping+Centralstation,+611+30+Nyk%C3%B6ping/Medidraken+H%C3%A4lsans+Mottagning,+%C3%96stra+Storgatan+2,+611+34+Nyk%C3%B6ping/@58.7545019,16.9988921,16z/data=!3m1!4b1!4m15!4m14!1m5!1m1!1s0x465f2d0dabd0480f:0x205d60b51cafe83f!2m2!1d16.9953599!2d58.75597!1m5!1m1!1s0x465f2d6dfff389ed:0xc91c9c843caa656a!2m2!1d17.0129832!2d58.7539233!3e2!5i1?hl=sv',
      },
    ],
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
    // Source: research 2026-11-27 (OSRM walking route, sormlandstrafiken.se); parking, door, stuga and trains from owner.
    // 2026-12-20: Google Maps walk station → clinic 850 m, 13 min; SL planner: Stockholm City → line 40, change at
    // Södertälje hamn → line 48; Frejaskolan stop 350 m, 4 min (lines 525, 543, 589).
    // Copy describes only the behandlingsstuga.
    findUs:
      'Knacka på huvudentrén när du kommer. Behandlingarna ges oftast i vår egen behandlingsstuga på tomten, i en lugn och avskild miljö.',
    courseNote: 'När vädret är fint tränar vi gärna utomhus.',
    parking: ['Du parkerar direkt utanför mottagningen.'],
    transit: [
      'Från Gnesta station (Mälartåg, eller pendeltåg från Stockholm med byte i Södertälje hamn) är det knappt 1 km, cirka 13 minuters promenad.',
      'Närmaste busshållplats är Frejaskolan, cirka 4 minuters promenad.',
    ],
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
      'Närmaste busshållplats är Trädgårdsgatan, cirka 100 meter bort, med bussar till och från Nyköping.',
      'Hållplatsen Esplanaden ligger cirka 250 meter bort.',
    ],
    landmarks: ['En kort promenad nordost om Oxelösunds centrum, nära brandstationen.'],
    // Courses are advertised here too and start when there is enough interest.
    courseNote: 'Kurserna hålls i bra lokaler inomhus, och utomhus när vädret är fint.',
    offers: allServices,
  },
};

export const locationList: Location[] = TOWN_SLUGS.map((slug) => locations[slug]);
