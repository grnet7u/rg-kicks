// Upcoming Kobe releases, checked 2026-11-30. These are links out, not products sold here.
// Only the Kobe 3 "Jalen Brunson" is on Nike SNKRS so far ("Available 12/11 at 3:00 PM", no time
// zone or year shown; footwearmagazine.com confirms 11 Dec 2026). Its photo is copied from that
// SNKRS page into Storage and credited. The rest are not on SNKRS yet: their dates come from
// sneaker news (houseofheat.co), marked reported, and the card links to that report instead.
// Colors and height drive the drawing shown when there is no photo.
export const SNKRS_CHECKED = '2026-11-30';
const REPORT = 'https://houseofheat.co/nike/nike-kobe-protro-releases-2026-2027';

export const KOBE_RELEASES = [
  { name: 'Kobe 3 Low Protro "Jalen Brunson"', colorway: 'Arancia', style: 'JA7845-800', date: '2026-12-11', onSnkrs: true,
    url: 'https://www.nike.com/launch/t/kobe-3-low-protro-jalen-brunson', image: 'releases/kobe-3-low-protro-jalen-brunson.jpg',
    colors: ['orange', 'blue'], height: 'low' },
  // Reported for 25 Dec ("Holiday 2026" in the article body); not on SNKRS yet.
  { name: 'Kobe 6 Protro "Coals"', colorway: null, style: 'IO6261-001', date: '2026-12-25', onSnkrs: false,
    url: REPORT, colors: ['black', 'red'], height: 'low' },
  { name: 'Kobe X Protro "5 AM Flight"', colorway: null, style: 'IQ5339-400', date: null, season: 'holiday2026', onSnkrs: false,
    url: REPORT, colors: ['blue', 'black'], height: 'low' },
  { name: 'Kobe 4 Protro "All-Star"', colorway: null, style: 'IU7481-600', date: null, season: 'spring2027', onSnkrs: false,
    url: REPORT, colors: ['red', 'white'], height: 'low' },
  { name: 'Kobe 8 Protro "Easter"', colorway: null, style: null, date: null, season: 'spring2027', onSnkrs: false,
    url: REPORT, colors: ['purple', 'yellow'], height: 'low' },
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
