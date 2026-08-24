<script setup>
import { onMounted, computed } from 'vue';
import { useRoute } from 'vue-router';
import { useScheduleStore } from './store/schedule';

const store = useScheduleStore();
const route = useRoute();

onMounted(() => store.loadAll());

const nav = [
  { to: '/calendrier', label: 'Calendrier', tag: '01', icon: 'calendar' },
  { to: '/generation', label: 'Génération', tag: '02', icon: 'wand' },
  { to: '/conflits', label: 'Conflits', tag: '03', icon: 'alert' },
  { to: '/salles', label: 'Salles', tag: '04', icon: 'door' },
  { to: '/referentiels', label: 'Référentiels', tag: '05', icon: 'book' },
];

const conflictBadge = computed(() => store.conflictCount);
</script>

<template>
  <div class="flex h-screen w-full overflow-hidden bg-paper font-body text-ink">
    <!-- Sidebar -->
    <aside class="flex w-60 shrink-0 flex-col bg-navy text-paper">
      <div class="flex items-center gap-2.5 px-6 py-6">
        <svg width="26" height="26" viewBox="0 0 32 32" class="shrink-0">
          <rect width="32" height="32" rx="7" fill="#2F8F7A"/>
          <rect x="7" y="9" width="18" height="16" rx="1.5" fill="#14213D"/>
          <rect x="7" y="9" width="18" height="4" rx="1.5" fill="#F8F9FB"/>
          <line x1="10" y1="17" x2="22" y2="17" stroke="#2F8F7A" stroke-width="1"/>
          <line x1="10" y1="21" x2="22" y2="21" stroke="#2F8F7A" stroke-width="1"/>
        </svg>
        <div>
          <p class="font-display text-lg font-semibold leading-none tracking-tight">Cadence</p>
          <p class="mt-1 text-[10px] uppercase tracking-[0.14em] text-slate-light">Emplois du temps</p>
        </div>
      </div>

      <nav class="mt-4 flex-1 px-3">
        <router-link
          v-for="item in nav"
          :key="item.to"
          :to="item.to"
          class="group relative mb-1 flex items-center gap-3 rounded-md px-3 py-2.5 text-sm transition-colors"
          :class="route.path === item.to
            ? 'bg-navy-light text-paper'
            : 'text-slate-light hover:bg-navy-light/60 hover:text-paper'"
        >
          <span
            class="absolute left-0 top-1/2 h-5 w-[3px] -translate-y-1/2 rounded-r bg-accent transition-opacity"
            :class="route.path === item.to ? 'opacity-100' : 'opacity-0'"
          />
          <span class="font-mono text-[10px] text-slate-light">{{ item.tag }}</span>
          <span class="font-medium">{{ item.label }}</span>
          <span
            v-if="item.to === '/conflits' && conflictBadge > 0"
            class="ml-auto rounded-full bg-danger px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white"
          >{{ conflictBadge }}</span>
        </router-link>
      </nav>

      <div class="border-t border-white/10 px-6 py-4 text-[11px] text-slate-light">
        <p>{{ store.groups.length }} groupes · {{ store.teachers.length }} enseignants</p>
        <p>{{ store.rooms.length }} salles · {{ store.totalWeeklyHours }} h/semaine</p>
      </div>
    </aside>

    <!-- Zone principale -->
    <div class="flex min-w-0 flex-1 flex-col">
      <div
        v-if="store.error"
        class="flex items-center gap-3 border-b border-danger/20 bg-danger-soft px-6 py-3 text-sm text-danger"
      >
        <span class="font-semibold">Connexion API impossible.</span>
        <span>{{ store.error }}</span>
      </div>

      <main class="min-w-0 flex-1 overflow-y-auto">
        <router-view />
      </main>
    </div>
  </div>
</template>
