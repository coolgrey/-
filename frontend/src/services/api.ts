import axios from 'axios';
import { User, Symptom, NurseMessage } from '../types';

const API_URL = 'http://localhost:3001/api';

// Axios 인스턴스
const api = axios.create({
  baseURL: API_URL
});

// 요청 인터셉터 - 토큰 추가
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 응답 인터셉터
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// ============ 인증 API ============

export const authService = {
  register: async (email: string, password: string, name: string, role: string, specialty?: string) => {
    const response = await api.post('/auth/register', {
      email,
      password,
      name,
      role,
      specialty
    });
    return response.data;
  },

  login: async (email: string, password: string) => {
    const response = await api.post('/auth/login', { email, password });
    if (response.data.token) {
      localStorage.setItem('token', response.data.token);
      localStorage.setItem('user', JSON.stringify(response.data.user));
    }
    return response.data;
  },

  logout: () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
  }
};

// ============ 증상 API ============

export const symptomService = {
  submitSymptom: async (originalText: string) => {
    const response = await api.post('/symptoms', { originalText });
    return response.data;
  },

  getMySymptoms: async () => {
    const response = await api.get('/symptoms/my');
    return response.data;
  }
};

// ============ 간호사 API ============

export const nurseService = {
  getPendingSymptoms: async () => {
    const response = await api.get('/nurse/pending-symptoms');
    return response.data;
  },

  createMessage: async (symptomId: number, message: string, guidelines: string) => {
    const response = await api.post('/nurse-messages', {
      symptomId,
      message,
      guidelines
    });
    return response.data;
  }
};

// ============ 의사 API ============

export const doctorService = {
  submitReview: async (messageId: number, decision: string, notes: string) => {
    const response = await api.post('/doctor-reviews', {
      messageId,
      decision,
      notes
    });
    return response.data;
  }
};

// ============ 환자 API ============

export const patientService = {
  getMessages: async () => {
    const response = await api.get('/patient/messages');
    return response.data;
  },

  confirmMessage: async (messageId: number) => {
    const response = await api.post(`/patient/confirm-message/${messageId}`);
    return response.data;
  }
};

// ============ 공유 API ============

export const sharingService = {
  getSummary: async (symptomId: number) => {
    const response = await api.get(`/summary/${symptomId}`);
    return response.data;
  }
};

export default api;
