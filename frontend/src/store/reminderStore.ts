import { create } from 'zustand';
import { Reminder } from '../models';
import { remindersAPI } from '../services/api';

interface ReminderState {
  reminders: Reminder[];
  isLoading: boolean;
  fetchReminders: () => Promise<void>;
  addReminder: (data: any) => Promise<void>;
  updateReminder: (id: string, data: any) => Promise<void>;
  toggleReminder: (id: string) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
}

export const useReminderStore = create<ReminderState>((set) => ({
  reminders: [],
  isLoading: false,

  fetchReminders: async () => {
    set({ isLoading: true });
    try {
      const reminders = await remindersAPI.getAll();
      set({ reminders, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  addReminder: async (data: any) => {
    try {
      const reminder = await remindersAPI.create(data);
      set((state) => ({
        reminders: [...state.reminders, reminder],
      }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to add reminder');
    }
  },

  updateReminder: async (id: string, data: any) => {
    try {
      const updated = await remindersAPI.update(id, data);
      set((state) => ({
        reminders: state.reminders.map((r) => (r.id === id ? updated : r)),
      }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to update reminder');
    }
  },

  toggleReminder: async (id: string) => {
    try {
      const updated = await remindersAPI.toggle(id);
      set((state) => ({
        reminders: state.reminders.map((r) => (r.id === id ? updated : r)),
      }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to toggle reminder');
    }
  },

  deleteReminder: async (id: string) => {
    try {
      await remindersAPI.delete(id);
      set((state) => ({
        reminders: state.reminders.filter((r) => r.id !== id),
      }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to delete reminder');
    }
  },
}));
