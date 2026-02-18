import { create } from 'zustand';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';

const API_URL = Constants.expoConfig?.extra?.backendUrl || 'https://health-tracker-pro-11.preview.emergentagent.com';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 10000,
});

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem('access_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export interface MeasurementType {
  id: string;
  uid: string;
  name: string;
  unit: string;
  type: string;
  target_min?: number;
  target_max?: number;
  icon?: string;
  created_at: string;
}

export interface Measurement {
  id: string;
  uid: string;
  member_id?: string;
  measurement_type_id: string;
  value: number;
  note?: string;
  measured_at: string;
  created_at: string;
  type_name?: string;
  type_unit?: string;
  type_icon?: string;
  is_normal?: boolean;
}

interface MeasurementState {
  types: MeasurementType[];
  measurements: Measurement[];
  isLoading: boolean;
  fetchTypes: () => Promise<void>;
  addType: (data: any) => Promise<void>;
  deleteType: (id: string) => Promise<void>;
  fetchMeasurements: (filters?: { member_id?: string; type_id?: string; from_date?: string; to_date?: string }) => Promise<void>;
  addMeasurement: (data: any) => Promise<void>;
  deleteMeasurement: (id: string) => Promise<void>;
}

export const useMeasurementStore = create<MeasurementState>((set) => ({
  types: [],
  measurements: [],
  isLoading: false,

  fetchTypes: async () => {
    set({ isLoading: true });
    try {
      const response = await api.get('/measurements/types');
      set({ types: response.data, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  addType: async (data: any) => {
    try {
      const response = await api.post('/measurements/types', data);
      set((state) => ({ types: [...state.types, response.data] }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to add measurement type');
    }
  },

  deleteType: async (id: string) => {
    try {
      await api.delete(`/measurements/types/${id}`);
      set((state) => ({
        types: state.types.filter((t) => t.id !== id),
      }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to delete measurement type');
    }
  },

  fetchMeasurements: async (filters = {}) => {
    set({ isLoading: true });
    try {
      const params = new URLSearchParams();
      if (filters.member_id) params.append('member_id', filters.member_id);
      if (filters.type_id) params.append('type_id', filters.type_id);
      if (filters.from_date) params.append('from_date', filters.from_date);
      if (filters.to_date) params.append('to_date', filters.to_date);
      
      const response = await api.get(`/measurements?${params.toString()}`);
      set({ measurements: response.data, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  addMeasurement: async (data: any) => {
    try {
      const response = await api.post('/measurements', data);
      set((state) => ({ measurements: [response.data, ...state.measurements] }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to add measurement');
    }
  },

  deleteMeasurement: async (id: string) => {
    try {
      await api.delete(`/measurements/${id}`);
      set((state) => ({
        measurements: state.measurements.filter((m) => m.id !== id),
      }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to delete measurement');
    }
  },
}));
