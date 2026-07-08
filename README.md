# Vue Monorepo Template

基于 [Vite+](https://viteplus.dev/) 工具链的 Vue 3 monorepo 模板，预置 Tailwind CSS v4 与 [shadcn-vue](https://www.shadcn-vue.com/)。

## 技术栈

- **工具链**: [Vite+](https://viteplus.dev/)（`vp` CLI）— 统一 dev / build / test / lint / fmt
- **框架**: Vue 3 + TypeScript + Vue Router + Pinia
- **样式**: Tailwind CSS v4 + shadcn-vue（基于 reka-ui）
- **开发体验**: Vue DevTools、code-inspector-plugin（按住组合键点击页面元素直达源码）、unplugin 自动导入
- **测试**: Vitest + @vue/test-utils（happy-dom）
- **HTTP**: ofetch

## 目录结构

```
├── apps/
│   └── website/        # Vue 应用
├── packages/
│   ├── ui/             # 共享 UI 组件包（@repo/ui，源码直出）
│   └── utils/          # 共享工具函数
└── vite.config.ts      # Vite+ 工作区配置（lint / fmt / staged / run）
```

## 快速开始

```bash
vp install       # 安装依赖
vp run dev       # 启动 website 开发服务器
```

## 常用命令

```bash
vp run ready        # 检查全部就绪：check + test + build
vp check            # 格式化、lint、类型检查（--fix 自动修复）
vp run -r test      # 运行所有包的测试
vp run -r build     # 构建所有包
vp run dev          # 启动开发服务器
```

## 添加 shadcn-vue 组件

```bash
npx shadcn-vue@latest add <component> --cwd apps/website
# 例如: npx shadcn-vue@latest add dialog
```

## 环境变量

复制 `apps/website/.env.example` 为 `apps/website/.env.local` 并按需修改。客户端可见的变量需以 `VITE_` 前缀。
