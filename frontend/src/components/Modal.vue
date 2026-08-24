<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
});
const emit = defineEmits(['close']);
</script>

<template>
  <Teleport to="body">
    <div class="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4" @click.self="emit('close')">
      <div class="w-full max-w-md rounded-lg border border-paper-line bg-white shadow-xl">
        <div class="flex items-start justify-between border-b border-paper-line px-5 py-4">
          <div>
            <h2 class="font-display text-lg font-semibold text-ink">{{ title }}</h2>
            <p v-if="subtitle" class="mt-0.5 text-xs text-slate">{{ subtitle }}</p>
          </div>
          <button
            type="button"
            class="rounded-md p-1 text-slate-light hover:bg-paper hover:text-ink"
            @click="emit('close')"
            aria-label="Fermer"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M6 6L18 18M6 18L18 6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>
          </button>
        </div>
        <div class="px-5 py-5">
          <slot />
        </div>
      </div>
    </div>
  </Teleport>
</template>
