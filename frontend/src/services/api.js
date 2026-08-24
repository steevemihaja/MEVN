import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:4000/api',
  headers: { 'Content-Type': 'application/json' },
});

export default {
  // Référentiels
  getTeachers: () => api.get('/teachers').then(r => r.data),
  createTeacher: (data) => api.post('/teachers', data).then(r => r.data),
  updateTeacher: (id, data) => api.put(`/teachers/${id}`, data).then(r => r.data),
  deleteTeacher: (id) => api.delete(`/teachers/${id}`),

  getRooms: () => api.get('/rooms').then(r => r.data),
  createRoom: (data) => api.post('/rooms', data).then(r => r.data),
  updateRoom: (id, data) => api.put(`/rooms/${id}`, data).then(r => r.data),
  deleteRoom: (id) => api.delete(`/rooms/${id}`),

  getGroups: () => api.get('/groups').then(r => r.data),
  createGroup: (data) => api.post('/groups', data).then(r => r.data),
  updateGroup: (id, data) => api.put(`/groups/${id}`, data).then(r => r.data),
  deleteGroup: (id) => api.delete(`/groups/${id}`),

  getCourses: () => api.get('/courses').then(r => r.data),
  createCourse: (data) => api.post('/courses', data).then(r => r.data),
  updateCourse: (id, data) => api.put(`/courses/${id}`, data).then(r => r.data),
  deleteCourse: (id) => api.delete(`/courses/${id}`),

  // Grille horaire
  getGrid: () => api.get('/schedule/grid').then(r => r.data),

  // Génération & séances
  generateSchedule: (payload) => api.post('/schedule/generate', payload || {}).then(r => r.data),
  clearSessions: () => api.delete('/schedule/sessions'),
  updateSession: (id, data) => api.put(`/schedule/sessions/${id}`, data).then(r => r.data),
  deleteSession: (id) => api.delete(`/schedule/sessions/${id}`),

  // Calendrier
  getCalendar: (params) => api.get('/schedule/calendar', { params }).then(r => r.data),

  // Conflits
  getConflicts: () => api.get('/schedule/conflicts').then(r => r.data),

  // Réservations de salle
  getBookings: () => api.get('/schedule/bookings').then(r => r.data),
  createBooking: (data) => api.post('/schedule/bookings', data).then(r => r.data),
  deleteBooking: (id) => api.delete(`/schedule/bookings/${id}`),

  // Export PDF — retourne l'URL à ouvrir/télécharger
  pdfExportUrl: (scope, id) => {
    const base = import.meta.env.VITE_API_URL || 'http://localhost:4000/api';
    const params = new URLSearchParams();
    if (scope) params.set('scope', scope);
    if (id) params.set('id', id);
    return `${base}/schedule/export/pdf?${params.toString()}`;
  },
};
