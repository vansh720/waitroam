import { useEffect, useRef, type FormEvent, type ReactNode } from 'react';
import { Link, Navigate } from 'react-router';
import { Button } from '@/components/Button';
import { ErrorNote } from '@/components/ErrorNote';
import { Logo } from '@/components/Logo';
import { PasswordField } from '@/components/PasswordField';
import { TextField } from '@/components/TextField';
import { useSession, useSetUpClinic } from '@/features/auth/session';
import { DoctorFields, readDoctor } from '@/features/settings/DoctorFields';
import { formErrors } from '@/lib/api';

/** A new clinic in one form: after it, the first patient can take a token. */
export function SetUpPage() {
  const session = useSession();
  const setUp = useSetUpClinic();
  const form = useRef<HTMLFormElement>(null);
  const { fields, message } = formErrors(setUp.error);

  // The form is longer than a phone, so the first mistake may be out of sight.
  useEffect(() => {
    if (setUp.error) form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus();
  }, [setUp.error]);

  // The poster is the next thing a new clinic needs.
  if (session.data) return <Navigate to={setUp.isSuccess ? '/staff/poster' : '/staff'} replace />;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const text = (name: string) => String(values.get(name));

    setUp.mutate({
      clinic: {
        name: text('clinic.name'),
        address: text('clinic.address'),
        timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      },
      doctor: readDoctor(values, 'doctor.'),
      admin: {
        name: text('admin.name'),
        email: text('admin.email'),
        password: text('admin.password'),
      },
    });
  }

  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] gap-4 p-4 sm:p-6 lg:grid-cols-[1fr_1.25fr] lg:grid-rows-1">
      <section className="flex flex-col rounded-3xl bg-wait p-6 text-white sm:p-12 lg:sticky lg:top-6 lg:h-[calc(100dvh-3rem)]">
        <Link to="/" className="self-start rounded-lg focus-visible:outline-white">
          <Logo />
        </Link>
        <p className="mt-16 hidden text-6xl leading-[0.98] font-extrabold tracking-tight text-balance lg:block xl:text-7xl">
          Your first token in two minutes.
        </p>
        <p className="mt-auto hidden max-w-md pt-10 text-xl lg:block">
          Print the poster, put it at the door, and patients join the line with their own phone.
        </p>
      </section>

      <section className="flex justify-center py-6 lg:py-10">
        <form
          ref={form}
          onSubmit={handleSubmit}
          noValidate
          className="flex w-full max-w-lg flex-col gap-9"
        >
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Set up your clinic</h1>
            <p className="mt-1 text-lg text-mute">
              Have a login already?{' '}
              <Link
                to="/login"
                className="font-semibold text-wait-ink underline underline-offset-4"
              >
                Sign in
              </Link>
            </p>
          </div>

          <Group title="Your clinic">
            <TextField
              label="Name"
              name="clinic.name"
              autoComplete="organization"
              maxLength={80}
              error={fields['clinic.name']}
            />
            <TextField
              label="Address (optional)"
              name="clinic.address"
              autoComplete="street-address"
              maxLength={200}
              error={fields['clinic.address']}
            />
          </Group>
          <Group title="First doctor" text="You can add more later.">
            <DoctorFields errors={fields} prefix="doctor." />
          </Group>
          <Group title="Your login">
            <TextField
              label="Your name"
              name="admin.name"
              autoComplete="name"
              maxLength={80}
              error={fields['admin.name']}
            />
            <TextField
              label="Email"
              name="admin.email"
              type="email"
              autoComplete="username"
              error={fields['admin.email']}
            />
            <PasswordField
              label="Password"
              name="admin.password"
              autoComplete="new-password"
              hint="At least 8 characters"
              error={fields['admin.password']}
            />
          </Group>

          <div className="flex flex-col gap-4">
            {message && <ErrorNote>{message}</ErrorNote>}
            {fields['clinic.timezone'] && <ErrorNote>{fields['clinic.timezone']}</ErrorNote>}
            <Button type="submit" busy={setUp.isPending} className="min-h-14">
              {setUp.isPending ? 'Setting up' : 'Open my clinic'}
            </Button>
          </div>
        </form>
      </section>
    </main>
  );
}

function Group({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <fieldset className="flex flex-col gap-5">
      <legend className="mb-4 text-xl font-bold">
        {title}
        {text && <span className="ml-2 text-base font-normal text-mute">{text}</span>}
      </legend>
      {children}
    </fieldset>
  );
}
