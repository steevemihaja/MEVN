<script setup>
import { ref, computed } from 'vue';
import { useScheduleStore } from '../store/schedule';
import PageHeader from '../components/PageHeader.vue';
import Modal from '../components/Modal.vue';

const store = useScheduleStore();
const showModal = ref(false);
const submitting = ref(false);
const formError = ref('');

const form = ref({ roomId: '', day: '', slot: '', label: '', requestedBy: '' });

function openModal() {
  form.value = {
    roomId: store.rooms[0]?.id || '',
    day: store.grid.days[0] || '',
    slot: store.grid.slots[0]?.id ?? '',
    label: '',
    requestedBy: '',
  };
  formError.value = '';
  showModal.value = true;
}

async function submit() {
  if (!form.value.label.trim()) { formError.value = 'Merci de préciser le motif de la réservation.'; return; }
  submitting.value = true;
  try {
    await store.addBooking({ ...form.value, slot: Number(form.value.slot) });
    showModal.value = false;
  } catch (e) {
    formError.value = e?.response?.data?.error || 'Erreur lors de la réservation.';
  } finally {
    submitting.value = false;
  }
}

const bookingsByRoom = computed(() => {
  const map = new Map();
  for (const b of store.bookings) {
    const room = store.roomById(b.roomId);
    const name = room ? room.name : 'Salle inconnue';
    if (!map.has(name)) map.set(name, []);
    map.get(name).push(b);
  }
  return map;
});

function slotLabel(slotId) {
  return store.grid.slots.find(s => s.id === slotId)?.label || '';
}

async function removeBooking(id) {
  await store.removeBooking(id);
}
</script>

<template>
  <div>
    <PageHeader eyebrow="04 — Ressources" title="Salles" subtitle="Capacités, types et réservations ponctuelles hors cours récurrents.">
      <template #actions>
        <button type="button" class="flex items-center gap-2 rounded-md bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-navy-light" @click="openModal">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          Réserver une salle
        </button>
      </template>
    </PageHeader>

    <div class="px-8 py-6">
      <div class="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div v-for="room in store.rooms" :key="room.id" class="rounded-lg border border-paper-line bg-white p-4">
          <div class="flex items-center justify-between">
            <p class="font-display text-base font-semibold text-ink">{{ room.name }}</p>
            <span class="rounded-full bg-paper px-2 py-0.5 font-mono text-[10px] uppercase tracking-wide text-slate">{{ room.type }}</span>
          </div>
          <p class="mt-1 text-sm text-slate">Capacité : {{ room.capacity }} places</p>
          <p class="mt-2 font-mono text-[11px] text-slate-light">
            {{ (bookingsByRoom.get(room.name) || []).length }} réservation(s) ponctuelle(s)
          </p>
        </div>
      </div>

      <p class="mb-3 text-sm font-medium text-ink">Réservations ponctuelles</p>
      <div v-if="!store.bookings.length" class="rounded-lg border border-dashed border-paper-line bg-white px-6 py-10 text-center text-sm text-slate">
        Aucune réservation ponctuelle. Utilisez « Réserver une salle » pour bloquer un créneau (réunion, examen, événement…).
      </div>
      <ul v-else class="divide-y divide-paper-line rounded-lg border border-paper-line bg-white">
        <li v-for="b in store.bookings" :key="b.id" class="flex items-center gap-4 px-4 py-3">
          <div class="min-w-0 flex-1">
            <p class="text-sm font-medium text-ink">{{ b.label }}</p>
            <p class="font-mono text-[11px] text-slate-light">
              {{ store.roomById(b.roomId)?.name || '—' }} · {{ b.day }} · {{ slotLabel(b.slot) }}
              <span v-if="b.requestedBy"> · demandé par {{ b.requestedBy }}</span>
            </p>
          </div>
          <button type="button" class="rounded-md border border-paper-line px-2.5 py-1.5 text-xs font-medium text-slate hover:bg-danger-soft hover:text-danger" @click="removeBooking(b.id)">
            Annuler
          </button>
        </li>
      </ul>
    </div>

    <Modal v-if="showModal" title="Réserver une salle" subtitle="Réservation ponctuelle indépendante des cours récurrents." @close="showModal = false">
      <form class="space-y-3" @submit.prevent="submit">
        <div>
          <label class="mb-1 block text-xs font-medium text-slate">Salle</label>
          <select v-model="form.roomId" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent">
            <option v-for="r in store.rooms" :key="r.id" :value="r.id">{{ r.name }} ({{ r.capacity }} places)</option>
          </select>
        </div>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="mb-1 block text-xs font-medium text-slate">Jour</label>
            <select v-model="form.day" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent">
              <option v-for="d in store.grid.days" :key="d" :value="d">{{ d }}</option>
            </select>
          </div>
          <div>
            <label class="mb-1 block text-xs font-medium text-slate">Créneau</label>
            <select v-model="form.slot" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent">
              <option v-for="s in store.grid.slots" :key="s.id" :value="s.id">{{ s.label }}</option>
            </select>
          </div>
        </div>
        <div>
          <label class="mb-1 block text-xs font-medium text-slate">Motif</label>
          <input v-model="form.label" type="text" placeholder="Réunion pédagogique, examen…" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent" />
        </div>
        <div>
          <label class="mb-1 block text-xs font-medium text-slate">Demandé par (facultatif)</label>
          <input v-model="form.requestedBy" type="text" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent" />
        </div>

        <p v-if="formError" class="text-xs text-danger">{{ formError }}</p>

        <div class="mt-4 flex justify-end gap-2">
          <button type="button" class="rounded-md border border-paper-line px-3.5 py-2 text-sm font-medium text-slate hover:bg-paper" @click="showModal = false">Annuler</button>
          <button type="submit" :disabled="submitting" class="rounded-md bg-accent px-3.5 py-2 text-sm font-medium text-white hover:bg-[#267566] disabled:opacity-60">
            {{ submitting ? 'Réservation…' : 'Confirmer la réservation' }}
          </button>
        </div>
      </form>
    </Modal>
  </div>
</template>
