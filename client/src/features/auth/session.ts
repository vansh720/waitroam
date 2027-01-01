import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, ApiError } from '@/lib/api';
import { SESSION_KEY } from '@/lib/query-client';

export type Staff = {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'reception' | 'doctor';
  doctorId: string | null;
  clinic: { id: string; name: string; slug: string; timezone: string };
};

type StaffResponse = { staff: Staff };

async function fetchSession() {
  try {
    return (await api<StaffResponse>('/auth/me')).staff;
  } catch (error) {
    // Being signed out is a normal answer here, not a failure.
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

/** `data` is the signed-in person, or null when nobody is signed in. */
export function useSession() {
  return useQuery({ queryKey: SESSION_KEY, queryFn: fetchSession, staleTime: 5 * 60_000 });
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { email: string; password: string }) =>
      api<StaffResponse>('/auth/login', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: ({ staff }) => queryClient.setQueryData(SESSION_KEY, staff),
  });
}

type NewClinic = {
  clinic: { name: string; address: string; timezone: string };
  doctor: { name: string; speciality: string; room: string; minutesPerPatient: number };
  admin: { name: string; email: string; password: string };
};

/** Creates a clinic and signs its admin in. */
export function useSetUpClinic() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: NewClinic) =>
      api<StaffResponse>('/clinics', { method: 'POST', body: JSON.stringify(input) }),
    onSuccess: ({ staff }) => queryClient.setQueryData(SESSION_KEY, staff),
  });
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (input: { current: string; next: string }) =>
      api<StaffResponse>('/auth/password', { method: 'PUT', body: JSON.stringify(input) }),
  });
}

export function useLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<null>('/auth/logout', { method: 'POST' }),
    onSuccess: () => {
      // Nothing from this clinic should stay in memory for the next person on a shared computer.
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== SESSION_KEY[0] });
      queryClient.setQueryData(SESSION_KEY, null);
    },
  });
}
