<script setup>
import { computed, onMounted, ref } from 'vue';
import { useScheduleStore } from '../store/schedule';
import PageHeader from '../components/PageHeader.vue';

const store = useScheduleStore();
const refreshing = ref(false);

onMounted(() => store.refreshConflicts());

async function refresh() {
  refreshing.value = true;
  try { await store.refreshConflicts(); } finally { refreshing.value = false; }
}

const errors = computed(() => store.conflicts.filter(c => c.severity === 'error'));
const warnings = computed(() => store.conflicts.filter(c => c.severity === 'warning'));

const TYPE_LABELS = {
  TEACHER_DOUBLE_BOOKING: 'Double réservation — enseignant',
  GROUP_DOUBLE_BOOKING: 'Double réservation — groupe',
  ROOM_DOUBLE_BOOKING: 'Double réservation — salle',
  ROOM_CAPACITY_EXCEEDED: 'Capacité de salle dépassée',
  ROOM_TYPE_MISMATCH: 'Type de salle incompatible',
};
</script>

<template>
  <div>
    <PageHeader
      eyebrow="03 — Contrôle qualité"
      title="Conflits"
      subtitle="Recensement automatique des chevauchements et incompatibilités dans l'emploi du temps actuel."
    >
      <template #actions>
        <button
          type="button"
          class="flex items-center gap-2 rounded-md border border-paper-line px-3.5 py-2 text-sm font-medium text-slate hover:bg-paper"
          @click="refresh"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" :class="refreshing ? 'animate-spin' : ''"><path d="M4 4v6h6M20 20v-6h-6M4.5 15a8 8 0 0014.5 3.5M19.5 9A8 8 0 005 5.5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>
          Réanalyser
        </button>
      </template>
    </PageHeader>

    <div class="px-8 py-6">
      <div v-if="!store.conflicts.length" class="flex flex-col items-center justify-center gap-3 rounded-lg border border-paper-line bg-white py-16 text-center">
        <div class="flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" class="text-accent"><path d="M5 13l4 4L19 7" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
        </div>
        <p class="font-display text-lg font-semibold text-ink">Aucun conflit détecté</p>
        <p class="max-w-sm text-sm text-slate">L'emploi du temps actuel respecte toutes les contraintes dures : enseignants, groupes, salles et capacités.</p>
      </div>

      <div v-else class="space-y-8">
        <section v-if="errors.length">
          <h2 class="mb-3 flex items-center gap-2 text-sm font-semibold text-danger">
            <span class="h-2 w-2 rounded-full bg-danger"></span>
            Bloquants ({{ errors.length }})
          </h2>
          <ul class="divide-y divide-paper-line rounded-lg border border-paper-line bg-white">
            <li v-for="(c, i) in errors" :key="i" class="flex items-start gap-3 px-4 py-3">
              <span class="mt-0.5 rounded bg-danger-soft px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-danger">{{ TYPE_LABELS[c.type] || c.type }}</span>
              <div class="min-w-0 flex-1">
                <p class="text-sm text-ink">{{ c.message }}</p>
                <p class="mt-0.5 font-mono text-[11px] text-slate-light">{{ c.day }} · créneau {{ c.slot }}</p>
              </div>
            </li>
          </ul>
        </section>

        <section v-if="warnings.length">
          <h2 class="mb-3 flex items-center gap-2 text-sm font-semibold text-amber">
            <span class="h-2 w-2 rounded-full bg-amber"></span>
            Avertissements ({{ warnings.length }})
          </h2>
          <ul class="divide-y divide-paper-line rounded-lg border border-paper-line bg-white">
            <li v-for="(c, i) in warnings" :key="i" class="flex items-start gap-3 px-4 py-3">
              <span class="mt-0.5 rounded bg-amber-soft px-2 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#8C5419]">{{ TYPE_LABELS[c.type] || c.type }}</span>
              <div class="min-w-0 flex-1">
                <p class="text-sm text-ink">{{ c.message }}</p>
                <p class="mt-0.5 font-mono text-[11px] text-slate-light">{{ c.day }} · créneau {{ c.slot }}</p>
              </div>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>
