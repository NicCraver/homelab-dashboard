<script setup lang="ts">
import { RouterLink } from "vue-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

defineProps<{
  title: string;
  description?: string;
}>();
</script>

<template>
  <Card>
    <CardHeader>
      <div class="flex flex-wrap items-center gap-2">
        <CardTitle>{{ title }}</CardTitle>
        <Badge variant="outline">开发中</Badge>
      </div>
      <CardDescription v-if="description">{{ description }}</CardDescription>
    </CardHeader>
    <CardContent class="flex flex-col items-start gap-4">
      <p class="text-sm text-muted-foreground">功能开发中，敬请期待。</p>
      <Button as-child variant="secondary">
        <RouterLink to="/">返回概览</RouterLink>
      </Button>
    </CardContent>
  </Card>
</template>
