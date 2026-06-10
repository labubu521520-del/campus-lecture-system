import { createRouter, createWebHistory } from "vue-router";
import { useAuthStore } from "../stores/auth";

import Login from "../pages/login.vue";
import Register from "../pages/Register.vue";
import OrgApply from "../pages/OrgApply.vue";

import StudentLayout from "../layouts/StudentLayout.vue";
import AdminLayout from "../layouts/AdminLayout.vue";

import StudentLectures from "../pages/student/Lectures.vue";
import StudentMyReservations from "../pages/student/MyReservations.vue";

import AdminLectures from "../pages/admin/Lectures.vue";
import AdminStats from "../pages/admin/Stats.vue";
import AdminOrgApplications from "../pages/admin/OrgApplications.vue";

const routes = [
    { path: "/", redirect: "/login" },

    { path: "/login", component: Login },
    { path: "/register", component: Register },

    // 机构申请（游客可访问）
    { path: "/org/apply", component: OrgApply },

    // 学生端
    {
        path: "/student",
        component: StudentLayout,
        children: [
            { path: "", redirect: "/student/lectures" },
            { path: "lectures", component: StudentLectures },
            { path: "me", component: StudentMyReservations }
        ]
    },

    // 管理端（admin + org 共用）
    {
        path: "/admin",
        component: AdminLayout,
        children: [
            { path: "", redirect: "/admin/lectures" },
            { path: "lectures", component: AdminLectures },
            { path: "stats", component: AdminStats },
            { path: "org-applications", component: AdminOrgApplications } // admin 专用
        ]
    },

    { path: "/:pathMatch(.*)*", redirect: "/login" }
];

const router = createRouter({
    history: createWebHistory(),
    routes
});

router.beforeEach((to) => {
    const auth = useAuthStore();
    const role = auth.user?.role;

    // 已登录访问 login/register：按角色跳转
    if (to.path === "/login" || to.path === "/register") {
        if (auth.token) {
            if (role === "admin" || role === "org") return "/admin/lectures";
            return "/student/lectures";
        }
        return true;
    }

    // /org/apply 允许游客访问
    if (to.path === "/org/apply") return true;

    // 受保护页面必须登录
    if (to.path.startsWith("/student") || to.path.startsWith("/admin")) {
        if (!auth.token) return "/login";
    }

    // 学生端：只允许 student
    if (to.path.startsWith("/student")) {
        if (role !== "student") return "/admin/lectures";
    }

    // 管理端：允许 admin / org
    if (to.path.startsWith("/admin")) {
        if (role !== "admin" && role !== "org") return "/student/lectures";
    }

    // 机构申请审核页：只允许 admin
    if (to.path === "/admin/org-applications") {
        if (role !== "admin") return "/admin/lectures";
    }

    return true;
});

export default router;