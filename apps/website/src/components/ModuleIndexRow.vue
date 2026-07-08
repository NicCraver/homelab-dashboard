<script setup lang="ts">
import { ChevronRight } from "@lucide/vue";
import { RouterLink } from "vue-router";

defineProps<{
  to: string;
  title: string;
  description: string;
}>();
</script>

<template>
  <li class="border-t border-border first:border-t-0">
    <RouterLink
      :to="to"
      class="flex min-h-11 w-full items-center justify-between gap-4 bg-background px-4 py-4 text-left transition-colors hover:bg-muted"
    >
      <span class="min-w-0">
        <span class="mb-0.5 block text-[15px] font-semibold">{{ title }}</span>
        <span class="block text-[13px] leading-snug text-muted-foreground">{{ description }}</span>
      </span>
      <ChevronRight class="size-[18px] shrink-0 text-primary" aria-hidden="true" />
    </RouterLink>
  </li>
</template>
