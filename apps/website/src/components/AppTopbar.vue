<script setup lang="ts">
import { useRoute, useRouter } from "vue-router";
import { Button } from "@/components/ui/button";
import ThemeToggle from "@/components/ThemeToggle.vue";
import { useAuthStore } from "@/stores/auth";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const pageTitle = computed(() => (route.meta.title as string) ?? "概览");

async function handleLogout() {
  await auth.logout();
  await router.push("/login");
}
</script>

<template>
  <header
    class="sticky top-0 z-10 flex h-12 items-center justify-between border-b border-border bg-background px-6 max-md:px-4"
  >
    <span class="text-sm font-semibold">{{ pageTitle }}</span>
    <div class="flex items-center gap-2">
      <template v-if="auth.user">
        <img
          v-if="auth.user.avatarUrl"
          :src="auth.user.avatarUrl"
          :alt="auth.user.name ?? auth.user.email"
          class="size-7 rounded-full"
        />
        <Button
          variant="ghost"
          size="sm"
          class="hidden text-muted-foreground sm:inline-flex"
          @click="handleLogout"
        >
          退出
        </Button>
      </template>
      <ThemeToggle />
    </div>
  </header>
</template>
