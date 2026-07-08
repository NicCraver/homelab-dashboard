# @repo/ui

monorepo 内部共享 UI 组件包（源码直出，由消费方编译 `.vue`）。

## 用法

在 `apps/website` 中：

```vue
<script setup lang="ts">
import { SharedCard } from "@repo/ui";
</script>

<template>
  <SharedCard title="示例">内容</SharedCard>
</template>
```

> 组件使用 Tailwind CSS 类（含 shadcn 主题变量），消费方需已接入 Tailwind。
