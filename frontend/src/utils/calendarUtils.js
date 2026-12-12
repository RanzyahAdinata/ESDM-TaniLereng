/**
 * Dynamic Indonesian calendar & weekly schedule helpers.
 * Computes actual date, month/year label, current week (1-4), and exact
 * date ranges for each week of the current month.
 */

export function getActualCalendarInfo(now = new Date()) {
  const year = now.getFullYear();
  const monthIndex = now.getMonth(); // 0..11
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const monthShort = now.toLocaleDateString('id-ID', { month: 'short' });
  const monthLong = now.toLocaleDateString('id-ID', { month: 'long' });
  const todayFull = now.toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const monthYearLabel = `${monthLong} ${year}`;
  const monthKey = `${year}-${String(monthIndex + 1).padStart(2, '0')}`;

  // Map day 1..31 into 4 clean weekly slots
  const currentWeek =
    dayOfMonth <= 7 ? 1 : dayOfMonth <= 14 ? 2 : dayOfMonth <= 21 ? 3 : 4;

  const weeks = [
    { week: 1, startDay: 1, endDay: 7, rangeShort: `1–7 ${monthShort}`, rangeCompact: '1–7' },
    { week: 2, startDay: 8, endDay: 14, rangeShort: `8–14 ${monthShort}`, rangeCompact: '8–14' },
    { week: 3, startDay: 15, endDay: 21, rangeShort: `15–21 ${monthShort}`, rangeCompact: '15–21' },
    {
      week: 4,
      startDay: 22,
      endDay: daysInMonth,
      rangeShort: `22–${daysInMonth} ${monthShort}`,
      rangeCompact: `22–${daysInMonth}`,
    },
  ];

  return {
    year,
    monthShort,
    monthLong,
    monthYearLabel,
    monthKey,
    todayFull,
    dayOfMonth,
    currentWeek,
    weeks,
  };
}
