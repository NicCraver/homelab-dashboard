import { defineConfig } from "vite-plus";

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: {
    // 这两个文件由 unplugin 在 dev/build 时自动生成，不应被格式化反复重写
    ignorePatterns: [
      "**/auto-imports.d.ts",
      "**/components.d.ts",
      ".claude/**",
      ".agents/**",
      ".autohand/**",
    ],
  },
  lint: {
    ignorePatterns: [
      "**/auto-imports.d.ts",
      "**/components.d.ts",
      ".claude/**",
      ".agents/**",
      ".autohand/**",
    ],
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    rules: { "vite-plus/prefer-vite-plus-imports": "error" },
    options: { typeAware: true, typeCheck: true },
    overrides: [
      {
        // vite-plus/test 在纯 pack 包（无 vite 插件）下会触发 vitest getCurrentSuite 上游 bug，
        // 故 utils 测试改用 vitest 直接导入，并在此豁免 prefer-vite-plus-imports 规则
        files: ["packages/utils/tests/**"],
        rules: { "vite-plus/prefer-vite-plus-imports": "off" },
      },
    ],
  },
  run: {
    cache: true,
  },
});
