import { useStaff } from '@/app/StaffLayout';
import { Button } from '@/components/Button';
import { useDoctors } from '@/features/doctors/doctors';

export function StaffHomePage() {
  const staff = useStaff();
  const doctors = useDoctors();

  return (
    <main className="px-4 pb-10 sm:px-8">
      <h1 className="mt-4 text-4xl font-bold tracking-tight">{staff.clinic.name}</h1>
      <p className="mt-1 text-lg text-mute">Doctors at your clinic</p>

      {doctors.isPending && (
        <p role="status" className="mt-8 text-mute">
          Loading doctors
        </p>
      )}

      {doctors.isError && (
        <div role="alert" className="mt-8">
          <p className="mb-4 text-lg">We couldn't load the doctors.</p>
          <Button onClick={() => void doctors.refetch()} busy={doctors.isFetching}>
            Try again
          </Button>
        </div>
      )}

      {doctors.data?.length === 0 && (
        <p className="mt-8 text-lg text-mute">No doctors have been added yet.</p>
      )}

      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {doctors.data?.map((doctor) => (
          <li
            key={doctor.id}
            className="flex items-center gap-5 rounded-2xl border border-line bg-card p-5"
          >
            <span className="grid size-20 shrink-0 place-items-center rounded-2xl bg-wait pt-1 text-5xl token-number text-white">
              {doctor.prefix}
            </span>
            <div>
              <h2 className="text-xl font-bold">{doctor.name}</h2>
              <p className="text-mute">{doctor.speciality}</p>
              <p className="text-mute">
                {doctor.room}, about {doctor.minutesPerPatient} min per patient
              </p>
            </div>
          </li>
        ))}
      </ul>
    </main>
  );
}
