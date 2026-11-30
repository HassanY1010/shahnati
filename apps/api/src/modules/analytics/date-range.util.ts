import { BadRequestException } from '@nestjs/common';
import type { AnalyticsDatePreset } from '@shahnati/shared';

const RIYADH_OFFSET_MS = 3 * 60 * 60 * 1000;
const MAX_RANGE_DAYS = 366;

export interface ResolvedDateRange {
  preset: AnalyticsDatePreset;
  startUtc: Date;
  endUtc: Date;
  timezone: 'Asia/Riyadh';
}

function getRiyadhParts(now: Date): { year: number; month: number; day: number } {
  const riyadh = new Date(now.getTime() + RIYADH_OFFSET_MS);
  return {
    year: riyadh.getUTCFullYear(),
    month: riyadh.getUTCMonth(),
    day: riyadh.getUTCDate(),
  };
}

function riyadhMidnightToUtc(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day, 0, 0, 0, 0) - RIYADH_OFFSET_MS);
}

function riyadhEndOfDayToUtc(year: number, month: number, day: number): Date {
  return new Date(Date.UTC(year, month, day, 23, 59, 59, 999) - RIYADH_OFFSET_MS);
}

export function resolveRiyadhDateRange(
  preset: AnalyticsDatePreset = 'last_30_days',
  startDateStr?: string,
  endDateStr?: string,
  now: Date = new Date(),
): ResolvedDateRange {
  const { year, month, day } = getRiyadhParts(now);

  let startUtc: Date;
  let endUtc: Date;

  switch (preset) {
    case 'today': {
      startUtc = riyadhMidnightToUtc(year, month, day);
      endUtc = riyadhEndOfDayToUtc(year, month, day);
      break;
    }
    case 'yesterday': {
      const y = new Date(Date.UTC(year, month, day - 1));
      startUtc = riyadhMidnightToUtc(y.getUTCFullYear(), y.getUTCMonth(), y.getUTCDate());
      endUtc = riyadhEndOfDayToUtc(y.getUTCFullYear(), y.getUTCMonth(), y.getUTCDate());
      break;
    }
    case 'last_7_days': {
      const s = new Date(Date.UTC(year, month, day - 6));
      startUtc = riyadhMidnightToUtc(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate());
      endUtc = riyadhEndOfDayToUtc(year, month, day);
      break;
    }
    case 'last_30_days': {
      const s = new Date(Date.UTC(year, month, day - 29));
      startUtc = riyadhMidnightToUtc(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate());
      endUtc = riyadhEndOfDayToUtc(year, month, day);
      break;
    }
    case 'this_month': {
      startUtc = riyadhMidnightToUtc(year, month, 1);
      endUtc = riyadhEndOfDayToUtc(year, month, day);
      break;
    }
    case 'last_month': {
      const firstOfPrev = new Date(Date.UTC(year, month - 1, 1));
      const lastOfPrev = new Date(Date.UTC(year, month, 0));
      startUtc = riyadhMidnightToUtc(
        firstOfPrev.getUTCFullYear(),
        firstOfPrev.getUTCMonth(),
        firstOfPrev.getUTCDate(),
      );
      endUtc = riyadhEndOfDayToUtc(
        lastOfPrev.getUTCFullYear(),
        lastOfPrev.getUTCMonth(),
        lastOfPrev.getUTCDate(),
      );
      break;
    }
    case 'this_year': {
      startUtc = riyadhMidnightToUtc(year, 0, 1);
      endUtc = riyadhEndOfDayToUtc(year, month, day);
      break;
    }
    case 'custom': {
      if (!startDateStr || !endDateStr) {
        throw new BadRequestException('startDate and endDate are required for custom preset');
      }
      const s = new Date(startDateStr);
      const e = new Date(endDateStr);
      if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) {
        throw new BadRequestException('Invalid startDate or endDate');
      }
      // If YYYY-MM-DD format without time, interpret in Asia/Riyadh
      startUtc =
        startDateStr.length === 10
          ? riyadhMidnightToUtc(s.getUTCFullYear(), s.getUTCMonth(), s.getUTCDate())
          : s;
      endUtc =
        endDateStr.length === 10
          ? riyadhEndOfDayToUtc(e.getUTCFullYear(), e.getUTCMonth(), e.getUTCDate())
          : e;
      break;
    }
    default:
      throw new BadRequestException(`Unsupported date preset: ${String(preset)}`);
  }

  if (startUtc > endUtc) {
    throw new BadRequestException('startDate must be before or equal to endDate');
  }

  const diffDays = (endUtc.getTime() - startUtc.getTime()) / 86_400_000;
  if (diffDays > MAX_RANGE_DAYS) {
    throw new BadRequestException(`Date range cannot exceed ${MAX_RANGE_DAYS} days`);
  }

  return {
    preset,
    startUtc,
    endUtc,
    timezone: 'Asia/Riyadh',
  };
}
