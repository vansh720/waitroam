import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { storage } from '@/lib/storage';

export type Clinic = { name: string; slug: string; timezone: string; address: string | null };
export type Doctor = { id: string; name: string; speciality: string; room: string };
export type Place = { ahead: number; waitMinutes: number; expectedAt: string };

type TokenBase = { publicId: string; code: string; clinic: Clinic; doctor: Doctor };

export type OpenToken = TokenBase & {
  status: 'waiting' | 'serving' | 'missed' | 'done' | 'cancelled';
  callCount: number;
  canDelay: boolean;
  nowServing: string | null;
  /** When the doctor is back, or null when they are not on a break. */
  breakUntil: string | null;
  place: Place | null;
  ahead: string[];
};
export type PatientToken = OpenToken | (TokenBase & { status: 'expired' });

/** The patient may still be called. */
export const isActive = (token: PatientToken) =>
  token.status === 'waiting' || token.status === 'serving' || token.status === 'missed';

const savedTokenKey = (slug: string) => `token:${slug}`;
export const savedToken = (slug: string) => storage.get(savedTokenKey(slug));

const tokenKey = (publicId: string) => ['patient-token', publicId];

export function useClinic(slug: string) {
  return useQuery({
    queryKey: ['patient-clinic', slug],
    queryFn: () =>
      api<{ clinic: Clinic; doctors: (Doctor & Place)[] }>(
        `/patient/clinics/${encodeURIComponent(slug)}`,
      ),
    refetchInterval: 30_000,
  });
}

export function useJoin(slug: string) {
  return useMutation({
    mutationFn: (input: { doctorId: string; name: string; phone: string }) =>
      api<{ publicId: string }>(`/patient/clinics/${encodeURIComponent(slug)}/tokens`, {
        method: 'POST',
        body: JSON.stringify(input),
      }),
    // Scanning the code again brings the patient back to this token.
    onSuccess: ({ publicId }) => storage.set(savedTokenKey(slug), publicId),
  });
}

export function useToken(publicId: string | null) {
  return useQuery({
    queryKey: tokenKey(publicId ?? ''),
    queryFn: async () =>
      (await api<{ token: PatientToken }>(`/patient/tokens/${encodeURIComponent(publicId!)}`))
        .token,
    enabled: publicId !== null,
    refetchInterval: ({ state }) => (state.data && !isActive(state.data) ? false : 10_000),
    refetchOnWindowFocus: 'always',
  });
}

export function useTokenAction(publicId: string, action: 'cancel' | 'rejoin' | 'delay') {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      api<{ token: PatientToken }>(`/patient/tokens/${encodeURIComponent(publicId)}/${action}`, {
        method: 'POST',
      }),
    onSuccess: ({ token }) => queryClient.setQueryData(tokenKey(publicId), token),
    // The line has probably moved, so show what it looks like now.
    onError: () => queryClient.invalidateQueries({ queryKey: tokenKey(publicId) }),
  });
}
