import { Download } from 'lucide-react';
import { useState } from 'react';
import { buttonStyle } from '@/components/Button';
import { LoadState } from '@/components/LoadState';
import { SegmentedControl } from '@/components/SegmentedControl';
import { LongestWait } from '@/features/reports/LongestWait';
import { PatientsSeen } from '@/features/reports/PatientsSeen';
import { useReport, visitsFile, type Period } from '@/features/reports/reports';
import { VisitTimes } from '@/features/reports/VisitTimes';
import { WaitHeatmap } from '@/features/reports/WaitHeatmap';
import { WaitTrend } from '@/features/reports/WaitTrend';
import { dateRange } from '@/lib/format';

const periods: { value: Period; label: string }[] = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

/** How long people wait, when, and with whom. */
export function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>('week');
  const query = useReport(period);
  const report = query.data;
  // While the other period loads, the numbers on the page still belong to this one.
  const shown = report?.days.length === 7 ? 'week' : 'month';

  return (
    <main className="px-4 pt-2 pb-8 sm:px-8">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h1 className="text-3xl font-bold tracking-tight text-balance">
          {report ? dateRange(report.from, report.to) : 'Analytics'}
        </h1>
        <div className="flex flex-wrap gap-3">
          <SegmentedControl label="Period" options={periods} value={period} onChange={setPeriod} />
          <a href={visitsFile(period)} download className={buttonStyle('outline')}>
            <Download className="size-5" aria-hidden="true" />
            Export CSV
          </a>
        </div>
      </div>

      {report ? (
        <div
          className={`mt-5 grid gap-5 transition-opacity xl:grid-cols-[1.7fr_1fr] ${query.isPlaceholderData ? 'opacity-60' : ''}`}
        >
          <div className="flex min-w-0 flex-col gap-5">
            <LongestWait longest={report.longest} period={shown} />
            <WaitHeatmap hours={report.hours} />
          </div>
          <div className="grid min-w-0 content-start gap-5 md:grid-cols-2 xl:grid-cols-1">
            <WaitTrend weeks={report.weeks} />
            <PatientsSeen days={report.days} seen={report.seen} />
            <VisitTimes visitTimes={report.visitTimes} />
          </div>
        </div>
      ) : (
        <LoadState query={query} text="Adding up the visits" />
      )}
    </main>
  );
}
