<script setup lang="ts">
import { useRouter } from "vue-router";
import ModuleIndexRow from "@/components/ModuleIndexRow.vue";
import TokenStrip from "@/components/TokenStrip.vue";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { useAuthStore } from "@/stores/auth";
import { useCounterStore } from "@/stores/counter";
import { SharedCard } from "@repo/ui";

const counter = useCounterStore();
const auth = useAuthStore();
const router = useRouter();
const note = ref("AutoImport 已启用");

async function handleLogout() {
  await auth.logout();
  await router.push("/login");
}
</script>

<template>
  <div>
    <header class="mb-8">
      <h1 class="text-[clamp(28px,4vw,40px)] font-bold leading-tight">小工具底座</h1>
      <p class="mt-2 max-w-[52ch] text-base leading-normal text-muted-foreground">
        Vue + Vite+ 应用壳，配色与排版遵循 DESIGN.md（Notion 风格）。下方三个模块即将上线。
      </p>
    </header>

    <ul class="overflow-hidden rounded-lg border border-border">
      <ModuleIndexRow to="/todos" title="待办项目池" description="按项目分组，支持完成态与删除" />
      <ModuleIndexRow
        to="/feedback"
        title="反馈收集"
        description="带校验的表单，提交后写入本地列表"
      />
      <ModuleIndexRow
        to="/snippets"
        title="快捷复制"
        description="邮箱、命令、配置片段一键写入剪贴板"
      />
    </ul>

    <TokenStrip />

    <section class="mt-12">
      <Separator class="mb-8" />
      <h2 class="mb-6 text-lg font-bold">开发演示区</h2>
      <div class="flex flex-col gap-6">
        <Card>
          <CardHeader>
            <CardTitle>当前用户</CardTitle>
            <CardDescription>GitHub OAuth 登录后的用户信息。</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
            <template v-if="auth.user">
              <img
                v-if="auth.user.avatarUrl"
                :src="auth.user.avatarUrl"
                :alt="auth.user.name ?? auth.user.email"
                class="size-16 rounded-full"
              />
              <div class="flex-1 text-center sm:text-left">
                <p class="font-semibold">{{ auth.user.name ?? auth.user.email }}</p>
                <p class="text-sm text-muted-foreground">{{ auth.user.email }}</p>
              </div>
              <Button variant="outline" @click="handleLogout">退出登录</Button>
            </template>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pinia 计数器</CardTitle>
            <CardDescription>点击按钮递增，双倍值同步更新。</CardDescription>
          </CardHeader>
          <CardContent class="flex flex-col items-center gap-4">
            <p class="text-2xl font-semibold tabular-nums">
              count: {{ counter.count }} / double: {{ counter.double }}
            </p>
            <Button @click="counter.increment">递增</Button>
            <p class="text-sm text-muted-foreground">{{ note }}</p>
          </CardContent>
        </Card>

        <SharedCard title="跨包共享组件">
          本组件来自 <code>packages/ui</code>，演示 monorepo 包共享与 HMR。
        </SharedCard>
      </div>
    </section>
  </div>
</template>
