// JSON-LD builders for the clinics. BaseLayout prints all clinics on the homepage and the
// matching clinic on town pages; town pages add a Service that points at their clinic's @id.
import { siteConfig } from '../data/site.ts';
import { locations, services, type TownSlug } from '../data/locations.ts';
import { hubHref } from './location.ts';

const url = siteConfig.url;

export const organizationId = `${url}/#organization`;
export const clinicId = (town: TownSlug) => `${url}/#${town}`;

const openingHoursSpec = [
  {
    '@type': 'OpeningHoursSpecification',
    dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'],
    opens: '09:00',
    closes: '20:00',
  },
];

const platforms = [
  'http://schema.org/DesktopWebPlatform',
  'http://schema.org/MobileWebPlatform',
  'http://schema.org/IOSPlatform',
  'http://schema.org/AndroidPlatform',
];

const bookingAction = [
  {
    '@type': 'ReserveAction',
    name: 'Boka tid hos Medidraken',
    description:
      'Alla personliga tjänster sker på bokad tid — kurser, privatbehandlingar, privat träning, workshops, hälsoresor, skräddarsydda hälsodagar och övriga önskemål.',
    target: { '@type': 'EntryPoint', urlTemplate: `${url}/kontakt`, actionPlatform: platforms },
    result: { '@type': 'Reservation', name: 'Bokad tid hos Medidraken' },
  },
  {
    '@type': 'ReserveAction',
    name: 'Företagsförfrågan & offert',
    description:
      'Företag kan boka TCM-behandlingar på arbetsplatsen, skräddarsydda hälsodagar och andra företagsupplevelser. Kontakta oss för offert.',
    target: { '@type': 'EntryPoint', urlTemplate: `${url}/for-foretag/kontakt-offert/`, actionPlatform: platforms },
    result: { '@type': 'Reservation', name: 'Offertförfrågan för företag' },
  },
];

// Both contacts present on every location — Linnéa for bookings, Johannes for courses/corporate/other.
const locationContactPoints = [
  {
    '@type': 'ContactPoint',
    telephone: siteConfig.phones.linnea.clean,
    contactType: 'customer service',
    name: siteConfig.phones.linnea.name,
    description: siteConfig.phones.linnea.role,
    areaServed: 'SE',
    availableLanguage: 'Swedish',
  },
  {
    '@type': 'ContactPoint',
    telephone: siteConfig.phones.johannes.clean,
    contactType: 'reservations',
    name: siteConfig.phones.johannes.name,
    description: siteConfig.phones.johannes.role,
    areaServed: 'SE',
    availableLanguage: 'Swedish',
  },
];

function joinSv(items: string[]): string {
  return items.length <= 1 ? items.join('') : `${items.slice(0, -1).join(', ')} och ${items[items.length - 1]}`;
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function clinicDescription(town: TownSlug): string {
  const loc = locations[town];
  const offered = loc.offers.map((k) => services[k]).filter((s) => s.kind !== 'foretag');
  const hasCompany = loc.offers.some((k) => services[k].kind === 'foretag');
  return [
    `${capitalize(joinSv(offered.map((s) => s.short)))} ${loc.inName}.`,
    `Medidraken erbjuder TCM-behandlingar på ${loc.address.full}, alla dagar efter överenskommelse.`,
    hasCompany ? 'Företagsbehandlingar på plats möjliga.' : '',
  ]
    .filter(Boolean)
    .join(' ');
}

export function clinicSchema(town: TownSlug, opts: { imageUrl: string }) {
  const loc = locations[town];
  return {
    '@context': 'https://schema.org',
    '@type': 'MedicalBusiness',
    '@id': clinicId(town),
    name: `${siteConfig.alternateName} - ${loc.name}`,
    description: clinicDescription(town),
    image: opts.imageUrl,
    url: `${url}${hubHref(town)}`,
    telephone: siteConfig.phones.linnea.clean,
    contactPoint: locationContactPoints,
    email: siteConfig.email,
    priceRange: '$$',
    medicalSpecialty: ['Acupuncture', 'Physical Medicine', 'Preventive Medicine'],
    address: {
      '@type': 'PostalAddress',
      streetAddress: loc.address.street,
      addressLocality: loc.address.city,
      postalCode: loc.address.zip,
      addressCountry: 'SE',
    },
    geo: { '@type': 'GeoCoordinates', latitude: loc.geo.lat, longitude: loc.geo.lng },
    hasMap: loc.gbpUrl,
    areaServed: [
      { '@type': 'City', name: 'Nyköping' },
      { '@type': 'City', name: 'Gnesta' },
      { '@type': 'City', name: 'Oxelösund' },
    ],
    openingHoursSpecification: openingHoursSpec,
    potentialAction: bookingAction,
    parentOrganization: { '@id': organizationId },
    sameAs: [loc.gbpUrl, siteConfig.social.facebook],
  };
}

/** A service offered at one clinic. `provider` ties the page to that clinic's @id. */
export function townServiceSchema(opts: {
  town: TownSlug;
  name: string;
  serviceType: string;
  pageUrl: string;
  description: string;
}) {
  const loc = locations[opts.town];
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${opts.pageUrl}#service`,
    name: `${opts.name} ${loc.inName}`,
    serviceType: opts.serviceType,
    description: opts.description,
    url: opts.pageUrl,
    provider: { '@id': clinicId(opts.town) },
    areaServed: { '@type': 'City', name: loc.name },
  };
}

/** A service on a general (all towns) page. Provider is the organisation: clinic nodes are only output on town pages. */
export function generalServiceSchema(opts: {
  name: string;
  serviceType: string;
  pageUrl: string;
  description: string;
  towns: TownSlug[];
}) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    '@id': `${opts.pageUrl}#service`,
    name: opts.name,
    serviceType: opts.serviceType,
    description: opts.description,
    url: opts.pageUrl,
    provider: { '@type': 'Organization', '@id': organizationId, name: siteConfig.name, url },
    areaServed: opts.towns.map((t) => ({ '@type': 'City', name: locations[t].name })),
  };
}

export function breadcrumbSchema(items: { name: string; path: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: `${url}${item.path}`,
    })),
  };
}
