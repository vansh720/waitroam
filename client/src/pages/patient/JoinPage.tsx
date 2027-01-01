import { ArrowRight } from 'lucide-react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Button } from '@/components/Button';
import { ErrorNote } from '@/components/ErrorNote';
import { TextField } from '@/components/TextField';
import { useSoundAfterTap } from '@/features/patient/alerts/alerts';
import {
  isActive,
  savedToken,
  useClinic,
  useJoin,
  useToken,
  type Doctor,
  type Place,
} from '@/features/patient/patient';
import { LoadError, PatientLoading } from '@/features/patient/PatientMessage';
import { LanguageButton } from '@/features/patient/PatientPage';
import { errorText, useLanguage } from '@/i18n/language';
import { ApiError } from '@/lib/api';

export function JoinPage() {
  const { slug = '' } = useParams();
  const { t } = useLanguage();
  const clinic = useClinic(slug);
  useSoundAfterTap();

  if (clinic.isPending && clinic.fetchStatus !== 'paused') return <PatientLoading />;
  if (!clinic.data) {
    return (
      <LoadError
        error={clinic.error}
        notFound={{ title: t.errors.clinicTitle, text: t.errors.clinicText }}
        onRetry={() => void clinic.refetch()}
        busy={clinic.isFetching}
      />
    );
  }

  return (
    <main className="min-h-dvh">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col">
        <header className="rounded-b-[1.75rem] bg-wait px-5 pt-6 pb-7 text-white">
          <div className="flex items-center justify-between gap-4">
            <p className="text-lg font-semibold">{clinic.data.clinic.name}</p>
            <LanguageButton />
          </div>
          <h1 className="mt-5 text-[2.1rem] leading-[1.12] font-bold tracking-tight">
            {t.join.title.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </h1>
        </header>

        <div className="flex flex-1 flex-col gap-5 px-5 py-6">
          <OpenTokenLink slug={slug} />
          {clinic.data.doctors.length > 0 ? (
            <JoinForm slug={slug} doctors={clinic.data.doctors} />
          ) : (
            <p className="text-lg">{t.join.noDoctors}</p>
          )}
        </div>
      </div>
    </main>
  );
}

/** Leads back to a token this phone already has, so scanning twice does not make two. */
function OpenTokenLink({ slug }: { slug: string }) {
  const { t } = useLanguage();
  const token = useToken(savedToken(slug));
  if (!token.data || !isActive(token.data)) return null;

  return (
    <Link
      to={`/t/${token.data.publicId}`}
      className="flex min-h-16 animate-rise items-center justify-between gap-3 rounded-2xl bg-soon px-4 py-3 text-soon-deep"
    >
      <span className="font-semibold">{t.join.openToken(token.data.code)}</span>
      <span className="flex shrink-0 items-center gap-1.5 font-bold">
        {t.join.openTokenAction}
        <ArrowRight className="size-5" aria-hidden="true" />
      </span>
    </Link>
  );
}

function JoinForm({ slug, doctors }: { slug: string; doctors: (Doctor & Place)[] }) {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const join = useJoin(slug);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const value = (name: string) => String(form.get(name) ?? '');

    join.mutate(
      { doctorId: value('doctorId'), name: value('name'), phone: value('phone') },
      { onSuccess: ({ publicId }) => void navigate(`/t/${publicId}`, { replace: true }) },
    );
  }

  const invalid = join.error instanceof ApiError ? join.error.fields : {};
  const fieldError = (field: 'doctorId' | 'name' | 'phone') =>
    field in invalid ? t.errors[field] : undefined;
  const hasFieldErrors = Object.keys(invalid).length > 0;

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-1 flex-col gap-5">
      <fieldset aria-describedby={fieldError('doctorId') && 'doctor-error'}>
        <legend className="mb-1.5 font-semibold">{t.join.chooseDoctor}</legend>
        <div className="flex flex-col gap-2.5">
          {doctors.map((doctor) => (
            <label
              key={doctor.id}
              className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border-2 border-line bg-card px-4 py-3 transition-colors has-checked:border-wait has-checked:bg-wait-soft has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-wait"
            >
              <input
                type="radio"
                name="doctorId"
                value={doctor.id}
                defaultChecked={doctors.length === 1}
                className="sr-only"
              />
              <span>
                <span className="block text-lg leading-snug font-semibold">{doctor.name}</span>
                <span className="text-mute">{doctor.speciality}</span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-semibold">{t.join.waiting(doctor.ahead)}</span>
                <span className="text-mute">{t.join.wait(doctor.waitMinutes)}</span>
              </span>
            </label>
          ))}
        </div>
        {fieldError('doctorId') && (
          <p id="doctor-error" className="mt-1.5 font-medium text-danger">
            {fieldError('doctorId')}
          </p>
        )}
      </fieldset>

      <TextField
        label={t.join.name}
        name="name"
        autoComplete="name"
        maxLength={80}
        error={fieldError('name')}
      />
      <div>
        <TextField
          label={t.join.phone}
          name="phone"
          type="tel"
          inputMode="tel"
          autoComplete="tel-national"
          error={fieldError('phone')}
        />
        <p className="mt-1.5 text-mute">{t.join.phoneNote}</p>
      </div>

      {join.isError && !hasFieldErrors && <ErrorNote>{errorText(join.error, t)}</ErrorNote>}

      <Button type="submit" busy={join.isPending} className="mt-auto min-h-14">
        {join.isPending ? t.join.submitting : t.join.submit}
      </Button>
    </form>
  );
}
