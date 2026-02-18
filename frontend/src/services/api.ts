import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import { Patient, Medication, Reminder, ReminderLog } from '../models';

const API_URL = Constants.expoConfig?.extra?.backendUrl || 'https://health-tracker-pro-11.preview.emergentagent.com';

const api = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  async (config) => {
    const token = await AsyncStorage.getItem('access_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      await AsyncStorage.removeItem('access_token');
      await AsyncStorage.removeItem('user');
      // Redirect to login will be handled by auth store
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: async (data: {
    full_name: string;
    email: string;
    password: string;
    birth_date: string;
    gender: string;
    pregnancy_status: boolean;
    chronic_diseases: string[];
    allergies: string[];
  }) => {
    const response = await api.post('/auth/register', data);
    return response.data;
  },

  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    return response.data;
  },
};

// Profile API
export const profileAPI = {
  getProfile: async (): Promise<Patient> => {
    const response = await api.get('/profile');
    return response.data;
  },

  updateProfile: async (data: Partial<Patient>): Promise<Patient> => {
    const response = await api.put('/profile', data);
    return response.data;
  },
};

// Medications API
export const medicationsAPI = {
  getAll: async (): Promise<Medication[]> => {
    const response = await api.get('/medications');
    return response.data;
  },

  create: async (data: {
    name: string;
    active_ingredient?: string;
    dosage_text?: string;
    usage_note?: string;
    barcode?: string;
  }): Promise<Medication> => {
    const response = await api.post('/medications', data);
    return response.data;
  },

  update: async (id: string, data: Partial<Medication>): Promise<Medication> => {
    const response = await api.put(`/medications/${id}`, data);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/medications/${id}`);
  },
};

// Reminders API
export const remindersAPI = {
  getAll: async (): Promise<Reminder[]> => {
    const response = await api.get('/reminders');
    return response.data;
  },

  create: async (data: {
    medication_id: string;
    start_date: string;
    end_date?: string;
    times: string[];
    frequency: string;
    weekly_days?: string[];
    enabled: boolean;
    timezone?: string;
  }): Promise<Reminder> => {
    const response = await api.post('/reminders', data);
    return response.data;
  },

  update: async (id: string, data: Partial<Reminder>): Promise<Reminder> => {
    const response = await api.put(`/reminders/${id}`, data);
    return response.data;
  },

  toggle: async (id: string): Promise<Reminder> => {
    const response = await api.post(`/reminders/${id}/toggle`);
    return response.data;
  },

  delete: async (id: string): Promise<void> => {
    await api.delete(`/reminders/${id}`);
  },
};

// Logs API
export const logsAPI = {
  create: async (data: {
    reminder_id: string;
    medication_id: string;
    scheduled_at: string;
    action: string;
    snooze_minutes?: number;
  }): Promise<ReminderLog> => {
    const response = await api.post('/logs', data);
    return response.data;
  },

  getAll: async (fromDate?: string, toDate?: string): Promise<ReminderLog[]> => {
    const params = new URLSearchParams();
    if (fromDate) params.append('from_date', fromDate);
    if (toDate) params.append('to_date', toDate);
    const response = await api.get(`/logs?${params.toString()}`);
    return response.data;
  },
};

export default api;
