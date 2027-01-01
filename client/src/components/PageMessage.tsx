import type { ReactNode } from 'react';

type PageMessageProps = { title: string; text: string; children?: ReactNode };

/** A whole page with one message and one way forward. */
export function PageMessage({ title, text, children }: PageMessageProps) {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="max-w-sm">
        <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
        <p className="mt-3 mb-6 text-lg text-mute">{text}</p>
        {children}
      </div>
    </main>
  );
}
