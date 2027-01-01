import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <main className="grid min-h-dvh place-items-center p-6">
      <div className="max-w-sm">
        <h1 className="text-4xl font-bold tracking-tight">We can't find this page</h1>
        <p className="mt-3 text-lg text-mute">The link may be old or typed wrong.</p>
        <Link
          to="/"
          className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-wait px-5 pt-0.5 text-lg font-semibold text-white"
        >
          Go to the start
        </Link>
      </div>
    </main>
  );
}
