import { parseISO, startOfMonth, endOfMonth, getUnixTime } from 'date-fns';

export function parseTimestampRange(startDate?: string, endDate?: string): {
  oldest: number;
  latest: number;
} {
  let oldest: number;
  let latest: number;

  if (startDate) {
    const start = parseISO(startDate);
    oldest = getUnixTime(start);
  } else {
    const firstDayOfMonth = startOfMonth(new Date());
    oldest = getUnixTime(firstDayOfMonth);
  }

  if (endDate) {
    const end = parseISO(endDate);
    latest = getUnixTime(end);
  } else {
    const lastDayOfMonth = endOfMonth(new Date());
    latest = getUnixTime(lastDayOfMonth);
  }

  return { oldest, latest };
}

export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp * 1000);
  return date.toISOString();
}