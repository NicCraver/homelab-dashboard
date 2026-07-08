<script setup lang="ts">
interface Props {
  title?: string;
}

withDefaults(defineProps<Props>(), {
  title: "共享组件",
});
</script>

<template>
  <div class="rounded-lg border bg-card p-4 text-card-foreground shadow-sm">
    <p class="text-sm text-muted-foreground">来自 packages/ui</p>
    <p class="text-lg font-semibold">{{ title }}</p>
    <slot />
  </div>
</template>
