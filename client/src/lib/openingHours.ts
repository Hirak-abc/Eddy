/**
 * Weekly shop timings, as stored by the server. days: 0 = Sunday … 6 = Saturday.
 * Times are 24-hour "HH:MM"; a closing time before the opening time means the
 * shop is open past midnight.
 */
export interface OpeningHours {
  days: number[];
  openTime: string;
  closeTime: string;
}

const SHOP_TIME_ZONE = 'Asia/Kolkata';
const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

/** Monday-first order for pickers and summaries. */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
export const dayLabel = (day: number) => SHORT_DAYS[day];

/** "18:00" → "6:00 PM". */
export const formatShopTime = (time: string) => {
  const [hours, minutes] = time.split(':').map(Number);
  const suffix = hours >= 12 ? 'PM' : 'AM';
  return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${suffix}`;
};

/** "Mon – Sun", "Mon – Sat", or "Mon, Wed, Fri". */
export const describeDays = (days: number[]) => {
  const ordered = WEEK_ORDER.filter((day) => days.includes(day));
  if (ordered.length === 0) return 'No days';
  const positions = ordered.map((day) => WEEK_ORDER.indexOf(day));
  const consecutive = positions.every((position, index) => index === 0 || position === positions[index - 1] + 1);
  if (ordered.length > 2 && consecutive) {
    return `${dayLabel(ordered[0])} – ${dayLabel(ordered[ordered.length - 1])}`;
  }
  return ordered.map(dayLabel).join(', ');
};

export const describeHours = (hours: OpeningHours) =>
  `${describeDays(hours.days)} · ${formatShopTime(hours.openTime)} – ${formatShopTime(hours.closeTime)}`;

/**
 * Owner preview only: customers get their Open/Closed status from the server,
 * which applies the same rule.
 */
export const isOpenNowPreview = (hours: OpeningHours, now: Date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: SHOP_TIME_ZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  const day = SHORT_DAYS.indexOf(part('weekday'));
  const minute = Number(part('hour')) * 60 + Number(part('minute'));
  const toMinutes = (time: string) => {
    const [h, m] = time.split(':').map(Number);
    return h * 60 + m;
  };
  const open = toMinutes(hours.openTime);
  const close = toMinutes(hours.closeTime);
  if (open < close) return hours.days.includes(day) && minute >= open && minute < close;
  const yesterday = (day + 6) % 7;
  return (hours.days.includes(day) && minute >= open) || (hours.days.includes(yesterday) && minute < close);
};
