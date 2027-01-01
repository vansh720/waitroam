import { Button } from '@/components/Button';
import { PageMessage } from '@/components/PageMessage';

/** Takes the place of a page that failed, so nobody is left with an empty screen. */
export function ErrorPage() {
  return (
    <PageMessage
      title="This page did not open"
      text="Check your internet connection, then load it again."
    >
      <Button onClick={() => window.location.reload()}>Load again</Button>
    </PageMessage>
  );
}
