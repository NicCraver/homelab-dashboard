import { expect, test } from "vite-plus/test";
import { mount } from "@vue/test-utils";
import { SharedCard } from "@repo/ui";

test("SharedCard 渲染传入的标题与插槽内容", () => {
  const wrapper = mount(SharedCard, {
    props: { title: "测试标题" },
    slots: { default: "示例内容" },
  });
  expect(wrapper.text()).toContain("测试标题");
  expect(wrapper.text()).toContain("示例内容");
});

test("SharedCard 未传标题时使用默认值", () => {
  const wrapper = mount(SharedCard);
  expect(wrapper.text()).toContain("共享组件");
});
