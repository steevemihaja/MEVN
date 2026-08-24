<script setup>
import { ref, onMounted } from 'vue';
import { useScheduleStore } from '../store/schedule';
import PageHeader from '../components/PageHeader.vue';
import CalendarGrid from '../components/CalendarGrid.vue';

const store = useScheduleStore();
const running = ref(false);
const lastResult = ref(null);

// La vue Calendrier peut avoir laissé un filtre actif dans le store partagé :
// on remet la vue d'ensemble complète pour l'aperçu de génération.
onMounted(() => store.refreshCalendar());

async function runGeneration() {
  running.value = true;
  try {
    lastResult.value = await store.generate();
  } finally {
    running.value = false;
  }
}

async function clearAll() {
  if (!confirm("Effacer toutes les séances générées ? Cette action est irréversible.")) return;
  await store.clearSessions();
  lastResult.value = null;
}
</script>

<template>
  <div>
    <PageHeader
      eyebrow="02 — Moteur de contraintes"
      title="Génération automatique"
      subtitle="Placement des cours par satisfaction de contraintes (CSP) : disponibilités, capacités et compatibilités de salle."
    >
      <template #actions>
        <button
          type="button"
          class="rounded-md border border-paper-line px-3.5 py-2 text-sm font-medium text-slate hover:bg-paper"
          @click="clearAll"
        >Réinitialiser</button>
        <button
          type="button"
          :disabled="running"
          class="flex items-center gap-2 rounded-md bg-accent px-3.5 py-2 text-sm font-medium text-white transition-colors hover:bg-[#267566] disabled:opacity-60"
          @click="runGeneration"
        >
          <svg v-if="!running" width="15" height="15" viewBox="0 0 24 24" fill="none"><path d="M5 3l1.5 3.5L10 8l-3.5 1.5L5 13l-1.5-3.5L0 8l3.5-1.5L5 3z" fill="currentColor"/><path d="M17 12l1.2 2.8L21 16l-2.8 1.2L17 20l-1.2-2.8L13 16l2.8-1.2L17 12z" fill="currentColor"/></svg>
          <svg v-else class="animate-spin" width="15" height="15" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="9" stroke="currentColor" stroke-width="2.5" stroke-opacity="0.3"/><path d="M21 12a9 9 0 00-9-9" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"/></svg>
          {{ running ? 'Génération…' : 'Générer l\'emploi du temps' }}
        </button>
      </template>
    </PageHeader>

    <div class="px-8 py-6">
      <!-- Explication du principe (contexte pédagogique, pas décoratif) -->
      <div class="mb-6 grid gap-4 sm:grid-cols-3">
        <div class="rounded-lg border border-paper-line bg-white p-4">
          <p class="font-mono text-[10px] uppercase tracking-wider text-accent">Variables</p>
          <p class="mt-1.5 text-sm text-ink">Chaque heure de cours à placer, pour chaque enseignant et chaque groupe.</p>
        </div>
        <div class="rounded-lg border border-paper-line bg-white p-4">
          <p class="font-mono text-[10px] uppercase tracking-wider text-accent">Contraintes dures</p>
          <p class="mt-1.5 text-sm text-ink">Un enseignant, un groupe et une salle ne peuvent être doublement occupés sur un même créneau ; capacité et type de salle respectés.</p>
        </div>
        <div class="rounded-lg border border-paper-line bg-white p-4">
          <p class="font-mono text-[10px] uppercase tracking-wider text-accent">Heuristiques</p>
          <p class="mt-1.5 text-sm text-ink">Priorité aux cours les plus contraints (MRV), répartition des séances sur des jours distincts.</p>
        </div>
      </div>

      <!-- Résultat de la dernière génération -->
      <div v-if="lastResult" class="mb-6 rounded-lg border border-paper-line bg-white p-5">
        <p class="font-mono text-[10px] uppercase tracking-wider text-slate-light">Résultat de génération</p>
        <div class="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div>
            <p class="font-display text-2xl font-semibold text-ink">{{ lastResult.stats.totalLessons }}</p>
            <p class="text-xs text-slate">Séances à placer</p>
          </div>
          <div>
            <p class="font-display text-2xl font-semibold text-accent">{{ lastResult.stats.placed }}</p>
            <p class="text-xs text-slate">Placées avec succès</p>
          </div>
          <div>
            <p class="font-display text-2xl font-semibold" :class="lastResult.stats.unresolved ? 'text-amber' : 'text-ink'">{{ lastResult.stats.unresolved }}</p>
            <p class="text-xs text-slate">Non résolues</p>
          </div>
          <div>
            <p class="font-display text-2xl font-semibold" :class="lastResult.conflicts.length ? 'text-danger' : 'text-ink'">{{ lastResult.conflicts.length }}</p>
            <p class="text-xs text-slate">Conflits détectés</p>
          </div>
        </div>

        <div v-if="lastResult.unresolved.length" class="mt-4 rounded-md border border-amber/30 bg-amber-soft p-3">
          <p class="mb-1.5 text-xs font-semibold text-[#8C5419]">Cours n'ayant pas pu être placés :</p>
          <ul class="space-y-1 text-xs text-[#8C5419]">
            <li v-for="(u, i) in lastResult.unresolved" :key="i">— {{ u.courseName }} ({{ u.reason }})</li>
          </ul>
        </div>
      </div>

      <p class="mb-3 text-sm font-medium text-ink">Aperçu de l'emploi du temps généré</p>
      <CalendarGrid
        :days="store.grid.days"
        :slots="store.grid.slots"
        :sessions="store.sessions"
        :bookings="store.bookings"
        empty-label="Aucune séance générée pour le moment. Cliquez sur « Générer l'emploi du temps »."
      />
    </div>
  </div>
</template>
