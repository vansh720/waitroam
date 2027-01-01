import { WifiOff } from 'lucide-react';

export function OfflineNotice({ title, text }: { title: string; text: string }) {
  return (
    <div
      role="status"
      className="mt-4 flex items-center gap-3 rounded-2xl border border-white/15 bg-[#10183a] px-4 py-3 text-white"
    >
      <WifiOff className="size-6 shrink-0" aria-hidden="true" />
      <div>
        <p className="font-semibold">{title}</p>
        <p className="opacity-85">{text}</p>
      </div>
    </div>
  );
}
