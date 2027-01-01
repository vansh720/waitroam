import { useStaff } from '@/app/StaffLayout';
import { ClinicCard } from '@/features/settings/ClinicCard';
import { DoctorsCard } from '@/features/settings/DoctorsCard';
import { TeamCard } from '@/features/settings/TeamCard';

export function SettingsPage() {
  const staff = useStaff();

  return (
    <main className="mx-auto max-w-6xl px-4 pt-2 pb-8 sm:px-8">
      <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
      {staff.role === 'admin' ? (
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_1.5fr]">
          <ClinicCard />
          <div className="grid gap-5">
            <DoctorsCard />
            <TeamCard ownId={staff.id} />
          </div>
        </div>
      ) : (
        <p className="mt-3 text-lg text-mute">Only an admin of your clinic can change these.</p>
      )}
    </main>
  );
}
