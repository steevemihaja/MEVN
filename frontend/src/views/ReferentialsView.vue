<script setup>
import { ref, reactive, computed } from 'vue';
import { useScheduleStore } from '../store/schedule';
import PageHeader from '../components/PageHeader.vue';
import Modal from '../components/Modal.vue';

const store = useScheduleStore();

const TABS = [
  { key: 'teachers', label: 'Enseignants' },
  { key: 'rooms', label: 'Salles' },
  { key: 'groups', label: 'Groupes' },
  { key: 'courses', label: 'Cours' },
];
const activeTab = ref('teachers');

const showModal = ref(false);
const submitting = ref(false);
const formError = ref('');

const teacherForm = reactive({ name: '', subjects: '', maxHoursWeek: 18 });
const roomForm = reactive({ name: '', capacity: 30, type: 'salle' });
const groupForm = reactive({ name: '', headcount: 30 });
const courseForm = reactive({ name: '', teacherId: '', groupId: '', hoursPerWeek: 2, roomType: 'salle' });

function openModal() {
  formError.value = '';
  if (activeTab.value === 'teachers') Object.assign(teacherForm, { name: '', subjects: '', maxHoursWeek: 18 });
  if (activeTab.value === 'rooms') Object.assign(roomForm, { name: '', capacity: 30, type: 'salle' });
  if (activeTab.value === 'groups') Object.assign(groupForm, { name: '', headcount: 30 });
  if (activeTab.value === 'courses') Object.assign(courseForm, { name: '', teacherId: store.teachers[0]?.id || '', groupId: store.groups[0]?.id || '', hoursPerWeek: 2, roomType: 'salle' });
  showModal.value = true;
}

async function submit() {
  submitting.value = true;
  formError.value = '';
  try {
    if (activeTab.value === 'teachers') {
      if (!teacherForm.name.trim()) throw new Error('Le nom est requis.');
      await store.addTeacher({
        name: teacherForm.name,
        subjects: teacherForm.subjects.split(',').map(s => s.trim()).filter(Boolean),
        maxHoursWeek: Number(teacherForm.maxHoursWeek),
        unavailable: [],
      });
    } else if (activeTab.value === 'rooms') {
      if (!roomForm.name.trim()) throw new Error('Le nom est requis.');
      await store.addRoom({ name: roomForm.name, capacity: Number(roomForm.capacity), type: roomForm.type });
    } else if (activeTab.value === 'groups') {
      if (!groupForm.name.trim()) throw new Error('Le nom est requis.');
      await store.addGroup({ name: groupForm.name, headcount: Number(groupForm.headcount) });
    } else if (activeTab.value === 'courses') {
      if (!courseForm.name.trim()) throw new Error('Le nom est requis.');
      if (!courseForm.teacherId || !courseForm.groupId) throw new Error('Enseignant et groupe sont requis.');
      await store.addCourse({
        name: courseForm.name,
        teacherId: courseForm.teacherId,
        groupId: courseForm.groupId,
        hoursPerWeek: Number(courseForm.hoursPerWeek),
        roomType: courseForm.roomType,
      });
    }
    showModal.value = false;
  } catch (e) {
    formError.value = e?.response?.data?.errors?.join(' ') || e.message || 'Erreur.';
  } finally {
    submitting.value = false;
  }
}

async function remove(kind, id) {
  if (!confirm('Confirmer la suppression ?')) return;
  if (kind === 'teachers') await store.removeTeacher(id);
  if (kind === 'rooms') await store.removeRoom(id);
  if (kind === 'groups') await store.removeGroup(id);
  if (kind === 'courses') await store.removeCourse(id);
}

const addLabel = computed(() => ({
  teachers: 'Ajouter un enseignant',
  rooms: 'Ajouter une salle',
  groups: 'Ajouter un groupe',
  courses: 'Ajouter un cours',
}[activeTab.value]));
</script>

<template>
  <div>
    <PageHeader eyebrow="05 — Données" title="Référentiels" subtitle="Enseignants, salles, groupes et cours utilisés par le moteur de génération.">
      <template #actions>
        <button type="button" class="flex items-center gap-2 rounded-md bg-ink px-3.5 py-2 text-sm font-medium text-white hover:bg-navy-light" @click="openModal">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none"><path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          {{ addLabel }}
        </button>
      </template>
    </PageHeader>

    <div class="px-8 py-6">
      <div class="mb-5 flex rounded-md border border-paper-line bg-white p-0.5 w-fit">
        <button
          v-for="t in TABS" :key="t.key" type="button"
          class="rounded px-3.5 py-1.5 text-xs font-medium transition-colors"
          :class="activeTab === t.key ? 'bg-ink text-white' : 'text-slate hover:text-ink'"
          @click="activeTab = t.key"
        >{{ t.label }}</button>
      </div>

      <!-- Enseignants -->
      <table v-if="activeTab === 'teachers'" class="w-full overflow-hidden rounded-lg border border-paper-line bg-white text-sm">
        <thead class="bg-paper text-left text-xs uppercase tracking-wide text-slate-light">
          <tr><th class="px-4 py-2.5">Nom</th><th class="px-4 py-2.5">Matières</th><th class="px-4 py-2.5">Volume max/sem</th><th class="px-4 py-2.5"></th></tr>
        </thead>
        <tbody class="divide-y divide-paper-line">
          <tr v-for="t in store.teachers" :key="t.id">
            <td class="px-4 py-3 font-medium text-ink">{{ t.name }}</td>
            <td class="px-4 py-3 text-slate">{{ (t.subjects || []).join(', ') }}</td>
            <td class="px-4 py-3 font-mono text-xs text-slate">{{ t.maxHoursWeek }} h</td>
            <td class="px-4 py-3 text-right"><button class="text-xs text-slate hover:text-danger" @click="remove('teachers', t.id)">Supprimer</button></td>
          </tr>
        </tbody>
      </table>

      <!-- Salles -->
      <table v-if="activeTab === 'rooms'" class="w-full overflow-hidden rounded-lg border border-paper-line bg-white text-sm">
        <thead class="bg-paper text-left text-xs uppercase tracking-wide text-slate-light">
          <tr><th class="px-4 py-2.5">Nom</th><th class="px-4 py-2.5">Type</th><th class="px-4 py-2.5">Capacité</th><th class="px-4 py-2.5"></th></tr>
        </thead>
        <tbody class="divide-y divide-paper-line">
          <tr v-for="r in store.rooms" :key="r.id">
            <td class="px-4 py-3 font-medium text-ink">{{ r.name }}</td>
            <td class="px-4 py-3 text-slate">{{ r.type }}</td>
            <td class="px-4 py-3 font-mono text-xs text-slate">{{ r.capacity }} places</td>
            <td class="px-4 py-3 text-right"><button class="text-xs text-slate hover:text-danger" @click="remove('rooms', r.id)">Supprimer</button></td>
          </tr>
        </tbody>
      </table>

      <!-- Groupes -->
      <table v-if="activeTab === 'groups'" class="w-full overflow-hidden rounded-lg border border-paper-line bg-white text-sm">
        <thead class="bg-paper text-left text-xs uppercase tracking-wide text-slate-light">
          <tr><th class="px-4 py-2.5">Nom</th><th class="px-4 py-2.5">Effectif</th><th class="px-4 py-2.5"></th></tr>
        </thead>
        <tbody class="divide-y divide-paper-line">
          <tr v-for="g in store.groups" :key="g.id">
            <td class="px-4 py-3 font-medium text-ink">{{ g.name }}</td>
            <td class="px-4 py-3 font-mono text-xs text-slate">{{ g.headcount }} étudiants</td>
            <td class="px-4 py-3 text-right"><button class="text-xs text-slate hover:text-danger" @click="remove('groups', g.id)">Supprimer</button></td>
          </tr>
        </tbody>
      </table>

      <!-- Cours -->
      <table v-if="activeTab === 'courses'" class="w-full overflow-hidden rounded-lg border border-paper-line bg-white text-sm">
        <thead class="bg-paper text-left text-xs uppercase tracking-wide text-slate-light">
          <tr><th class="px-4 py-2.5">Cours</th><th class="px-4 py-2.5">Enseignant</th><th class="px-4 py-2.5">Groupe</th><th class="px-4 py-2.5">h/sem</th><th class="px-4 py-2.5">Salle</th><th class="px-4 py-2.5"></th></tr>
        </thead>
        <tbody class="divide-y divide-paper-line">
          <tr v-for="c in store.courses" :key="c.id">
            <td class="px-4 py-3 font-medium text-ink">{{ c.name }}</td>
            <td class="px-4 py-3 text-slate">{{ store.teacherById(c.teacherId)?.name || '—' }}</td>
            <td class="px-4 py-3 text-slate">{{ store.groupById(c.groupId)?.name || '—' }}</td>
            <td class="px-4 py-3 font-mono text-xs text-slate">{{ c.hoursPerWeek }}</td>
            <td class="px-4 py-3 text-slate">{{ c.roomType }}</td>
            <td class="px-4 py-3 text-right"><button class="text-xs text-slate hover:text-danger" @click="remove('courses', c.id)">Supprimer</button></td>
          </tr>
        </tbody>
      </table>
    </div>

    <Modal v-if="showModal" :title="addLabel" @close="showModal = false">
      <form class="space-y-3" @submit.prevent="submit">
        <template v-if="activeTab === 'teachers'">
          <div>
            <label class="mb-1 block text-xs font-medium text-slate">Nom</label>
            <input v-model="teacherForm.name" type="text" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent" placeholder="Mme Dupont — Mathématiques" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-medium text-slate">Matières (séparées par des virgules)</label>
            <input v-model="teacherForm.subjects" type="text" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent" placeholder="Mathématiques, Statistiques" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-medium text-slate">Volume horaire max / semaine</label>
            <input v-model="teacherForm.maxHoursWeek" type="number" min="1" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent" />
          </div>
        </template>

        <template v-else-if="activeTab === 'rooms'">
          <div>
            <label class="mb-1 block text-xs font-medium text-slate">Nom</label>
            <input v-model="roomForm.name" type="text" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent" placeholder="Salle 203" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-xs font-medium text-slate">Type</label>
              <select v-model="roomForm.type" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent">
                <option value="salle">Salle</option>
                <option value="amphi">Amphithéâtre</option>
                <option value="labo">Laboratoire</option>
              </select>
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate">Capacité</label>
              <input v-model="roomForm.capacity" type="number" min="1" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent" />
            </div>
          </div>
        </template>

        <template v-else-if="activeTab === 'groups'">
          <div>
            <label class="mb-1 block text-xs font-medium text-slate">Nom</label>
            <input v-model="groupForm.name" type="text" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent" placeholder="L3 Informatique" />
          </div>
          <div>
            <label class="mb-1 block text-xs font-medium text-slate">Effectif</label>
            <input v-model="groupForm.headcount" type="number" min="1" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent" />
          </div>
        </template>

        <template v-else-if="activeTab === 'courses'">
          <div>
            <label class="mb-1 block text-xs font-medium text-slate">Nom du cours</label>
            <input v-model="courseForm.name" type="text" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent" placeholder="Algorithmique avancée" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-xs font-medium text-slate">Enseignant</label>
              <select v-model="courseForm.teacherId" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent">
                <option v-for="t in store.teachers" :key="t.id" :value="t.id">{{ t.name }}</option>
              </select>
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate">Groupe</label>
              <select v-model="courseForm.groupId" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent">
                <option v-for="g in store.groups" :key="g.id" :value="g.id">{{ g.name }}</option>
              </select>
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="mb-1 block text-xs font-medium text-slate">Heures / semaine</label>
              <input v-model="courseForm.hoursPerWeek" type="number" min="1" max="12" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent" />
            </div>
            <div>
              <label class="mb-1 block text-xs font-medium text-slate">Type de salle requis</label>
              <select v-model="courseForm.roomType" class="w-full rounded-md border border-paper-line px-3 py-2 text-sm focus:border-accent">
                <option value="salle">Salle</option>
                <option value="amphi">Amphithéâtre</option>
                <option value="labo">Laboratoire</option>
              </select>
            </div>
          </div>
        </template>

        <p v-if="formError" class="text-xs text-danger">{{ formError }}</p>

        <div class="mt-4 flex justify-end gap-2">
          <button type="button" class="rounded-md border border-paper-line px-3.5 py-2 text-sm font-medium text-slate hover:bg-paper" @click="showModal = false">Annuler</button>
          <button type="submit" :disabled="submitting" class="rounded-md bg-accent px-3.5 py-2 text-sm font-medium text-white hover:bg-[#267566] disabled:opacity-60">
            {{ submitting ? 'Enregistrement…' : 'Enregistrer' }}
          </button>
        </div>
      </form>
    </Modal>
  </div>
</template>
