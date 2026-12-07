import axios from 'axios';

export const api = axios.create({
  baseURL: 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const savedRole = window.localStorage.getItem('academy_role') || 'admin';
    config.headers['x-user-role'] = savedRole;
  }
  return config;
});