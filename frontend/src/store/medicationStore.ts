import { create } from 'zustand';
import { Medication } from '../models';
import { medicationsAPI } from '../services/api';

interface MedicationState {
  medications: Medication[];
  isLoading: boolean;
  fetchMedications: () => Promise<void>;
  addMedication: (data: any) => Promise<void>;
  updateMedication: (id: string, data: any) => Promise<void>;
  deleteMedication: (id: string) => Promise<void>;
}

export const useMedicationStore = create<MedicationState>((set) => ({
  medications: [],
  isLoading: false,

  fetchMedications: async () => {
    set({ isLoading: true });
    try {
      const medications = await medicationsAPI.getAll();
      set({ medications, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  addMedication: async (data: any) => {
    try {
      const medication = await medicationsAPI.create(data);
      set((state) => ({
        medications: [...state.medications, medication],
      }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to add medication');
    }
  },

  updateMedication: async (id: string, data: any) => {
    try {
      const updated = await medicationsAPI.update(id, data);
      set((state) => ({
        medications: state.medications.map((m) => (m.id === id ? updated : m)),
      }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to update medication');
    }
  },

  deleteMedication: async (id: string) => {
    try {
      await medicationsAPI.delete(id);
      set((state) => ({
        medications: state.medications.filter((m) => m.id !== id),
      }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to delete medication');
    }
  },
}));
