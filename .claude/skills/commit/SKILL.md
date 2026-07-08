---
name: commit
description: 分析代码变更并生成 conventional commit 格式的提交信息（中文描述），不自动提交
disable-model-invocation: true
argument-hint: [提交信息提示，可选]
allowed-tools: Bash(git status *) Bash(git diff *) Bash(git log *)
---

分析当前代码变更，生成符合项目规范的提交信息。只输出信息，不执行 git add 或 git commit。

## 提交格式

```
type(scope): 中文描述
```

### type 类型

- `feat` — 新功能
- `fix` — 修复 bug
- `style` — 样式调整，无逻辑变更
- `refactor` — 重构，无功能变更
- `docs` — 文档变更
- `chore` — 构建/工具/配置变更
- `perf` — 性能优化

### scope 规则

从变更文件路径或功能模块中提取，例如 `okr`、`week-work`、`share`、`content` 等。

## 执行步骤

1. 运行 `git status` 查看当前状态
2. 运行 `git diff` 和 `git diff --cached` 查看变更内容
3. 运行 `git log --oneline -5` 参考最近的提交风格
4. 分析变更，确定合适的 type 和 scope
5. 如果提供了 $ARGUMENTS，将其作为提交信息的参考
6. 直接输出建议的提交信息，不执行任何 git add 或 git commit 操作
