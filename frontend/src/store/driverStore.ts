import { create } from 'zustand';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export interface DriverProfile {
  user_id: string;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: string;
  vehicle_color: string;
  license_plate: string;
  is_available: boolean;
  current_location_lat: number | null;
  current_location_lng: number | null;
  rating: number;
  total_jobs: number;
  completed_jobs: number;
  created_at: string;
  updated_at: string;
}

export interface DriverStats {
  total_jobs: number;
  completed_jobs: number;
  rating: number;
  is_available: boolean;
  today_completed: number;
  today_earnings: number;
}

export interface ServiceRequest {
  id: string;
  user_id: string;
  customer_name: string;
  customer_phone: string;
  service_type: string;
  price: number;
  address: string;
  city: string;
  state: string;
  zip_code: string;
  latitude: number | null;
  longitude: number | null;
  vehicle_make: string;
  vehicle_model: string;
  vehicle_year: string;
  vehicle_color: string;
  additional_notes: string;
  status: string;
  payment_status: string;
  driver_id: string | null;
  driver_name: string | null;
  driver_phone: string | null;
  eta_minutes: number | null;
  created_at: string;
  updated_at: string;
}

interface DriverState {
  profile: DriverProfile | null;
  stats: DriverStats | null;
  availableRequests: ServiceRequest[];
  assignedRequests: ServiceRequest[];
  historyRequests: ServiceRequest[];
  isLoading: boolean;
  error: string | null;
  fetchProfile: () => Promise<void>;
  updateProfile: (data: Partial<DriverProfile>) => Promise<void>;
  fetchStats: () => Promise<void>;
  toggleAvailability: (isAvailable: boolean) => Promise<void>;
  updateLocation: (lat: number, lng: number) => Promise<void>;
  fetchAvailableRequests: () => Promise<void>;
  fetchAssignedRequests: () => Promise<void>;
  fetchHistoryRequests: () => Promise<void>;
  acceptRequest: (requestId: string, etaMinutes: number) => Promise<void>;
  startService: (requestId: string) => Promise<void>;
  completeService: (requestId: string) => Promise<void>;
  cancelRequest: (requestId: string, reason: string) => Promise<void>;
  clearError: () => void;
}

const getAuthHeaders = async () => {
  const token = await AsyncStorage.getItem('auth_token');
  return { Authorization: `Bearer ${token}` };
};

export const useDriverStore = create<DriverState>((set, get) => ({
  profile: null,
  stats: null,
  availableRequests: [],
  assignedRequests: [],
  historyRequests: [],
  isLoading: false,
  error: null,

  fetchProfile: async () => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      const response = await axios.get(`${API_URL}/api/driver/profile`, { headers });
      set({ profile: response.data, isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to fetch profile' });
    }
  },

  updateProfile: async (data) => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      const response = await axios.put(`${API_URL}/api/driver/profile`, data, { headers });
      set({ profile: response.data, isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to update profile' });
      throw error;
    }
  },

  fetchStats: async () => {
    try {
      const headers = await getAuthHeaders();
      const response = await axios.get(`${API_URL}/api/driver/stats`, { headers });
      set({ stats: response.data });
    } catch (error: any) {
      console.error('Failed to fetch stats:', error);
    }
  },

  toggleAvailability: async (isAvailable) => {
    try {
      const headers = await getAuthHeaders();
      await axios.post(`${API_URL}/api/driver/availability?is_available=${isAvailable}`, {}, { headers });
      set((state) => ({
        profile: state.profile ? { ...state.profile, is_available: isAvailable } : null,
        stats: state.stats ? { ...state.stats, is_available: isAvailable } : null,
      }));
    } catch (error: any) {
      set({ error: error.response?.data?.detail || 'Failed to update availability' });
      throw error;
    }
  },

  updateLocation: async (lat, lng) => {
    try {
      const headers = await getAuthHeaders();
      await axios.post(`${API_URL}/api/driver/location`, { latitude: lat, longitude: lng }, { headers });
    } catch (error: any) {
      console.error('Failed to update location:', error);
    }
  },

  fetchAvailableRequests: async () => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      const response = await axios.get(`${API_URL}/api/driver/requests/available`, { headers });
      set({ availableRequests: response.data, isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to fetch requests' });
    }
  },

  fetchAssignedRequests: async () => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      const response = await axios.get(`${API_URL}/api/driver/requests/assigned`, { headers });
      set({ assignedRequests: response.data, isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to fetch assigned requests' });
    }
  },

  fetchHistoryRequests: async () => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      const response = await axios.get(`${API_URL}/api/driver/requests/history`, { headers });
      set({ historyRequests: response.data, isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to fetch history' });
    }
  },

  acceptRequest: async (requestId, etaMinutes) => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      await axios.post(`${API_URL}/api/driver/requests/${requestId}/accept?eta_minutes=${etaMinutes}`, {}, { headers });
      await get().fetchAvailableRequests();
      await get().fetchAssignedRequests();
      await get().fetchStats();
      set({ isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to accept request' });
      throw error;
    }
  },

  startService: async (requestId) => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      await axios.post(`${API_URL}/api/driver/requests/${requestId}/start`, {}, { headers });
      await get().fetchAssignedRequests();
      set({ isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to start service' });
      throw error;
    }
  },

  completeService: async (requestId) => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      await axios.post(`${API_URL}/api/driver/requests/${requestId}/complete`, {}, { headers });
      await get().fetchAssignedRequests();
      await get().fetchStats();
      set({ isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to complete service' });
      throw error;
    }
  },

  cancelRequest: async (requestId, reason) => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      await axios.post(`${API_URL}/api/driver/requests/${requestId}/cancel?reason=${encodeURIComponent(reason)}`, {}, { headers });
      await get().fetchAssignedRequests();
      set({ isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to cancel request' });
      throw error;
    }
  },

  clearError: () => set({ error: null }),
}));
