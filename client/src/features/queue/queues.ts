import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import { pollEvery, useLive } from '@/lib/live';

export type Doctor = { id: string; name: string; speciality: string; room: string };

export type QueueToken = {
  id: string;
  publicId: string;
  code: string;
  source: 'qr' | 'walk_in' | 'appointment';
  priority: boolean;
  patientName: string | null;
  phone: string | null;
  callCount: number;
  finishedAt: string | null;
};

type Place = { ahead: number; waitMinutes: number; expectedAt: string };
export type WaitingToken = QueueToken & Place;

export type Queue = {
  doctor: Doctor;
  minutesPerPatient: number;
  serving: (QueueToken & { secondsInside: number }) | null;
  /** When the doctor is back, or null when they are not on a break. */
  breakUntil: string | null;
  /** In the order they will be called. */
  waiting: WaitingToken[];
  missed: QueueToken[];
  /** What a new patient would get right now. */
  newToken: Place;
  seen: number;
  called: number;
  averageWait: number | null;
};

export type QueueAction =
  /** `current` is the patient the screen shows as inside, so nobody is skipped by mistake. */
  | { type: 'next'; doctorId: string; current: string | null }
  /** Ends the current visit and keeps the room empty for this long. */
  | { type: 'break'; doctorId: string; current: string | null; minutes: number }
  | { type: 'call-again' | 'missed' | 'put-back' | 'cancel'; tokenId: string }
  | { type: 'priority'; tokenId: string; priority: boolean };

export type NewToken = { doctorId: string; name: string; phone: string; priority: boolean };

const QUEUES_KEY = ['queues'];

/** Every line the signed-in person can manage today. */
export function useQueues(clinicId: string) {
  const isLive = useLive({ clinicId, queryKey: QUEUES_KEY });
  return useQuery({
    queryKey: QUEUES_KEY,
    queryFn: async () => (await api<{ queues: Queue[] }>('/queues')).queues,
    refetchInterval: pollEvery(isLive, 5_000),
    refetchOnWindowFocus: 'always',
  });
}

export function useQueueAction() {
  return useQueueChange((action: QueueAction) => {
    switch (action.type) {
      case 'next':
        return post<{ queue: Queue }>(`/queues/${action.doctorId}/next`, {
          current: action.current,
        });
      case 'break':
        return post<{ queue: Queue }>(`/queues/${action.doctorId}/break`, {
          current: action.current,
          minutes: action.minutes,
        });
      case 'priority':
        return post<{ queue: Queue }>(`/tokens/${action.tokenId}/priority`, {
          priority: action.priority,
        });
      default:
        return post<{ queue: Queue }>(`/tokens/${action.tokenId}/${action.type}`);
    }
  });
}

export function useAddToken() {
  return useQueueChange(({ doctorId, ...body }: NewToken) =>
    post<{ tokenId: string; queue: Queue }>(`/queues/${doctorId}/tokens`, body),
  );
}

const post = <T>(path: string, body: object = {}) =>
  api<T>(path, { method: 'POST', body: JSON.stringify(body) });

/** Every change answers with the updated line, which goes straight onto the screen. */
function useQueueChange<Input, Result extends { queue: Queue }>(
  change: (input: Input) => Promise<Result>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: change,
    onSuccess: async ({ queue }) => {
      // A refresh that started before the change would bring the old line back.
      await queryClient.cancelQueries({ queryKey: QUEUES_KEY });
      queryClient.setQueryData<Queue[]>(QUEUES_KEY, (queues) =>
        queues?.map((other) => (other.doctor.id === queue.doctor.id ? queue : other)),
      );
    },
    // Someone else has probably changed the line, so show what it looks like now.
    onError: () => queryClient.invalidateQueries({ queryKey: QUEUES_KEY }),
  });
}
