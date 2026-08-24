import { defineStore } from 'pinia';
import api from '../services/api';

export const useScheduleStore = defineStore('schedule', {
  state: () => ({
    teachers: [],
    rooms: [],
    groups: [],
    courses: [],
    sessions: [],
    bookings: [],
    conflicts: [],
    grid: { days: [], slots: [] },
    lastGeneration: null,
    loading: false,
    error: null,
  }),

  getters: {
    teacherById: (state) => (id) => state.teachers.find(t => t.id === id),
    roomById: (state) => (id) => state.rooms.find(r => r.id === id),
    groupById: (state) => (id) => state.groups.find(g => g.id === id),
    courseById: (state) => (id) => state.courses.find(c => c.id === id),

    conflictCount: (state) => state.conflicts.filter(c => c.severity === 'error').length,
    warningCount: (state) => state.conflicts.filter(c => c.severity === 'warning').length,

    totalWeeklyHours: (state) => state.courses.reduce((sum, c) => sum + Number(c.hoursPerWeek || 0), 0),
  },

  actions: {
    async loadAll() {
      this.loading = true;
      this.error = null;
      try {
        const [teachers, rooms, groups, courses, grid, calendar, conflicts, bookings] = await Promise.all([
          api.getTeachers(), api.getRooms(), api.getGroups(), api.getCourses(),
          api.getGrid(), api.getCalendar(), api.getConflicts(), api.getBookings(),
        ]);
        this.teachers = teachers;
        this.rooms = rooms;
        this.groups = groups;
        this.courses = courses;
        this.grid = grid;
        this.sessions = calendar.sessions;
        this.bookings = bookings;
        this.conflicts = conflicts;
      } catch (e) {
        this.error = "Impossible de contacter l'API. Vérifiez que le serveur backend est démarré (port 4000).";
        console.error(e);
      } finally {
        this.loading = false;
      }
    },

    async refreshCalendar(params) {
      const calendar = await api.getCalendar(params);
      this.sessions = calendar.sessions;
      this.bookings = calendar.bookings;
    },

    async refreshConflicts() {
      this.conflicts = await api.getConflicts();
    },

    async generate() {
      this.loading = true;
      try {
        const result = await api.generateSchedule({ seed: Date.now() % 100000 });
        this.lastGeneration = result.stats;
        this.conflicts = result.conflicts;
        await this.refreshCalendar();
        return result;
      } finally {
        this.loading = false;
      }
    },

    async clearSessions() {
      await api.clearSessions();
      await this.refreshCalendar();
      await this.refreshConflicts();
      this.lastGeneration = null;
    },

    // CRUD génériques
    async addTeacher(data) { await api.createTeacher(data); this.teachers = await api.getTeachers(); },
    async removeTeacher(id) { await api.deleteTeacher(id); this.teachers = await api.getTeachers(); },

    async addRoom(data) { await api.createRoom(data); this.rooms = await api.getRooms(); },
    async removeRoom(id) { await api.deleteRoom(id); this.rooms = await api.getRooms(); },

    async addGroup(data) { await api.createGroup(data); this.groups = await api.getGroups(); },
    async removeGroup(id) { await api.deleteGroup(id); this.groups = await api.getGroups(); },

    async addCourse(data) { await api.createCourse(data); this.courses = await api.getCourses(); },
    async removeCourse(id) { await api.deleteCourse(id); this.courses = await api.getCourses(); },

    async addBooking(data) {
      const res = await api.createBooking(data);
      this.bookings.push(res.booking);
      await this.refreshConflicts();
      return res;
    },
    async removeBooking(id) {
      await api.deleteBooking(id);
      this.bookings = this.bookings.filter(b => b.id !== id);
      await this.refreshConflicts();
    },
  },
});
