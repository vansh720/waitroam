import { Link } from 'react-router';
import { PageMessage } from '@/components/PageMessage';

export function NotFoundPage() {
  return (
    <PageMessage title="We can't find this page" text="The link may be old or typed wrong.">
      <Link
        to="/"
        className="inline-flex min-h-12 items-center rounded-xl bg-wait px-5 pt-0.5 text-lg font-semibold text-white"
      >
        Go to the start
      </Link>
    </PageMessage>
  );
}
