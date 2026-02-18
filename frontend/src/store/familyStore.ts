import { create } from 'zustand';
import { FamilyMember } from '../models';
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

interface FamilyState {
  members: FamilyMember[];
  isLoading: boolean;
  fetchMembers: () => Promise<void>;
  addMember: (data: any) => Promise<void>;
  updateMember: (id: string, data: any) => Promise<void>;
  deleteMember: (id: string) => Promise<void>;
}

export const useFamilyStore = create<FamilyState>((set) => ({
  members: [],
  isLoading: false,

  fetchMembers: async () => {
    set({ isLoading: true });
    try {
      const response = await api.get('/family');
      set({ members: response.data, isLoading: false });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  addMember: async (data: any) => {
    try {
      const response = await api.post('/family', data);
      set((state) => ({ members: [...state.members, response.data] }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to add family member');
    }
  },

  updateMember: async (id: string, data: any) => {
    try {
      const response = await api.put(`/family/${id}`, data);
      set((state) => ({
        members: state.members.map((m) => (m.id === id ? response.data : m)),
      }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to update family member');
    }
  },

  deleteMember: async (id: string) => {
    try {
      await api.delete(`/family/${id}`);
      set((state) => ({
        members: state.members.filter((m) => m.id !== id),
      }));
    } catch (error: any) {
      throw new Error(error.response?.data?.detail || 'Failed to delete family member');
    }
  },
}));
