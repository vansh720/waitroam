import type { FormEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { Button } from '@/components/Button';
import { ErrorNote } from '@/components/ErrorNote';
import { Logo } from '@/components/Logo';
import { PasswordField } from '@/components/PasswordField';
import { TextField } from '@/components/TextField';
import { useLogin, useSession } from '@/features/auth/session';
import { formErrors } from '@/lib/api';

export function LoginPage() {
  const session = useSession();
  const login = useLogin();

  if (session.data) return <Navigate to="/staff" replace />;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({ email: String(form.get('email')), password: String(form.get('password')) });
  }

  const { fields, message } = formErrors(login.error);

  return (
    <main className="grid min-h-dvh grid-rows-[auto_1fr] gap-4 p-4 sm:p-6 lg:grid-cols-[1.25fr_1fr] lg:grid-rows-1">
      <section className="flex flex-col rounded-3xl bg-wait p-6 text-white sm:p-12">
        <Link to="/" className="self-start rounded-lg focus-visible:outline-white">
          <Logo />
        </Link>
        <p className="mt-16 hidden max-w-xl text-7xl leading-[0.96] font-extrabold tracking-tight text-balance lg:block xl:text-8xl">
          Run the whole queue from one screen.
        </p>
        <p className="mt-auto hidden max-w-md pt-10 text-xl lg:block">
          Patients follow their token on their phone, so your waiting room stays calm.
        </p>
      </section>

      <section className="flex items-start justify-center py-8 lg:items-center">
        <form onSubmit={handleSubmit} noValidate className="flex w-full max-w-md flex-col gap-5">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Sign in</h1>
            <p className="mt-1 text-lg text-mute">For reception desks and doctors</p>
          </div>

          <TextField
            label="Email"
            name="email"
            type="email"
            autoComplete="username"
            error={fields.email}
            required
          />
          <PasswordField
            label="Password"
            name="password"
            autoComplete="current-password"
            error={fields.password}
            required
          />

          {message && <ErrorNote>{message}</ErrorNote>}

          <Button type="submit" busy={login.isPending} className="min-h-14">
            {login.isPending ? 'Signing in' : 'Sign in'}
          </Button>

          <p className="text-lg text-mute">
            New here?{' '}
            <Link to="/start" className="font-semibold text-wait-ink underline underline-offset-4">
              Set up your clinic
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}
