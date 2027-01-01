import type { FormEvent } from 'react';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ErrorNote } from '@/components/ErrorNote';
import { LoadState } from '@/components/LoadState';
import { TextField } from '@/components/TextField';
import { formErrors } from '@/lib/api';
import { useMyClinic, useSaveClinic } from './settings';

export function ClinicCard() {
  const query = useMyClinic();
  const save = useSaveClinic();
  const { fields, message } = formErrors(save.error);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    save.mutate({ name: String(form.get('name')), address: String(form.get('address')) });
  }

  return (
    <Card title="Your clinic">
      {query.data ? (
        <form
          onSubmit={handleSubmit}
          onChange={() => save.reset()}
          noValidate
          className="mt-5 flex flex-col gap-5"
        >
          <TextField
            label="Name"
            name="name"
            autoComplete="organization"
            maxLength={80}
            defaultValue={query.data.name}
            error={fields.name}
          />
          <TextField
            label="Address"
            name="address"
            autoComplete="street-address"
            maxLength={200}
            defaultValue={query.data.address ?? ''}
            hint="Patients get directions to this place when it is time to come back."
            error={fields.address}
          />
          <dl className="grid gap-4 rounded-2xl bg-field px-4 py-3">
            <div>
              <dt className="text-mute">Your link, also on the poster</dt>
              <dd className="font-semibold wrap-anywhere">
                {window.location.host}/c/{query.data.slug}
              </dd>
            </div>
            <div>
              <dt className="text-mute">Time zone</dt>
              <dd className="font-semibold">{query.data.timezone}</dd>
            </div>
          </dl>
          {message && <ErrorNote>{message}</ErrorNote>}
          <Button type="submit" busy={save.isPending}>
            {save.isSuccess ? 'Saved' : 'Save'}
          </Button>
        </form>
      ) : (
        <LoadState query={query} text="Loading your clinic" />
      )}
    </Card>
  );
}
