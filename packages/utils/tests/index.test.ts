// 此处用 vitest 而非 vite-plus/test：后者在纯 pack 包（无 vite 插件）下会触发 vitest getCurrentSuite 上游 bug
import { expect, test } from "vitest";
import { fn } from "../src/index.ts";

test("fn", () => {
  expect(fn()).toBe("Hello, tsdown!");
});
