import { create } from 'zustand';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export interface ServiceRequest {
  id: string;
  user_id: string;
  service_type: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: string;
  vehicle_color: string;
  additional_notes: string;
  status: string;
  driver_name: string | null;
  driver_phone: string | null;
  eta_minutes: number | null;
  created_at: string;
  updated_at: string;
}

interface RequestState {
  activeRequest: ServiceRequest | null;
  requests: ServiceRequest[];
  isLoading: boolean;
  error: string | null;
  fetchActiveRequest: () => Promise<void>;
  fetchRequests: () => Promise<void>;
  createRequest: (data: CreateRequestData) => Promise<void>;
  cancelRequest: (requestId: string) => Promise<void>;
  clearError: () => void;
}

interface CreateRequestData {
  service_type: string;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: string;
  vehicle_color: string;
  additional_notes?: string;
}

const getAuthHeaders = async () => {
  const token = await AsyncStorage.getItem('auth_token');
  return { Authorization: `Bearer ${token}` };
};

export const useRequestStore = create<RequestState>((set) => ({
  activeRequest: null,
  requests: [],
  isLoading: false,
  error: null,

  fetchActiveRequest: async () => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      const response = await axios.get(`${API_URL}/api/requests/active`, { headers });
      set({ activeRequest: response.data, isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to fetch active request' });
    }
  },

  fetchRequests: async () => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      const response = await axios.get(`${API_URL}/api/requests`, { headers });
      set({ requests: response.data, isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to fetch requests' });
    }
  },

  createRequest: async (data: CreateRequestData) => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      const response = await axios.post(`${API_URL}/api/requests`, data, { headers });
      set({ activeRequest: response.data, isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to create request' });
      throw new Error(error.response?.data?.detail || 'Failed to create request');
    }
  },

  cancelRequest: async (requestId: string) => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      await axios.patch(`${API_URL}/api/requests/${requestId}/cancel`, {}, { headers });
      set({ activeRequest: null, isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to cancel request' });
      throw new Error(error.response?.data?.detail || 'Failed to cancel request');
    }
  },

  clearError: () => set({ error: null }),
}));
