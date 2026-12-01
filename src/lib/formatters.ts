import type { EmailDeliveryStatus } from '@/modules/events-programs';

export interface EventDateParts {
  month: string;
  day: string;
  year: string;
  timeRange: string;
  fullDate: string;
}

const MONTHS_SHORT = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MAY',
  'JUN',
  'JUL',
  'AUG',
  'SEP',
  'OCT',
  'NOV',
  'DEC',
];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

export function formatEventDateParts(startsAt: string, endsAt: string): EventDateParts {
  const start = new Date(startsAt);
  const end = new Date(endsAt);

  if (Number.isNaN(start.getTime())) {
    return {
      month: 'TBD',
      day: '--',
      year: '',
      timeRange: '',
      fullDate: startsAt,
    };
  }

  const month = MONTHS_SHORT[start.getUTCMonth()] ?? 'TBD';
  const day = pad2(start.getUTCDate());
  const year = String(start.getUTCFullYear());
  const startTime = `${pad2(start.getUTCHours())}:${pad2(start.getUTCMinutes())}`;
  const endTime = Number.isNaN(end.getTime())
    ? ''
    : `${pad2(end.getUTCHours())}:${pad2(end.getUTCMinutes())}`;

  const timeRange = endTime ? `${startTime} – ${endTime}` : startTime;
  const fullDate = `${month} ${Number(day)}, ${year}${timeRange ? ` • ${timeRange}` : ''}`;

  return { month, day, year, timeRange, fullDate };
}

export function formatIsoDateShort(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function toDateTimeLocalValue(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())}T${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

export function fromDateTimeLocalValue(localVal: string): string {
  if (!localVal) return new Date().toISOString();
  const normalized = localVal.endsWith('Z') ? localVal : `${localVal}:00Z`;
  const d = new Date(normalized);
  return Number.isNaN(d.getTime()) ? new Date().toISOString() : d.toISOString();
}

export function getEmailStatusBadge(status: EmailDeliveryStatus): {
  label: string;
  className: string;
} {
  switch (status) {
    case 'sent':
      return {
        label: 'Email Sent',
        className: 'bg-secondary-light text-secondary-dark',
      };
    case 'logged':
      return {
        label: 'Logged (Dev)',
        className: 'bg-primary-light text-primary-dark',
      };
    case 'failed':
      return {
        label: 'Email Failed',
        className: 'bg-tertiary-light text-tertiary-dark',
      };
    default:
      return {
        label: 'Pending',
        className: 'bg-surface text-muted',
      };
  }
}
