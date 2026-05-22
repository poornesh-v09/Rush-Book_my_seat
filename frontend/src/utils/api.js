import axios from 'axios';

const BASE_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

const api = axios.create({ baseURL: BASE_URL, withCredentials: true });

// ─── Request Interceptor: attach token ────────────────────
api.interceptors.request.use((config) => {
  let token;
  if (config.url.includes('/auth/me')) {
    token = localStorage.getItem('token');
  } else {
    const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
    token = isAdminPath
      ? (localStorage.getItem('adminToken') || localStorage.getItem('token'))
      : (localStorage.getItem('token') || localStorage.getItem('adminToken'));
  }
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ─── Response Interceptor: handle 401 ────────────────────
api.interceptors.response.use(
  (res) => res,
  async (err) => {
    if (err.response?.status === 401) {
      const isAdminPath = typeof window !== 'undefined' && window.location.pathname.startsWith('/admin');
      if (isAdminPath) {
        localStorage.removeItem('adminToken');
        localStorage.removeItem('adminData');
        window.location.href = '/admin/login';
      } else {
        localStorage.removeItem('token');
        window.location.href = '/login';
      }
    }
    return Promise.reject(err);
  }
);

// ─── Auth ──────────────────────────────────────────────────
export const authAPI = {
  sendOtp: (data) => api.post('/auth/send-otp', data),
  verifyOtp: (data) => api.post('/auth/verify-otp', data),
  adminLogin: (data) => api.post('/auth/admin/login', data),
  getMe: () => api.get('/auth/me'),
};

// ─── Parlour ───────────────────────────────────────────────
export const parlourAPI = {
  getBySlug: (slug) => api.get(`/parlours/${slug}`),
};

// ─── Services ─────────────────────────────────────────────
export const serviceAPI = {
  getAll: (params) => api.get('/services', { params }),
  getById: (id) => api.get(`/services/${id}`),
  create: (data) => api.post('/services', data),
  update: (id, data) => api.put(`/services/${id}`, data),
  delete: (id) => api.delete(`/services/${id}`),
};

// ─── Staff ────────────────────────────────────────────────
export const staffAPI = {
  getAll: (params) => api.get('/staff', { params }),
  getById: (id) => api.get(`/staff/${id}`),
  create: (data) => api.post('/staff', data),
  update: (id, data) => api.put(`/staff/${id}`, data),
  delete: (id) => api.delete(`/staff/${id}`),
};

// ─── Slots ────────────────────────────────────────────────
export const slotAPI = {
  getAvailable: (params) => api.get('/bookings/slots', { params }),
  getAll: (params) => api.get('/slots', { params }),
  generate: (data) => api.post('/slots/generate', data),
  block: (id) => api.patch(`/slots/${id}/block`),
  unblock: (id) => api.patch(`/slots/${id}/unblock`),
};

// ─── Bookings ─────────────────────────────────────────────
export const bookingAPI = {
  create: (data) => api.post('/bookings', data),
  getById: (id) => api.get(`/bookings/${id}`),
  getMyBookings: (params) => api.get('/bookings/my', { params }),
  cancel: (id, data) => api.post(`/bookings/${id}/cancel`, data),
  getAll: (params) => api.get('/bookings', { params }),
  updateStatus: (id, data) => api.patch(`/bookings/${id}/status`, data),
};

// ─── Payments ─────────────────────────────────────────────
export const paymentAPI = {
  verify: (data) => api.post('/payments/verify', data),
  getStatus: (bookingId) => api.get(`/payments/${bookingId}/status`),
  refund: (bookingId, data) => api.post(`/payments/${bookingId}/refund`, data),
};

// ─── Invoices ─────────────────────────────────────────────
export const invoiceAPI = {
  getAll: (params) => api.get('/invoices', { params }),
  getByBooking: (bookingId) => api.get(`/invoices/booking/${bookingId}`),
  getById: (id) => api.get(`/invoices/${id}`),
  generatePdf: (id) => api.post(`/invoices/${id}/pdf`, {}, { responseType: 'blob' }),
};

// ─── Reports ──────────────────────────────────────────────
export const reportAPI = {
  getDashboard: (params) => api.get('/reports/dashboard', { params }),
  getRevenue: (params) => api.get('/reports/revenue', { params }),
  getStaff: (params) => api.get('/reports/staff', { params }),
  getBookings: (params) => api.get('/reports/bookings', { params }),
};

// ─── Admin ────────────────────────────────────────────────
export const adminAPI = {
  getParlours: () => api.get('/admin/parlours'),
  updateParlour: (id, data) => api.put(`/admin/parlours/${id}`, data),
  getUsers: () => api.get('/admin/users'),
  createUser: (data) => api.post('/admin/users', data),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  getClients: (params) => api.get('/admin/clients', { params }),
};

export default api;
