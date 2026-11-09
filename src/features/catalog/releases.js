// Kobe releases listed on Nike SNKRS, checked 2026-11-09 on nike.com/launch. These are links out,
// not products sold here. Only the first two had a date on SNKRS ("Available 11/11 at 3:00 PM",
// "Available 11/18 at 3:00 PM"; Nike shows no time zone). The rest had no date, so date is null.
// Colors and height only drive the drawing; Nike images are not copied.
export const SNKRS_CHECKED = '2026-11-09';

export const KOBE_RELEASES = [
  { name: 'Kobe 8 Protro "Shanghai Fireworks"', colorway: 'Laser Orange / Safety Orange', style: 'IO6259-800', date: '2026-11-11',
    url: 'https://www.nike.com/launch/t/kobe-8-protro-shanghai-fireworks-laser-orange-and-safety-orange', colors: ['orange', 'yellow'], height: 'low' },
  { name: 'Kobe 9 EM Low Protro', colorway: 'Laser Crimson / Obsidian', style: 'IO6262-600', date: '2026-11-18',
    url: 'https://www.nike.com/launch/t/kobe-9-em-low-protro-laser-crimson-and-obsidian', colors: ['red', 'black'], height: 'low' },
  { name: 'Kobe 11 Protro', colorway: 'Black / Metallic Gold', style: 'IU4902-900', date: null,
    url: 'https://www.nike.com/launch/t/kobe-11-protro-black-and-metallic-gold', colors: ['black', 'yellow'], height: 'low' },
  { name: 'Kobe 6 Protro "Jalen Brunson"', colorway: 'Hyper Turquoise / Metallic Copper', style: 'IQ5774-300', date: null,
    url: 'https://www.nike.com/launch/t/kobe-6-protro-jalen-brunson-na', colors: ['blue', 'orange'], height: 'low' },
  // SNKRS says Exclusive Access goes out "December 5" without a year, so it stays undated.
  { name: 'Kobe 6 Protro "Reverse"', colorway: 'Exclusive Access', style: null, date: null,
    url: 'https://www.nike.com/launch/t/kobe-6-protro-reverse-launch-details', colors: ['green', 'black'], height: 'low' },
];

// 'upcoming' (date after today), 'released' (date reached) or 'listed' (no date on SNKRS).
// Dates are compared as calendar days (YYYY-MM-DD) because SNKRS gives no time zone.
export function releaseStatus(release, today = new Date().toISOString().slice(0, 10)) {
  if (!release.date) return 'listed';
  return release.date > today ? 'upcoming' : 'released';
}

// Upcoming first (soonest first), then undated listings, then past releases.
export function sortReleases(releases, today) {
  const rank = { upcoming: 0, listed: 1, released: 2 };
  return [...releases].sort((a, b) => rank[releaseStatus(a, today)] - rank[releaseStatus(b, today)]
    || (a.date ?? '9999').localeCompare(b.date ?? '9999'));
}
