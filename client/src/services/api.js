import axios from 'axios';
import Cookies from 'js-cookie';

const API_BASE_URL = import.meta.env.VITE_API_URL || '/api/v1';

// Создаем инстанс axios
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true // Позволяет передавать куки вместе с запросами
});

// Добавляем accessToken в заголовки каждого запроса
api.interceptors.request.use(
  (config) => {
    const token = Cookies.get('accessToken');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Перехват ответов и обработка ошибок (401, 403, 500)
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    
    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      
      try {
        const refreshToken = Cookies.get('refreshToken');
        if (refreshToken) {
          // Пытаемся обновить токен через бэкенд
          const response = await axios.post(
            `${API_BASE_URL}/auth/refresh-token`,
            { refreshToken },
            { withCredentials: true }
          );
          
          if (response.data.success) {
            // Повторяем изначальный запрос с новым токеном
            return api(originalRequest);
          }
        }
      } catch (refreshError) {
        // Ошибка обновления — чистим куки и отправляем на авторизацию
        Cookies.remove('accessToken');
        Cookies.remove('refreshToken');
        window.dispatchEvent(new CustomEvent('api-error', {
          detail: { message: 'Session expired. Please login again.', type: 'error' }
        }));
        window.location.href = '/login';
        return Promise.reject(refreshError);
      }
    } else if (error.response?.status === 401) {
      Cookies.remove('accessToken');
      Cookies.remove('refreshToken');
      window.dispatchEvent(new CustomEvent('api-error', {
        detail: { message: 'Unauthorized. Please login.', type: 'error' }
      }));
      window.location.href = '/login';
    } else if (error.response?.status === 403) {
      // ИСПРАВЛЕНО: Не спамим глобальной ошибкой "Доступ запрещен", 
      // если бэкенд вернул 403 на этапе логина (сигнализируя, что аккаунт не верифицирован)
      if (!originalRequest.url.includes('/auth/login')) {
        window.dispatchEvent(new CustomEvent('api-error', {
          detail: { message: 'You do not have permission to access this resource.', type: 'error' }
        }));
      }
    } else if (error.response?.status >= 500) {
      // Ошибка сервера
      window.dispatchEvent(new CustomEvent('api-error', {
        detail: { 
          message: error.response?.data?.message || 'Server error. Please try again later.',
          type: 'error'
        }
      }));
    }
    
    return Promise.reject(error);
  }
);

// Auth эндпоинты
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (credentials) => api.post('/auth/login', credentials),
  
  // ИСПРАВЛЕНО: Приводим сигнатуры к единому объекту 'data', чтобы избежать путаницы с аргументами
  verifyLogin: (data) => api.post('/auth/verify-login', data), 
  verifyEmail: (data) => api.post('/auth/verify-email', data),
  resendCode: (data) => api.post('/auth/resend-code', data), // ДОБАВЛЕНО для работы кнопки повторной отправки

  refreshToken: () => api.post('/auth/refresh-token', {}), 
  logout: () => api.post('/auth/logout'),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.post('/auth/change-password', data)
};

// Venues эндпоинты
export const venuesAPI = {
  getAll: () => api.get('/venues'),
  getById: (id) => api.get(`/venues/${id}`),
  create: (data) => api.post('/venues', data),
  update: (id, data) => api.put(`/venues/${id}`, data),
  delete: (id) => api.delete(`/venues/${id}`)
};

// Events эндпоинты
export const eventsAPI = {
  getAll: () => api.get('/events'),
  getById: (id) => api.get(`/events/${id}`),
  create: (data) => api.post('/events', data),
  update: (id, data) => api.put(`/events/${id}`, data),
  updatePosition: (id, data) => api.patch(`/events/${id}/position`, data),
  delete: (id) => api.delete(`/events/${id}`)
};

// Incidents эндпоинты
export const incidentsAPI = {
  getAll: () => api.get('/incidents'),
  getByEvent: (eventId) => api.get(`/events/${eventId}/incidents`),
  create: (eventId, data) => api.post(`/events/${eventId}/incidents`, data),
  update: (id, data) => api.put(`/incidents/${id}`, data),
  delete: (id) => api.delete(`/incidents/${id}`)
};

// Visitors эндпоинты
export const visitorsAPI = {
  getAll: () => api.get('/visitors'),
  getById: (id) => api.get(`/visitors/${id}`),
  create: (data) => api.post('/visitors', data),
  update: (id, data) => api.put(`/visitors/${id}`, data),
  delete: (id) => api.delete(`/visitors/${id}`)
};

// Справочники (Reference data)
export const referenceAPI = {
  getEventTypes: () => api.get('/event-types'),
  getVenues: () => api.get('/venues'),
  getVenueById: (id) => api.get(`/venues/${id}`),
  getThreatLevels: () => api.get('/threat-levels'),
  getIncidentStatuses: () => api.get('/incident-statuses'),
  getAccessLevels: () => api.get('/access-levels'),
  getPositions: () => api.get('/positions'),
  getVisitorStatuses: () => api.get('/visitor-statuses'),
  getTicketStatuses: () => api.get('/ticket-statuses')
};

// Администрирование сотрудников 
export const usersAPI = {
  getAll: () => api.get('/employee-accounts'), 
  updateRole: (id, accessLevelId) => api.put(`/employee-accounts/${id}`, { access_level_id: accessLevelId }),
  delete: (id) => api.delete(`/employee-accounts/${id}`)
};

export default api;