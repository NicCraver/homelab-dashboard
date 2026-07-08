<script setup lang="ts">
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { getGithubLoginUrl } from "@/lib/request";

function loginWithGithub() {
  window.location.href = getGithubLoginUrl();
}
</script>

<template>
  <div class="flex min-h-dvh flex-col items-center justify-center p-6">
    <div class="w-full max-w-sm">
      <h1 class="mb-6 text-center text-[clamp(28px,4vw,40px)] font-bold leading-tight">登录</h1>
      <Card>
        <CardHeader>
          <CardTitle>GitHub 授权登录</CardTitle>
          <CardDescription>使用 GitHub 账号登录，首次登录将自动创建用户。</CardDescription>
        </CardHeader>
        <CardContent>
          <Button class="w-full" @click="loginWithGithub">使用 GitHub 登录</Button>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
