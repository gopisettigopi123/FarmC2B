import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

const api = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('agridirect_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Handle responses globally
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    // Handle 401 globally
    if (error.response?.status === 401) {
      localStorage.removeItem('agridirect_token');
      localStorage.removeItem('agridirect_user');
      window.location.href = '/login';
    }
    
    // Handle 429 (Too many requests) with a retry
    if (error.response?.status === 429 && !originalRequest._retry) {
      originalRequest._retry = true;
      const retryAfter = 2000; // Wait 2 seconds
      
      console.warn(`⚠️ Rate limited. Retrying in ${retryAfter}ms...`);
      
      await new Promise(resolve => setTimeout(resolve, retryAfter));
      return api(originalRequest);
    }
    
    return Promise.reject(error);
  }
);

export default api;
