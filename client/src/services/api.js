import axios from 'axios';

const FALLBACK_API_URL = import.meta.env.PROD
  ? 'https://final-year-project-1-xdyc.onrender.com/api'
  : 'http://localhost:5000/api';

const API_URL = import.meta.env.VITE_API_URL || FALLBACK_API_URL;

if (import.meta.env.PROD && !import.meta.env.VITE_API_URL) {
  console.warn('VITE_API_URL is not set; falling back to production Render API URL:', API_URL);
}

const api = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 35000,
});

api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    let userMessage = error.response?.data?.message;

    if (error.code === 'ECONNABORTED') {
      userMessage =
        'Request timed out. If the server was sleeping (cold start), please wait a moment and try again.';
    } else if (!error.response) {
      userMessage =
        'Cannot reach the backend server. Please check your internet connection or try again in a few seconds.';
    } else if (!userMessage) {
      userMessage = `Server returned error (${status}). Please try again.`;
    }

    error.userMessage = userMessage;
    console.error(`[API Error] ${error.config?.method?.toUpperCase()} ${error.config?.url}:`, {
      status,
      message: userMessage,
      raw: error.response?.data || error.message,
    });

    if (status === 401) {
      localStorage.removeItem('token');
    }

    return Promise.reject(error);
  }
);

export default api;
