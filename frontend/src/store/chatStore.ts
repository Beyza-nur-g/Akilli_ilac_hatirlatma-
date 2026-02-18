import { create } from 'zustand';
import { ChatMessage } from '../models';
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

interface ChatState {
  messages: ChatMessage[];
  isLoading: boolean;
  sendMessage: (text: string, memberId?: string) => Promise<void>;
  clearMessages: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  messages: [],
  isLoading: false,

  sendMessage: async (text: string, memberId?: string) => {
    // Add user message optimistically
    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      owner_user_id: '',
      member_id: memberId,
      role: 'user',
      text,
      created_at: new Date().toISOString(),
    };
    set((state) => ({ messages: [...state.messages, userMessage], isLoading: true }));

    try {
      const response = await api.post('/chat/send', {
        text,
        member_id: memberId,
      });

      // Add assistant message
      const assistantMessage: ChatMessage = {
        id: (Date.now() + 1).toString(),
        owner_user_id: '',
        member_id: memberId,
        role: 'assistant',
        text: response.data.reply,
        risk_level: response.data.risk_level,
        safety_note: response.data.safety_note,
        created_at: new Date().toISOString(),
      };
      set((state) => ({ messages: [...state.messages, assistantMessage], isLoading: false }));
    } catch (error: any) {
      set({ isLoading: false });
      throw new Error(error.response?.data?.detail || 'Failed to send message');
    }
  },

  clearMessages: () => {
    set({ messages: [] });
  },
}));
