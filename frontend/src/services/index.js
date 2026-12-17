import api from './api';

export const authService = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  getMe: () => api.get('/auth/me'),
  updateProfile: (data) => api.put('/auth/profile', data),
  changePassword: (data) => api.put('/auth/change-password', data),
  requestPasswordReset: (data) => api.post('/auth/forgot-password', data),
  resetPassword: (data) => api.post('/auth/reset-password', data),
  saveSeller: (sellerId) => api.post(`/auth/save-seller/${sellerId}`),
  removeSavedSeller: (sellerId) => api.delete(`/auth/remove-seller/${sellerId}`),
  getSavedSellers: () => api.get('/auth/saved-sellers'),
  saveCustomer: (customerId) => api.post(`/auth/save-customer/${customerId}`),
  removeSavedCustomer: (customerId) => api.delete(`/auth/remove-customer/${customerId}`),
  getSavedCustomers: () => api.get('/auth/saved-customers'),
};

export const productService = {
  getAll: (params) => api.get('/products', { params }),
  getFeatured: () => api.get('/products/featured'),
  getOne: (id) => api.get(`/products/${id}`),
  getMyProducts: () => api.get('/products/my-products'),
  create: (data) => api.post('/products', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update: (id, data) => api.put(`/products/${id}`, data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  delete: (id) => api.delete(`/products/${id}`),
};

export const orderService = {
  place: (data, checkoutKey) => api.post('/orders', data, {
    headers: { 'Idempotency-Key': checkoutKey },
  }),
  getAll: (params) => api.get('/orders', { params }),
  getOne: (id) => api.get(`/orders/${id}`),
  updateStatus: (id, data) => api.put(`/orders/${id}/status`, data),
  getFarmerStats: () => api.get('/orders/stats/farmer'),
};

export const purchaseRequestService = {
  create: (data, idempotencyKey) => api.post('/purchase-requests', data, { headers: { 'Idempotency-Key': idempotencyKey } }),
  getMine: (params) => api.get('/purchase-requests', { params }),
  getOne: (id) => api.get(`/purchase-requests/${id}`),
  updateStatus: (id, data) => api.patch(`/purchase-requests/${id}/status`, data),
};

export const requirementService = {
  getAll: (params) => api.get('/requirements', { params }),
  getOne: (id) => api.get(`/requirements/${id}`),
  create: (data) => api.post('/requirements', data),
  close: (id) => api.patch(`/requirements/${id}/close`),
  getQuotations: (id) => api.get(`/requirements/${id}/quotations`),
};

export const quotationService = {
  getMine: () => api.get('/quotations/mine'),
  getOne: (id) => api.get(`/quotations/${id}`),
  create: (data) => api.post('/quotations', data),
  createFromRequest: (data) => api.post('/quotations', data),
  respond: (id, data) => api.post(`/quotations/${id}/respond`, data),
  confirm: (id) => api.post(`/quotations/${id}/confirm`),
  convert: (id, deliveryAddress) => api.post(`/quotations/${id}/convert`, { deliveryAddress }),
};

export const messageService = {
  getConversations: () => api.get('/messages/conversations'),
  getConversation: (userId, productId) => api.get(`/messages/${userId}${productId ? '/' + productId : ''}`),
  send: (data) => api.post('/messages', data),
  sendVoice: (formData) => api.post('/messages/voice', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  sendAttachment: (formData) => api.post('/messages/attachment', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

export const reviewService = {
  create: (data) => api.post('/reviews', data),
  getFarmerReviews: (farmerId, params) => api.get(`/reviews/farmer/${farmerId}`, { params }),
  getProductReviews: (productId, params) => api.get(`/reviews/product/${productId}`, { params }),
  getFarmerProfile: (farmerId) => api.get(`/reviews/farmer-profile/${farmerId}`),
};

export const poolService = {
  getAll: (params) => api.get('/pools', { params }),
  getOne: (id) => api.get(`/pools/${id}`),
  create: (data) => api.post('/pools', data, { headers: { 'Content-Type': 'multipart/form-data' } }),
  contribute: (id, data) => api.post(`/pools/${id}/contribute`, data),
  updateStatus: (id, data) => api.patch(`/pools/${id}/status`, data),
};

export const notificationService = {
  getAll: (params) => api.get('/notifications', { params }),
  markRead: (id = 'all') => api.patch(`/notifications/${id}/read`),
};

export const adminService = {
  getOverview: () => api.get('/admin/overview'),
  getUsers: (params) => api.get('/admin/users', { params }),
  getProducts: (params) => api.get('/admin/products', { params }),
  updateUser: (id, data) => api.patch(`/admin/users/${id}`, data),
  moderateProduct: (id, data) => api.patch(`/admin/products/${id}/moderate`, data),
  getActivity: () => api.get('/admin/activity'),
};

export const transportService = {
  estimate: (data) => api.post('/transport/estimate', data),
  getMine: () => api.get('/transport/mine'),
  getOne: (id) => api.get(`/transport/shipments/${id}`),
  confirmDelivery: (id) => api.post(`/transport/shipments/${id}/confirm`),
  confirmCharge: (id, confirmed = true) => api.post(`/transport/shipments/${id}/confirm-charge`, { confirmed }),
  getDashboard: () => api.get('/transport/dashboard'),
  getVehicles: () => api.get('/transport/vehicles'),
  createVehicle: (data) => api.post('/transport/vehicles', data),
  updateVehicle: (id, data) => api.patch(`/transport/vehicles/${id}`, data),
  getDrivers: () => api.get('/transport/drivers'),
  createDriver: (data) => api.post('/transport/drivers', data),
  updateDriver: (id, data) => api.patch(`/transport/drivers/${id}`, data),
  getPricing: () => api.get('/transport/pricing'),
  updatePricing: (data) => api.patch('/transport/pricing', data),
  getPending: () => api.get('/transport/pending'),
  getShipments: (params) => api.get('/transport/shipments', { params }),
  createShipment: (data) => api.post('/transport/shipments', data),
  assignShipment: (id, data) => api.patch(`/transport/shipments/${id}/assign`, data),
  updateStatus: (id, data) => api.patch(`/transport/shipments/${id}/status`, data),
  updateLocation: (id, data) => api.post(`/transport/shipments/${id}/location`, data),
};
