import { Eye, EyeOff } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router';
import { Button } from '@/components/Button';
import { Logo } from '@/components/Logo';
import { TextField } from '@/components/TextField';
import { useLogin, useSession } from '@/features/auth/session';
import { ApiError } from '@/lib/api';

export function LoginPage() {
  const session = useSession();
  const login = useLogin();
  const [showPassword, setShowPassword] = useState(false);

  if (session.data) return <Navigate to="/staff" replace />;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    login.mutate({ email: String(form.get('email')), password: String(form.get('password')) });
  }

  const fields = login.error instanceof ApiError ? login.error.fields : {};
  const hasFieldErrors = Object.keys(fields).length > 0;
  const message =
    login.error instanceof ApiError
      ? login.error.message
      : "We can't reach the server. Check your internet connection.";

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
          <TextField
            label="Password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            error={fields.password}
            required
            action={
              <button
                type="button"
                onClick={() => setShowPassword((shown) => !shown)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="grid size-11 cursor-pointer place-items-center rounded-lg text-mute hover:text-ink"
              >
                {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
              </button>
            }
          />

          {login.isError && !hasFieldErrors && (
            <p role="alert" className="rounded-xl bg-danger-soft px-4 py-3 font-medium text-danger">
              {message}
            </p>
          )}

          <Button type="submit" busy={login.isPending} className="min-h-14">
            {login.isPending ? 'Signing in' : 'Sign in'}
          </Button>
        </form>
      </section>
    </main>
  );
}
