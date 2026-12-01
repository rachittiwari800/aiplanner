export interface ActivityPricing {
  status: 'verified' | 'unverified';
  label?: string;
  sourceUrl?: string;
  verifiedAt?: string;
}

interface ActivityPriceSource {
  destinations: string[];
  activityNames: string[];
  label: string;
  sourceUrl: string;
  verifiedAt: string;
}

interface ItineraryActivity {
  title?: unknown;
  location?: unknown;
  estimatedCost?: unknown;
  pricing?: unknown;
  [key: string]: unknown;
}

interface ItineraryDay {
  activities?: ItineraryActivity[];
  [key: string]: unknown;
}

interface GeneratedItinerary {
  itinerary?: ItineraryDay[];
  [key: string]: unknown;
}

const officialPriceSources: ActivityPriceSource[] = [
  {
    destinations: ['Agra'],
    activityNames: ['Taj Mahal'],
    label: 'INR 50/adult for Indian visitors; INR 200 extra for the main mausoleum. Foreign/NRI ticket is marked closed on the official page.',
    sourceUrl: 'https://www.tajmahal.gov.in/ticketing.aspx',
    verifiedAt: '2026-12-01',
  },
  {
    destinations: ['Munnar', 'Kerala'],
    activityNames: ['Eravikulam National Park'],
    label: 'INR 200/adult Indian; INR 500/foreign adult; INR 50 reservation fee per ticket',
    sourceUrl: 'https://www.eravikulamnationalpark.in/landing/axRegister.php',
    verifiedAt: '2026-12-01',
  },
  {
    destinations: ['Paris'],
    activityNames: ['Louvre'],
    label: 'EUR 32/adult for EEA visitors; other visitor rates apply',
    sourceUrl: 'https://www.louvre.fr/en/visit/hours-admission',
    verifiedAt: '2026-12-01',
  },
  {
    destinations: ['Rome'],
    activityNames: ['Vatican Museums'],
    label: 'EUR 20/adult at the door, or EUR 25 with official online booking (2026)',
    sourceUrl: 'https://www.museivaticani.va/content/museivaticani/en/organizza-visita/tariffe-e-biglietti.html',
    verifiedAt: '2026-12-01',
  },
  {
    destinations: ['Tokyo'],
    activityNames: ['Tokyo Skytree'],
    label: 'From JPY 3,000/adult for both observation decks; date-dependent',
    sourceUrl: 'https://en.tokyo-skytree.jp/ticket/',
    verifiedAt: '2026-12-01',
  },
];

const normalize = (value: string) =>
  value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export function attachOfficialActivityPrices<T extends GeneratedItinerary>(itinerary: T, destination: string): T {
  const normalizedDestination = normalize(destination);

  return {
    ...itinerary,
    itinerary: itinerary.itinerary?.map((day) => ({
      ...day,
      activities: day.activities?.map((activity) => {
        const activityText = normalize(
          [activity.title, activity.location].filter((value): value is string => typeof value === 'string').join(' ')
        );
        const source = officialPriceSources.find((entry) =>
          entry.destinations.some((name) => normalizedDestination.includes(normalize(name))) &&
          entry.activityNames.some((name) => activityText.includes(normalize(name)))
        );
        const safeActivity = { ...activity };
        delete safeActivity.estimatedCost;
        delete safeActivity.pricing;

        return {
          ...safeActivity,
          pricing: source
            ? {
              status: 'verified' as const,
              label: source.label,
              sourceUrl: source.sourceUrl,
              verifiedAt: source.verifiedAt,
            }
            : { status: 'unverified' as const },
        };
      }),
    })),
  };
}
