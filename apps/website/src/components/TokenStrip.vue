<script setup lang="ts">
const tokens = [
  { name: "background", class: "bg-background border border-border" },
  { name: "surface", class: "bg-card border border-border" },
  { name: "foreground", class: "bg-foreground" },
  { name: "muted", class: "bg-muted-foreground" },
  { name: "accent", class: "bg-primary" },
  { name: "accent-secondary", class: "bg-chart-2" },
  { name: "border", class: "bg-border" },
] as const;
</script>

<template>
  <div class="mt-8 border-t border-border pt-4">
    <p class="mb-3 w-full text-[13px] text-muted-foreground">设计令牌（DESIGN.md · Notion）</p>
    <div class="flex flex-wrap items-center gap-4">
      <span
        v-for="token in tokens"
        :key="token.name"
        class="inline-flex items-center gap-2 font-mono text-xs text-muted-foreground"
      >
        <i class="block size-3.5 rounded-sm" :class="token.class" aria-hidden="true" />
        {{ token.name }}
      </span>
    </div>
  </div>
</template>
