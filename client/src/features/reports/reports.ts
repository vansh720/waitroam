import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export type Period = 'week' | 'month';

/** `weekday` goes from 1 for Monday to 7 for Sunday. */
export type HourWait = { weekday: number; hour: number; called: number; averageWait: number };

export type Report = {
  /** Days are written as 2027-01-01. */
  from: string;
  to: string;
  seen: number;
  days: { day: string; seen: number }[];
  /** The last six weeks. The wait is null when nobody came. */
  weeks: { from: string; averageWait: number | null }[];
  hours: HourWait[];
  /** The hour with the longest wait, and the rush around it. */
  longest: { weekday: number; hour: number; averageWait: number; from: number; to: number } | null;
  visitTimes: { doctor: string; minutes: number }[];
};

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const weekdayName = (weekday: number) => WEEKDAYS[weekday - 1]!;

export function useReport(period: Period) {
  return useQuery({
    queryKey: ['report', period],
    queryFn: async () => (await api<{ report: Report }>(`/reports?period=${period}`)).report,
    staleTime: 60_000,
    placeholderData: keepPreviousData,
  });
}

/** A plain link, so the browser downloads the file by itself. */
export const visitsFile = (period: Period) => `/api/reports/visits.csv?period=${period}`;
