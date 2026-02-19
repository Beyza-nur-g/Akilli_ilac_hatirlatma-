import { create } from 'zustand';
import { ReminderLog, LogAction } from '../models';
import { logsAPI } from '../services/api';
import { format, startOfDay, endOfDay, isToday } from 'date-fns';

interface LogState {
  logs: ReminderLog[];
  todayLogs: ReminderLog[];
  isLoading: boolean;
  fetchLogs: (fromDate?: string, toDate?: string) => Promise<void>;
  fetchTodayLogs: () => Promise<void>;
  createLog: (data: {
    reminder_id: string;
    medication_id: string;
    scheduled_at: string;
    action: LogAction;
    snooze_minutes?: number;
  }) => Promise<void>;
  getTodayTakenCount: () => number;
  isMedicationTakenToday: (medicationId: string, time: string) => boolean;
}

export const useLogStore = create<LogState>((set, get) => ({
  logs: [],
  todayLogs: [],
  isLoading: false,

  fetchLogs: async (fromDate?: string, toDate?: string) => {
    set({ isLoading: true });
    try {
      const logs = await logsAPI.getAll(fromDate, toDate);
      set({ logs, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  fetchTodayLogs: async () => {
    set({ isLoading: true });
    try {
      const today = format(new Date(), 'yyyy-MM-dd');
      const logs = await logsAPI.getAll(today, today);
      set({ todayLogs: logs, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  createLog: async (data) => {
    try {
      const log = await logsAPI.create(data);
      set((state) => ({
        logs: [log, ...state.logs],
        todayLogs: isToday(new Date(data.scheduled_at))
          ? [log, ...state.todayLogs]
          : state.todayLogs,
      }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'İşlem kaydedilemedi');
    }
  },

  getTodayTakenCount: () => {
    const { todayLogs } = get();
    return todayLogs.filter((log) => log.action === LogAction.TAKEN).length;
  },

  isMedicationTakenToday: (medicationId: string, time: string) => {
    const { todayLogs } = get();
    return todayLogs.some(
      (log) =>
        log.medication_id === medicationId &&
        log.action === LogAction.TAKEN &&
        new Date(log.scheduled_at).toTimeString().slice(0, 5) === time
    );
  },
}));
