import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api';

export type Doctor = {
  id: string;
  name: string;
  speciality: string;
  room: string;
  prefix: string;
  minutesPerPatient: number;
};

export function useDoctors() {
  return useQuery({
    queryKey: ['doctors'],
    queryFn: async () => (await api<{ doctors: Doctor[] }>('/doctors')).doctors,
  });
}
