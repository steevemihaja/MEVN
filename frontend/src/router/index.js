import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  { path: '/', redirect: '/calendrier' },
  { path: '/calendrier', name: 'calendar', component: () => import('../views/CalendarView.vue') },
  { path: '/generation', name: 'generation', component: () => import('../views/GenerationView.vue') },
  { path: '/conflits', name: 'conflicts', component: () => import('../views/ConflictsView.vue') },
  { path: '/salles', name: 'rooms', component: () => import('../views/RoomsView.vue') },
  { path: '/referentiels', name: 'referentials', component: () => import('../views/ReferentialsView.vue') },
];

export default createRouter({
  history: createWebHistory(),
  routes,
});
