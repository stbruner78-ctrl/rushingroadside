import { create } from 'zustand';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage';

const API_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

export interface Vehicle {
  id: string;
  make: string;
  model: string;
  year: string;
  color: string;
  license_plate: string;
  is_default: boolean;
}

export interface Address {
  id: string;
  street: string;
  city: string;
  state: string;
  zip_code: string;
  label: string;
  is_default: boolean;
}

export interface PaymentMethod {
  id: string;
  card_last_four: string;
  card_brand: string;
  exp_month: number;
  exp_year: number;
  is_default: boolean;
}

export interface CustomerProfile {
  user_id: string;
  vehicles: Vehicle[];
  addresses: Address[];
  payment_methods: PaymentMethod[];
  emergency_contact_name: string;
  emergency_contact_phone: string;
  notes: string;
  updated_at: string;
}

interface ProfileState {
  profile: CustomerProfile | null;
  isLoading: boolean;
  error: string | null;
  fetchProfile: () => Promise<void>;
  updateProfile: (data: Partial<CustomerProfile>) => Promise<void>;
  addVehicle: (vehicle: Omit<Vehicle, 'id'>) => Promise<void>;
  deleteVehicle: (vehicleId: string) => Promise<void>;
  setDefaultVehicle: (vehicleId: string) => Promise<void>;
  addAddress: (address: Omit<Address, 'id'>) => Promise<void>;
  deleteAddress: (addressId: string) => Promise<void>;
  setDefaultAddress: (addressId: string) => Promise<void>;
  clearError: () => void;
}

const getAuthHeaders = async () => {
  const token = await AsyncStorage.getItem('auth_token');
  return { Authorization: `Bearer ${token}` };
};

export const useProfileStore = create<ProfileState>((set, get) => ({
  profile: null,
  isLoading: false,
  error: null,

  fetchProfile: async () => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      const response = await axios.get(`${API_URL}/api/profile`, { headers });
      set({ profile: response.data, isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to fetch profile' });
    }
  },

  updateProfile: async (data) => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      const response = await axios.put(`${API_URL}/api/profile`, data, { headers });
      set({ profile: response.data, isLoading: false });
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to update profile' });
      throw error;
    }
  },

  addVehicle: async (vehicle) => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      await axios.post(`${API_URL}/api/profile/vehicles`, vehicle, { headers });
      await get().fetchProfile();
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to add vehicle' });
      throw error;
    }
  },

  deleteVehicle: async (vehicleId) => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      await axios.delete(`${API_URL}/api/profile/vehicles/${vehicleId}`, { headers });
      await get().fetchProfile();
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to delete vehicle' });
      throw error;
    }
  },

  setDefaultVehicle: async (vehicleId) => {
    try {
      const headers = await getAuthHeaders();
      await axios.put(`${API_URL}/api/profile/vehicles/${vehicleId}/default`, {}, { headers });
      await get().fetchProfile();
    } catch (error: any) {
      set({ error: error.response?.data?.detail || 'Failed to set default vehicle' });
    }
  },

  addAddress: async (address) => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      await axios.post(`${API_URL}/api/profile/addresses`, address, { headers });
      await get().fetchProfile();
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to add address' });
      throw error;
    }
  },

  deleteAddress: async (addressId) => {
    try {
      set({ isLoading: true, error: null });
      const headers = await getAuthHeaders();
      await axios.delete(`${API_URL}/api/profile/addresses/${addressId}`, { headers });
      await get().fetchProfile();
    } catch (error: any) {
      set({ isLoading: false, error: error.response?.data?.detail || 'Failed to delete address' });
      throw error;
    }
  },

  setDefaultAddress: async (addressId) => {
    try {
      const headers = await getAuthHeaders();
      await axios.put(`${API_URL}/api/profile/addresses/${addressId}/default`, {}, { headers });
      await get().fetchProfile();
    } catch (error: any) {
      set({ error: error.response?.data?.detail || 'Failed to set default address' });
    }
  },

  clearError: () => set({ error: null }),
}));
