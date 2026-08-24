<script setup>
import { ref, computed, watch } from 'vue';
import { useScheduleStore } from '../store/schedule';
import PageHeader from '../components/PageHeader.vue';
import CalendarGrid from '../components/CalendarGrid.vue';
import api from '../services/api';

const store = useScheduleStore();

const filterType = ref('group'); // group | teacher | room
const filterId = ref('');

const options = computed(() => {
  if (filterType.value === 'teacher') return store.teachers;
  if (filterType.value === 'room') return store.rooms;
  return store.groups;
});

watch(options, (opts) => {
  if (opts.length && !opts.find(o => o.id === filterId.value)) filterId.value = opts[0].id;
}, { immediate: true });

watch([filterType, filterId], async () => {
  const params = {};
  if (filterId.value) params[`${filterType.value}Id`] = filterId.value;
  await store.refreshCalendar(params);
});

const selectedSession = ref(null);

function exportPdf() {
  const scope = filterId.value ? filterType.value : 'all';
  const url = api.pdfExportUrl(scope, filterId.value);
  window.open(url, '_blank');
}

const filteredLabel = computed(() => {
  const found = options.value.find(o => o.id === filterId.value);
  return found ? found.name : '';
});
</script>

<template>
  <div>
    <PageHeader eyebrow="01 — Vue d'ensemble" title="Calendrier" subtitle="Consultez l'emploi du temps par groupe, enseignant ou salle.">
      <template #actions>
        <button
          type="button"
          class="flex items-center gap-2 rounded-md bg-ink px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-navy-light"
          @click="exportPdf"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M12 3v13m0 0l-4-4m4 4l4-4M5 21h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Exporter en PDF
        </button>
      </template>
    </PageHeader>

    <div class="px-8 py-6">
      <div class="mb-5 flex flex-wrap items-center gap-3">
        <div class="flex rounded-md border border-paper-line bg-white p-0.5">
          <button
            v-for="t in [{k:'group', l:'Groupes'}, {k:'teacher', l:'Enseignants'}, {k:'room', l:'Salles'}]"
            :key="t.k"
            type="button"
            class="rounded px-3 py-1.5 text-xs font-medium transition-colors"
            :class="filterType === t.k ? 'bg-ink text-white' : 'text-slate hover:text-ink'"
            @click="filterType = t.k"
          >{{ t.l }}</button>
        </div>

        <select
          v-model="filterId"
          class="rounded-md border border-paper-line bg-white px-3 py-2 text-sm text-ink focus:border-accent"
        >
          <option v-for="o in options" :key="o.id" :value="o.id">{{ o.name }}</option>
        </select>

        <span v-if="store.conflictCount > 0" class="ml-auto flex items-center gap-1.5 rounded-full bg-danger-soft px-3 py-1.5 text-xs font-medium text-danger">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none"><path d="M12 9v4m0 4h.01M10.29 3.86l-8.18 14.18A1.5 1.5 0 003.34 20.5h17.32a1.5 1.5 0 001.23-2.46L13.71 3.86a1.5 1.5 0 00-2.42 0z" stroke="currentColor" stroke-width="1.6"/></svg>
          {{ store.conflictCount }} conflit(s) actif(s)
        </span>
      </div>

      <CalendarGrid
        :days="store.grid.days"
        :slots="store.grid.slots"
        :sessions="store.sessions"
        :bookings="store.bookings"
        :empty-label="`Aucune séance pour « ${filteredLabel} ». Rendez-vous dans « Génération » pour créer l'emploi du temps.`"
        @select-session="selectedSession = $event"
      />
    </div>

    <!-- Détail séance -->
    <Teleport to="body" v-if="selectedSession">
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4" @click.self="selectedSession = null">
        <div class="w-full max-w-sm rounded-lg border border-paper-line bg-white p-5 shadow-xl">
          <p class="font-mono text-[10px] uppercase tracking-wider text-accent">{{ selectedSession.day }} · créneau {{ store.grid.slots.find(s => s.id === selectedSession.slot)?.label }}</p>
          <h3 class="mt-1 font-display text-lg font-semibold text-ink">{{ selectedSession.courseName }}</h3>
          <dl class="mt-3 space-y-1.5 text-sm">
            <div class="flex justify-between"><dt class="text-slate">Groupe</dt><dd class="font-medium text-ink">{{ selectedSession.groupName }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate">Enseignant</dt><dd class="font-medium text-ink">{{ selectedSession.teacherName }}</dd></div>
            <div class="flex justify-between"><dt class="text-slate">Salle</dt><dd class="font-medium text-ink">{{ selectedSession.roomName }}</dd></div>
          </dl>
          <div class="mt-4 flex justify-end gap-2">
            <button
              type="button"
              class="rounded-md border border-paper-line px-3 py-1.5 text-xs font-medium text-slate hover:bg-paper"
              @click="selectedSession = null"
            >Fermer</button>
            <button
              type="button"
              class="rounded-md border border-danger/30 bg-danger-soft px-3 py-1.5 text-xs font-medium text-danger hover:bg-danger/10"
              @click="async () => { await api.deleteSession(selectedSession.id); await store.refreshCalendar(); selectedSession = null; }"
            >Supprimer la séance</button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
