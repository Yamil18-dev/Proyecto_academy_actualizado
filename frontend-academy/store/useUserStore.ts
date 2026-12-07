import { create } from 'zustand';
import { api } from '../api/axios';

interface UserState {
  usuarios: any[];
  loading: boolean;
  fetchUsuarios: () => Promise<void>;
}

export const useUserStore = create<UserState>((set) => ({
  usuarios: [],
  loading: false,
  fetchUsuarios: async () => {
    set({ loading: true });
    try {

      const response = await api.get('/usuarios');
      set({ usuarios: response.data, loading: false });
    } catch (error) {
      console.error('Error al obtener usuarios:', error);
      set({ loading: false });
    }
  },
}));