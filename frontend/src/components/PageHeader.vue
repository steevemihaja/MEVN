<script setup>
defineProps({
  eyebrow: { type: String, default: '' },
  title: { type: String, required: true },
  subtitle: { type: String, default: '' },
});
</script>

<template>
  <header class="flex flex-wrap items-end justify-between gap-4 border-b border-paper-line bg-white px-8 py-6">
    <div>
      <p v-if="eyebrow" class="font-mono text-[11px] uppercase tracking-[0.16em] text-accent">{{ eyebrow }}</p>
      <h1 class="mt-1 font-display text-[26px] font-semibold leading-tight text-ink">{{ title }}</h1>
      <p v-if="subtitle" class="mt-1 text-sm text-slate">{{ subtitle }}</p>
    </div>
    <div class="flex items-center gap-2">
      <slot name="actions" />
    </div>
  </header>
</template>
