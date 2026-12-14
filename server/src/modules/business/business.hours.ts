/** Shop timings are read in Indian time, like every other Eddy calendar rule. */
export const SHOP_TIME_ZONE = 'Asia/Kolkata';

/**
 * Weekly opening hours. days: 0 = Sunday … 6 = Saturday.
 * Times are 24-hour "HH:MM". A closing time earlier than the opening time
 * means the shop stays open past midnight into the next day.
 */
export interface OpeningHours {
  days: number[];
  openTime: string;
  closeTime: string;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const toMinutes = (time: string): number => {
  const [hours, minutes] = time.split(':').map(Number);
  return hours * 60 + minutes;
};

/** Day of week and minute of day in Indian time. */
const shopClock = (now: Date): { day: number; minute: number } => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: SHOP_TIME_ZONE,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value ?? '';
  return {
    day: WEEKDAYS.indexOf(part('weekday')),
    minute: Number(part('hour')) * 60 + Number(part('minute')),
  };
};

export const isOpenAt = (hours: OpeningHours, now: Date = new Date()): boolean => {
  const { day, minute } = shopClock(now);
  const open = toMinutes(hours.openTime);
  const close = toMinutes(hours.closeTime);
  if (open < close) {
    return hours.days.includes(day) && minute >= open && minute < close;
  }
  // Past midnight: open from openTime today, or until closeTime after yesterday's opening.
  const yesterday = (day + 6) % 7;
  return (hours.days.includes(day) && minute >= open) ||
    (hours.days.includes(yesterday) && minute < close);
};
