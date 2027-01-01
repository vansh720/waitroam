import { ExternalLink, Printer, Tv } from 'lucide-react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useStaff } from '@/app/StaffLayout';
import { Button, buttonStyle } from '@/components/Button';
import { SegmentedControl } from '@/components/SegmentedControl';
import { Poster, type PosterInk } from '@/features/poster/Poster';

const inks: { value: PosterInk; label: string }[] = [
  { value: 'colour', label: 'Full colour' },
  { value: 'light', label: 'Less ink' },
];

/** The poster that patients scan at the entrance, ready for a normal A4 printer. */
export function PosterPage() {
  const { clinic } = useStaff();
  const [ink, setInk] = useState<PosterInk>('colour');

  return (
    <main className="mx-auto grid max-w-5xl gap-x-10 gap-y-6 px-4 pt-2 pb-8 sm:px-8 md:grid-cols-[1fr_1.1fr] md:items-start">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Put this at your entrance</h1>
        <p className="mt-2 text-lg text-mute">
          Patients scan the code, choose a doctor and get a token on their phone. They need no app
          and no login.
        </p>

        <div className="mt-6 flex flex-col gap-3">
          <SegmentedControl label="Printing" options={inks} value={ink} onChange={setInk} />
          <Button onClick={() => window.print()} className="min-h-14">
            <Printer className="size-5" aria-hidden="true" />
            Print or save as PDF
          </Button>
          <a
            href={`/c/${clinic.slug}`}
            target="_blank"
            rel="noreferrer"
            className={buttonStyle('outline')}
          >
            <ExternalLink className="size-5" aria-hidden="true" />
            See what patients see
          </a>
          <a
            href={`/tv/${clinic.slug}`}
            target="_blank"
            rel="noreferrer"
            className={buttonStyle('outline')}
          >
            <Tv className="size-5" aria-hidden="true" />
            Open the waiting room TV
          </a>
        </div>
        <p className="mt-5 text-mute">
          The code keeps working when you change the name of your clinic in Settings.
        </p>
      </div>

      <div className="overflow-hidden rounded-3xl border border-line">
        <Poster clinic={clinic} ink={ink} />
      </div>

      {/* Outside the app, so the print styles can hide everything else. */}
      {createPortal(
        <div
          data-print
          aria-hidden="true"
          className="hidden h-[297mm] w-[210mm] overflow-hidden print:block"
        >
          <style>{'@page { size: A4; margin: 0 }'}</style>
          <Poster clinic={clinic} ink={ink} />
        </div>,
        document.body,
      )}
    </main>
  );
}
