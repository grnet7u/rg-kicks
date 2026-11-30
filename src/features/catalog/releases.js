// Upcoming Kobe releases, checked 2026-11-30. These are links out, not products sold here.
// Only the Kobe 3 "Jalen Brunson" is on Nike SNKRS so far ("Available 12/11 at 3:00 PM", no time
// zone or year shown; footwearmagazine.com confirms 11 Dec 2026). The rest are not on SNKRS yet:
// their dates come from sneaker news (houseofheat.co), marked reported, and each card links to that
// report instead. Photos are copied into Storage and credited (`credit`); the Kobe 4 photo shows the
// 2009 original in the same colourway because no Protro photo was out yet.
// Colors and height drive the drawing shown when there is no photo.
export const SNKRS_CHECKED = '2026-11-30';
const HOH = 'https://houseofheat.co/nike/';

export const KOBE_RELEASES = [
  { name: 'Kobe 3 Low Protro "Jalen Brunson"', colorway: 'Arancia', style: 'JA7845-800', date: '2026-12-11', onSnkrs: true,
    url: 'https://www.nike.com/launch/t/kobe-3-low-protro-jalen-brunson', image: 'releases/kobe-3-low-protro-jalen-brunson.jpg', credit: 'Nike SNKRS',
    colors: ['orange', 'blue'], height: 'low' },
  // Reported for 25 Dec ("Holiday 2026" in the article body); not on SNKRS yet.
  { name: 'Kobe 6 Protro "Coals"', colorway: null, style: 'IO6261-001', date: '2026-12-25', onSnkrs: false,
    url: `${HOH}nike-kobe-6-coals-protro-io6261-001-release-date`, image: 'releases/kobe-6-protro-coals.jpg', credit: 'House of Heat',
    colors: ['black', 'yellow'], height: 'low' },
  { name: 'Kobe X Protro "5 AM Flight"', colorway: null, style: 'IQ5339-400', date: null, season: 'holiday2026', onSnkrs: false,
    url: `${HOH}nike-kobe-x-5am-flight-iq5339-400-release-date`, image: 'releases/kobe-x-protro-5am-flight.jpg', credit: 'House of Heat',
    colors: ['blue', 'black'], height: 'low' },
  { name: 'Kobe 4 Protro "All-Star"', colorway: null, style: 'IU7481-600', date: null, season: 'spring2027', onSnkrs: false,
    url: `${HOH}nike-kobe-4-protro-all-star-iu7481-600`, image: 'releases/kobe-4-protro-all-star.jpg', credit: 'House of Heat · 2009',
    colors: ['red', 'white'], height: 'low' },
  { name: 'Kobe 8 Protro "Easter"', colorway: null, style: 'JA7323-100', date: null, season: 'spring2027', onSnkrs: false,
    url: `${HOH}nike-kobe-8-easter-2027`, image: 'releases/kobe-8-protro-easter.jpg', credit: 'GOAT via House of Heat',
    colors: ['purple', 'green'], height: 'low' },
];

// 'upcoming' (date after today), 'released' (date reached) or 'listed' (no date yet).
// Dates are compared as calendar days (YYYY-MM-DD) because SNKRS gives no time zone.
export function releaseStatus(release, today = new Date().toISOString().slice(0, 10)) {
  if (!release.date) return 'listed';
  return release.date > today ? 'upcoming' : 'released';
}

// Upcoming first (soonest first), then undated listings in list order, then past releases.
export function sortReleases(releases, today) {
  const rank = { upcoming: 0, listed: 1, released: 2 };
  return [...releases].sort((a, b) => rank[releaseStatus(a, today)] - rank[releaseStatus(b, today)]
    || (a.date ?? '9999').localeCompare(b.date ?? '9999'));
}
