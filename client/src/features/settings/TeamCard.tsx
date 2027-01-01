import { Plus } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/Badge';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { LoadState } from '@/components/LoadState';
import { initials } from '@/lib/format';
import { AddPersonDialog } from './AddPersonDialog';
import { PersonDialog } from './PersonDialog';
import { ROLES } from './roles';
import { useTeam, type Person } from './settings';

/** Everyone who can sign in to this clinic. */
export function TeamCard({ ownId }: { ownId: string }) {
  const query = useTeam();
  const [open, setOpen] = useState<Person | 'new' | null>(null);

  return (
    <Card
      title="Team"
      subtitle="People who can sign in"
      aside={
        <Button variant="outline" onClick={() => setOpen('new')}>
          <Plus className="size-5" aria-hidden="true" />
          Add a person
        </Button>
      }
    >
      {query.data ? (
        <ul className="mt-3 divide-y divide-line">
          {query.data.map((person) => (
            <li key={person.id} className="flex items-center gap-4 py-3.5">
              <span
                className="grid size-13 shrink-0 place-items-center rounded-2xl bg-wait-soft pt-0.5 text-lg font-bold text-wait-ink max-sm:hidden"
                aria-hidden="true"
              >
                {initials(person.name)}
              </span>
              <div className="min-w-0 flex-1 leading-snug">
                <p className="text-lg font-semibold wrap-anywhere">{person.name}</p>
                <p className="wrap-anywhere text-mute">
                  {ROLES[person.role].label}, {person.email}
                </p>
              </div>
              {person.id === ownId ? (
                <Badge tone="blue">You</Badge>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => setOpen(person)}
                  aria-label={`Change ${person.name}`}
                >
                  Change
                </Button>
              )}
            </li>
          ))}
        </ul>
      ) : (
        <LoadState query={query} text="Loading the team" />
      )}
      {open === 'new' && <AddPersonDialog onClose={() => setOpen(null)} />}
      {open && open !== 'new' && <PersonDialog person={open} onClose={() => setOpen(null)} />}
    </Card>
  );
}
