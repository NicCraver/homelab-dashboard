<script setup lang="ts">
import { Moon, Sun } from "@lucide/vue";
import { Button } from "@/components/ui/button";
import { useTheme } from "@/composables/useTheme";

const { theme, toggleTheme } = useTheme();
</script>

<template>
  <Button
    variant="ghost"
    size="icon"
    class="text-primary hover:bg-primary/10 hover:text-primary"
    aria-label="切换主题"
    @click="toggleTheme"
  >
    <Sun v-if="theme === 'dark'" class="size-[18px]" />
    <Moon v-else class="size-[18px]" />
  </Button>
</template>
