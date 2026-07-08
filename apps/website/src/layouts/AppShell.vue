<script setup lang="ts">
import AppSidebar from "@/components/AppSidebar.vue";
import AppTopbar from "@/components/AppTopbar.vue";
</script>

<template>
  <div class="grid min-h-dvh md:grid-cols-[240px_1fr] max-md:grid-cols-1 max-md:pb-[72px]">
    <AppSidebar />
    <div class="flex min-w-0 flex-col bg-background">
      <AppTopbar />
      <main class="flex-1 p-8 max-md:p-6">
        <div class="mx-auto max-w-[960px]">
          <RouterView />
        </div>
      </main>
    </div>
  </div>
</template>
