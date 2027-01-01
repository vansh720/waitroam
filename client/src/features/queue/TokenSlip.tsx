import { Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/Dialog';
import { formatDay, formatTime } from '@/lib/format';
import type { Doctor, WaitingToken } from './queues';

const peopleBefore = (count: number) =>
  count === 0 ? 'Next in line' : count === 1 ? '1 person before' : `${count} people before`;

type TokenSlipProps = {
  token: WaitingToken;
  doctor: Doctor;
  clinic: { name: string; timezone: string };
  onClose: () => void;
};

/** A new token on screen, with a paper copy for patients without a phone. */
export function TokenSlip({ token, doctor, clinic, onClose }: TokenSlipProps) {
  const link = `${window.location.origin}/t/${token.publicId}`;
  const time = formatTime(token.expectedAt, clinic.timezone);

  return (
    <>
      <Dialog title="Token ready" onClose={onClose} closeLabel="Close">
        <p className="mt-0.5 wrap-anywhere text-mute">
          {token.patientName}, {doctor.name}
        </p>
        <p className="mt-9 text-[min(8rem,32vw)] token-number whitespace-nowrap">{token.code}</p>
        <p className="mt-5 flex justify-between gap-4">
          <span>{peopleBefore(token.ahead)}</span>
          <span className="font-semibold">Expected at {time}</span>
        </p>
        <div className="my-5 border-t-2 border-dashed border-line" />
        <div className="flex items-center gap-4">
          <QRCodeSVG
            value={link}
            size={132}
            marginSize={2}
            className="shrink-0 rounded-lg"
            title={`Code for token ${token.code}`}
          />
          <p className="leading-snug">
            <span className="block text-lg font-semibold">Scan to follow on your phone.</span>
            <span className="text-mute">No app needed.</span>
          </p>
        </div>
        <div className="mt-6 flex gap-2.5">
          <Button className="flex-1" onClick={() => window.print()}>
            <Printer className="size-5" aria-hidden="true" />
            Print slip
          </Button>
          <Button variant="outline" onClick={onClose}>
            Done
          </Button>
        </div>
      </Dialog>

      {/* Outside the app, so the print styles can hide everything else. */}
      {createPortal(
        <div
          data-print-slip
          aria-hidden="true"
          className="hidden w-full max-w-[72mm] bg-white text-center leading-snug text-black print:block"
        >
          <p className="text-xl font-bold">{clinic.name}</p>
          <p>{formatDay(token.expectedAt, clinic.timezone)}</p>
          <p className="mt-6 mb-4 text-8xl token-number whitespace-nowrap">{token.code}</p>
          <p className="text-lg font-semibold">{token.patientName}</p>
          <p>
            {doctor.name}, {doctor.room}
          </p>
          <p className="mt-3">
            {peopleBefore(token.ahead)}, expected at about {time}. This can change.
          </p>
          <QRCodeSVG value={link} size={150} marginSize={4} className="mx-auto mt-3" />
          <p className="font-semibold">Scan to follow your turn on a phone.</p>
          <p lang="hi">फ़ोन पर अपनी बारी देखने के लिए स्कैन करें।</p>
        </div>,
        document.body,
      )}
    </>
  );
}
