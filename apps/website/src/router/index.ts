import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "@/stores/auth";

let authInitPromise: Promise<void> | null = null;

function ensureAuthReady() {
  const auth = useAuthStore();
  if (!authInitPromise) {
    authInitPromise = auth.initialize();
  }
  return authInitPromise;
}

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: "/login",
      name: "login",
      component: () => import("@/pages/LoginView.vue"),
      meta: { public: true },
    },
    {
      path: "/auth/callback",
      name: "auth-callback",
      component: () => import("@/pages/AuthCallbackView.vue"),
      meta: { public: true },
    },
    {
      path: "/",
      component: () => import("@/layouts/AppShell.vue"),
      meta: { requiresAuth: true },
      children: [
        {
          path: "",
          name: "overview",
          component: () => import("@/pages/HomeView.vue"),
          meta: { title: "概览" },
        },
        {
          path: "todos",
          name: "todos",
          component: () => import("@/pages/TodosView.vue"),
          meta: { title: "待办池" },
        },
        {
          path: "feedback",
          name: "feedback",
          component: () => import("@/pages/FeedbackView.vue"),
          meta: { title: "反馈收集" },
        },
        {
          path: "snippets",
          name: "snippets",
          component: () => import("@/pages/SnippetsView.vue"),
          meta: { title: "快捷复制" },
        },
      ],
    },
  ],
});

router.beforeEach(async (to) => {
  await ensureAuthReady();
  const auth = useAuthStore();

  if (to.meta.public) {
    if (to.name === "login" && auth.isLoggedIn) {
      return { path: "/" };
    }
    return true;
  }

  if (to.matched.some((record) => record.meta.requiresAuth) && !auth.isLoggedIn) {
    return { path: "/login", query: { redirect: to.fullPath } };
  }

  return true;
});

export default router;
