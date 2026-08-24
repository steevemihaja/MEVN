<script setup>
import { computed } from 'vue';
import { colorFor } from '../services/subjectColors';

const props = defineProps({
  days: { type: Array, required: true },       // ['Lundi', ...]
  slots: { type: Array, required: true },      // [{id, label}]
  sessions: { type: Array, default: () => [] }, // {day, slot, courseName, teacherName, roomName, groupName, id}
  bookings: { type: Array, default: () => [] }, // {day, slot, label, roomName}
  emptyLabel: { type: String, default: 'Aucune séance sur cette période.' },
});

const emit = defineEmits(['select-session']);

function cellSessions(day, slotId) {
  return props.sessions.filter(s => s.day === day && s.slot === slotId);
}
function cellBookings(day, slotId) {
  return props.bookings.filter(b => b.day === day && b.slot === slotId);
}

const isEmpty = computed(() => props.sessions.length === 0 && props.bookings.length === 0);
</script>

<template>
  <div class="overflow-hidden rounded-lg border border-paper-line bg-white shadow-sm">
    <!-- Règle du haut : jours, façon onglets de classeur -->
    <div class="grid border-b border-paper-line bg-paper" :style="{ gridTemplateColumns: `84px repeat(${days.length}, 1fr)` }">
      <div class="border-r border-paper-line px-3 py-3">
        <span class="font-mono text-[10px] uppercase tracking-wider text-slate-light">Heure</span>
      </div>
      <div
        v-for="day in days"
        :key="day"
        class="relative border-r border-paper-line px-3 py-3 text-center last:border-r-0"
      >
        <span class="absolute left-1/2 top-0 h-0.5 w-8 -translate-x-1/2 rounded-b bg-accent"></span>
        <span class="font-display text-sm font-semibold text-ink">{{ day }}</span>
      </div>
    </div>

    <!-- Corps -->
    <div v-if="!isEmpty" class="max-h-[70vh] overflow-y-auto">
      <div
        v-for="slot in slots"
        :key="slot.id"
        class="grid border-b border-paper-line last:border-b-0"
        :style="{ gridTemplateColumns: `84px repeat(${days.length}, 1fr)` }"
      >
        <div class="flex items-start border-r border-paper-line px-3 py-2">
          <span class="font-mono text-[11px] text-slate">{{ slot.label }}</span>
        </div>
        <div
          v-for="day in days"
          :key="day + slot.id"
          class="min-h-[64px] border-r border-paper-line p-1.5 last:border-r-0"
        >
          <button
            v-for="s in cellSessions(day, slot.id)"
            :key="s.id"
            type="button"
            class="mb-1 flex w-full flex-col rounded-md border-l-[3px] px-2 py-1.5 text-left transition-transform hover:-translate-y-px hover:shadow-sm"
            :style="{ borderLeftColor: colorFor(s.courseName).bar, backgroundColor: colorFor(s.courseName).bg }"
            @click="emit('select-session', s)"
          >
            <span class="text-[12.5px] font-semibold leading-tight" :style="{ color: colorFor(s.courseName).text }">{{ s.courseName }}</span>
            <span class="mt-0.5 truncate text-[11px] text-slate">{{ s.groupName }}</span>
            <span class="truncate font-mono text-[10px] text-slate-light">{{ s.teacherName }} · {{ s.roomName }}</span>
          </button>

          <div
            v-for="b in cellBookings(day, slot.id)"
            :key="b.id"
            class="mb-1 flex w-full flex-col rounded-md border-l-[3px] border-amber bg-amber-soft px-2 py-1.5 text-left"
          >
            <span class="text-[12.5px] font-semibold leading-tight text-[#8C5419]">{{ b.label }}</span>
            <span class="truncate font-mono text-[10px] text-slate-light">Réservation · {{ b.roomName }}</span>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" class="text-slate-light">
        <rect x="3" y="5" width="18" height="15" rx="2" stroke="currentColor" stroke-width="1.5"/>
        <path d="M3 9.5H21" stroke="currentColor" stroke-width="1.5"/>
        <path d="M8 3V6M16 3V6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
      <p class="text-sm text-slate">{{ emptyLabel }}</p>
    </div>
  </div>
</template>
