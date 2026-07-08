<script setup lang="ts">
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuthStore } from "@/stores/auth";

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();

const message = ref("正在完成登录...");
const failed = ref(false);

onMounted(async () => {
  const error = route.query.error;

  if (typeof error === "string") {
    message.value = `登录失败：${error}`;
    failed.value = true;
    return;
  }

  const ticket = route.query.ticket;

  if (typeof ticket !== "string") {
    message.value = "登录失败：缺少授权凭证";
    failed.value = true;
    return;
  }

  try {
    await auth.exchangeGithubTicket(ticket);
    await router.replace("/");
  } catch (err) {
    message.value = err instanceof Error ? err.message : "登录失败";
    failed.value = true;
  }
});
</script>

<template>
  <div class="flex min-h-dvh items-center justify-center p-6">
    <Card class="w-full max-w-md">
      <CardContent class="flex flex-col items-center gap-4 pt-6 text-center">
        <p class="text-muted-foreground">{{ message }}</p>
        <Button v-if="failed" as-child variant="secondary">
          <RouterLink to="/login">返回登录</RouterLink>
        </Button>
      </CardContent>
    </Card>
  </div>
</template>
