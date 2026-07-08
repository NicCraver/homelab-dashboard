<script setup lang="ts">
import type { Component } from "vue";
import { CheckSquare, Copy, Home, LayoutGrid, MessageSquare } from "@lucide/vue";
import { RouterLink, useRoute } from "vue-router";

interface NavItem {
  to: string;
  label: string;
  icon: Component;
}

const route = useRoute();

const navItems: NavItem[] = [
  { to: "/", label: "概览", icon: Home },
  { to: "/todos", label: "待办池", icon: CheckSquare },
  { to: "/feedback", label: "反馈", icon: MessageSquare },
  { to: "/snippets", label: "复制", icon: Copy },
];

function isActive(path: string) {
  if (path === "/") {
    return route.path === "/";
  }
  return route.path.startsWith(path);
}
</script>

<template>
  <aside
    class="z-20 flex flex-col border-border bg-background md:sticky md:top-0 md:h-dvh md:border-r md:p-4 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:flex-row max-md:border-t max-md:px-3 max-md:py-2"
  >
    <div class="mb-6 flex items-center gap-2 px-2 max-md:hidden">
      <div
        class="grid size-6 place-items-center rounded-lg bg-primary/10 text-primary"
        aria-hidden="true"
      >
        <LayoutGrid class="size-3.5" />
      </div>
      <span class="text-sm font-semibold">小工具底座</span>
    </div>

    <nav
      class="flex flex-1 flex-col gap-0.5 max-md:w-full max-md:flex-row max-md:justify-around"
      aria-label="主导航"
    >
      <RouterLink
        v-for="item in navItems"
        :key="item.to"
        :to="item.to"
        class="flex min-h-11 items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground max-md:min-h-11 max-md:flex-col max-md:gap-1 max-md:px-1.5 max-md:py-2 max-md:text-[11px]"
        :class="{
          'bg-muted font-semibold text-foreground': isActive(item.to),
        }"
      >
        <component
          :is="item.icon"
          class="size-[18px] shrink-0"
          :class="isActive(item.to) ? 'text-primary' : 'text-muted-foreground'"
        />
        <span>{{ item.label }}</span>
      </RouterLink>
    </nav>
  </aside>
</template>
