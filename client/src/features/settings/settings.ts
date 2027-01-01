import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Staff } from '@/features/auth/session';
import { api } from '@/lib/api';
import { SESSION_KEY } from '@/lib/query-client';

export type Clinic = {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  address: string | null;
};

export type DoctorDetails = {
  name: string;
  speciality: string;
  room: string;
  minutesPerPatient: number;
};
export type Doctor = DoctorDetails & { id: string; prefix: string; isActive: boolean };

export type Person = { id: string; name: string; email: string; role: Staff['role'] };
export type NewPerson = { email: string; password: string } & (
  { role: 'admin' | 'reception'; name: string } | { role: 'doctor'; doctorId: string }
);

const CLINIC_KEY = ['my-clinic'];
const DOCTORS_KEY = ['doctors'];
const TEAM_KEY = ['team'];

const send = <T>(method: string, path: string, body?: object) =>
  api<T>(path, { method, body: body && JSON.stringify(body) });

export function useMyClinic() {
  return useQuery({
    queryKey: CLINIC_KEY,
    queryFn: async () => (await api<{ clinic: Clinic }>('/clinics/mine')).clinic,
  });
}

export function useSaveClinic() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { name: string; address: string }) =>
      send<{ clinic: Clinic }>('PATCH', '/clinics/mine', input),
    onSuccess: ({ clinic }) => {
      queryClient.setQueryData(CLINIC_KEY, clinic);
      // The name is also on the poster and the token slip.
      queryClient.setQueryData<Staff>(
        SESSION_KEY,
        (staff) => staff && { ...staff, clinic: { ...staff.clinic, name: clinic.name } },
      );
    },
  });
}

export function useDoctors() {
  return useQuery({
    queryKey: DOCTORS_KEY,
    queryFn: async () => (await api<{ doctors: Doctor[] }>('/doctors')).doctors,
  });
}

/** Adds a doctor, or changes the one with this id. */
export function useSaveDoctor(id: string | undefined) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: DoctorDetails & { isActive?: boolean }) =>
      id ? send('PATCH', `/doctors/${id}`, input) : send('POST', '/doctors', input),
    onSuccess: () =>
      Promise.all(
        // A doctor's login has the same name, and the queue page shows the line.
        [DOCTORS_KEY, TEAM_KEY, ['queues']].map((queryKey) =>
          queryClient.invalidateQueries({ queryKey }),
        ),
      ),
  });
}

export function useTeam() {
  return useQuery({
    queryKey: TEAM_KEY,
    queryFn: async () => (await api<{ staff: Person[] }>('/staff')).staff,
  });
}

function useTeamChange<Input>(change: (input: Input) => Promise<unknown>) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TEAM_KEY }),
  });
}

export const useAddPerson = () =>
  useTeamChange((person: NewPerson) => send('POST', '/staff', person));

export const useSetPassword = (id: string) =>
  useTeamChange((password: string) => send('PUT', `/staff/${id}/password`, { password }));

export const useRemovePerson = (id: string) =>
  useTeamChange<void>(() => send('DELETE', `/staff/${id}`));
