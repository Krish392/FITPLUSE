import client from './client';

export const authApi = {
  register: (data) => client.post('/auth/register', data),
  login: (data) => client.post('/auth/login', data),
  me: () => client.get('/auth/me'),
};

export const userApi = {
  updateProfile: (data) => client.put('/users/profile', data),
};

export const heartRateApi = {
  log: (bpm) => client.post('/heart-rate', { bpm }),
  latest: () => client.get('/heart-rate/latest'),
  stats: (range = 'today') => client.get(`/heart-rate/stats?range=${range}`),
  history: (range = 'today') => client.get(`/heart-rate?range=${range}`),
};

export const stepsApi = {
  log: (data) => client.post('/steps', data),
  today: () => client.get('/steps/today'),
  history: (range = 'week') => client.get(`/steps?range=${range}`),
};

export const workoutApi = {
  create: (data) => client.post('/workouts', data),
  list: (params = {}) => client.get('/workouts', { params }),
  get: (id) => client.get(`/workouts/${id}`),
  update: (id, data) => client.put(`/workouts/${id}`, data),
  remove: (id) => client.delete(`/workouts/${id}`),
};

export const reminderApi = {
  create: (data) => client.post('/reminders', data),
  list: () => client.get('/reminders'),
  update: (id, data) => client.put(`/reminders/${id}`, data),
  remove: (id) => client.delete(`/reminders/${id}`),
};

export const dashboardApi = {
  summary: () => client.get('/dashboard/summary'),
  progress: (period = 'daily') => client.get(`/dashboard/progress?period=${period}`),
};
