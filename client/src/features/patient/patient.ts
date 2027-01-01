import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { api } from '@/lib/api';
import { pollEvery, useLive } from '@/lib/live';
import { storage } from '@/lib/storage';

export type Clinic = {
  id: string;
  name: string;
  slug: string;
  timezone: string;
  address: string | null;
};
export type Doctor = { id: string; name: string; speciality: string; room: string };
export type Place = {
  ahead: number;
  waitMinutes: number;
  expectedAt: string;
  /** Time to come back to the clinic. */
  isAlmost: boolean;
  /** How long the patient can stay away, or null when it is not worth leaving. */
  freeUntil: string | null;
};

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

/** A change reaches every waiting phone at once, so their requests are spread over a second. */
const SPREAD_MS = 1_000;

/** The patient may still be called. */
export const isActive = (token: PatientToken) =>
  token.status === 'waiting' || token.status === 'serving' || token.status === 'missed';

const savedTokenKey = (slug: string) => `token:${slug}`;
export const savedToken = (slug: string) => storage.get(savedTokenKey(slug));

const tokenKey = (publicId: string) => ['patient-token', publicId];

/** The last answer is kept on the phone, so the token opens without internet too. */
type SavedCopy = { token: PatientToken; savedAt: number };
const COPY_KEY = 'token-copy';
/** A token works for one day. */
const COPY_WORKS_FOR = 12 * 60 * 60 * 1000;

function savedCopy(publicId: string | null): SavedCopy | undefined {
  try {
    const copy = JSON.parse(storage.get(COPY_KEY) ?? 'null') as SavedCopy | null;
    const isUsable =
      copy?.token.publicId === publicId && Date.now() - copy.savedAt < COPY_WORKS_FOR;
    return isUsable ? copy : undefined;
  } catch {
    return undefined;
  }
}

type ClinicDoctors = { clinic: Clinic; doctors: (Doctor & Place)[] };

export function useClinic(slug: string) {
  const queryKey = ['patient-clinic', slug];
  const clinicId = useQueryClient().getQueryData<ClinicDoctors>(queryKey)?.clinic.id;
  const isLive = useLive({ clinicId, queryKey, spreadMs: SPREAD_MS });

  return useQuery({
    queryKey,
    queryFn: () => api<ClinicDoctors>(`/patient/clinics/${encodeURIComponent(slug)}`),
    refetchInterval: pollEvery(isLive, 30_000),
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
  const queryKey = tokenKey(publicId ?? '');
  const token = useQueryClient().getQueryData<PatientToken>(queryKey);
  const isLive = useLive({
    clinicId: token && isActive(token) ? token.clinic.id : undefined,
    doctorId: token?.doctor.id,
    queryKey,
    spreadMs: SPREAD_MS,
  });

  const query = useQuery({
    queryKey,
    // The saved copy is shown at once, and always checked with the server.
    refetchOnMount: 'always',
    initialData: () => savedCopy(publicId)?.token,
    initialDataUpdatedAt: () => savedCopy(publicId)?.savedAt,
    queryFn: async () =>
      (await api<{ token: PatientToken }>(`/patient/tokens/${encodeURIComponent(publicId!)}`))
        .token,
    enabled: publicId !== null,
    refetchInterval: (query) =>
      query.state.data && !isActive(query.state.data) ? false : pollEvery(isLive, 10_000)(query),
    refetchOnWindowFocus: 'always',
  });
  const { data, dataUpdatedAt } = query;
  useEffect(() => {
    if (data) storage.set(COPY_KEY, JSON.stringify({ token: data, savedAt: dataUpdatedAt }));
  }, [data, dataUpdatedAt]);

  return query;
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
