<!--VITE PLUS START-->

# Using Vite+, the Unified Toolchain for the Web

This project is using Vite+, a unified toolchain built on top of Vite, Rolldown, Vitest, tsdown, Oxlint, Oxfmt, and Vite Task. Vite+ wraps runtime management, package management, and frontend tooling in a single global CLI called `vp`. Vite+ is distinct from Vite, and it invokes Vite through `vp dev` and `vp build`. Run `vp help` to print a list of commands and `vp <command> --help` for information about a specific command.

Docs are local at `node_modules/vite-plus/docs` or online at https://viteplus.dev/guide/.

## Review Checklist

- [ ] Run `vp install` after pulling remote changes and before getting started.
- [ ] Run `vp check` and `vp test` to format, lint, type check and test changes.
- [ ] Check if there are `vite.config.ts` tasks or `package.json` scripts necessary for validation, run via `vp run <script>`.
- [ ] If setup, runtime, or package-manager behavior looks wrong, run `vp env doctor` and include its output when asking for help.

<!--VITE PLUS END-->

## 单文件行数上限（500 行）

单个源文件**不得超过 500 行**（含空行与注释）。新建或修改代码时遵守此上限；若文件已超限，顺手拆分，不要继续堆叠逻辑。

### 适用范围

- 应用与包内源码：`apps/**`、`packages/**`
- 常见扩展名：`.ts`、`.tsx`、`.vue`、`.js`、`.mjs`、`.css`
- **排除**：自动生成文件（`drizzle/meta/*`、`auto-imports.d.ts`、`components.d.ts`）、锁文件、构建产物

### 超出时如何拆分

按职责拆，而不是机械按行数切：

| 文件类型      | 拆分方向                                            |
| ------------- | --------------------------------------------------- |
| Vue 页面/布局 | 子组件、composables、`*.types.ts`                   |
| 路由模块      | `*.routes.ts` + `*.service.ts` + `*.repo.ts`        |
| Store         | actions / getters 抽到 composable 或 `*.helpers.ts` |
| 样式          | 组件级样式、设计令牌、工具类分离                    |
| 工具库        | 按领域拆成多个小模块 + `index.ts` 再导出            |

### Agent 行为

- 写新功能前估算行数；预计超限则先设计文件结构再实现
- 编辑已接近 500 行的文件时，优先提取而非追加大块代码
- 不为此规则拆分**仅用于演示/原型**的独立 HTML（如根目录 `原型.html`），除非用户明确要求
