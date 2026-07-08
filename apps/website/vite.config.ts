import { fileURLToPath, URL } from "node:url";
import { defineConfig } from "vite-plus";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import VueDevTools from "vite-plugin-vue-devtools";
import AutoImport from "unplugin-auto-import/vite";
import Components from "unplugin-vue-components/vite";
import { CodeInspectorPlugin } from "code-inspector-plugin";

export default defineConfig(({ command, mode }) => ({
  plugins: [
    vue(),
    tailwindcss(),
    AutoImport({
      imports: ["vue", "vue-router", "pinia"],
      dts: "src/auto-imports.d.ts",
    }),
    Components({
      dirs: ["src/components"],
      dts: "src/components.d.ts",
    }),
    // 仅在 dev 模式启用（vitest 的 mode 为 "test"，build 的 command 为 "build"，二者均排除）
    ...(command === "serve" && mode !== "test"
      ? [
          VueDevTools(),
          // 按住组合键（mac: Shift+Cmd / win: Shift+Ctrl）点击页面元素，可在 IDE 打开对应源码
          CodeInspectorPlugin({ bundler: "vite" }),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:3000",
        changeOrigin: true,
      },
    },
  },
  test: {
    environment: "happy-dom",
  },
  build: {
    rollupOptions: {
      onwarn(warning, defaultHandler) {
        // @vueuse/core 上游产物的 pure 注解位置不被 Rolldown 识别，无功能影响，忽略以保持构建输出干净
        if (warning.code === "INVALID_ANNOTATION") return;
        defaultHandler(warning);
      },
    },
  },
}));
