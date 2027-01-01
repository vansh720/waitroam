import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { pollEvery, useLive } from '@/lib/live';
import type { Clinic, Doctor } from '@/features/patient/patient';

export type BoardRoom = {
  doctor: Doctor;
  /** `calledAt` changes when the same patient is called again. */
  serving: { code: string; calledAt: string } | null;
  /** When the doctor is back, or null when they are not on a break. */
  breakUntil: string | null;
  /** The next few codes, in order. */
  next: string[];
  /** The next patient should be at the clinic by now. */
  isNextSoon: boolean;
};

type Board = { clinic: Clinic; rooms: BoardRoom[] };

/** What the waiting room TV shows. Anyone can open it, so it has codes and no names. */
export function useBoard(slug: string) {
  const queryKey = ['board', slug];
  const clinicId = useQueryClient().getQueryData<Board>(queryKey)?.clinic.id;
  const isLive = useLive({ clinicId, queryKey });

  return useQuery({
    queryKey,
    queryFn: () => api<Board>(`/patient/clinics/${encodeURIComponent(slug)}/board`),
    // Nobody stands next to a TV to press "Try again", so it also keeps asking after an error.
    refetchInterval: pollEvery(isLive, 5_000),
    refetchOnWindowFocus: 'always',
  });
}
