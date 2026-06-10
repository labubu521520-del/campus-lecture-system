<template>
  <el-container style="height: 100vh;">
    <el-aside width="220px" style="border-right: 1px solid #eee;">
      <el-menu router :default-active="activePath">
        <el-menu-item index="/admin/lectures">讲座管理</el-menu-item>

        <!-- ✅ 统计一般只给 admin（不想限制就删掉 v-if） -->
        <el-menu-item v-if="isAdmin" index="/admin/stats">数据统计</el-menu-item>

        <!-- ✅ 机构申请审核：只给 admin 显示 -->
        <el-menu-item v-if="isAdmin" index="/admin/org-applications">机构申请审核</el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header style="display:flex; align-items:center; justify-content:space-between;">
        <div>{{ headerText }}</div>
        <div>
          <span style="margin-right: 12px;">{{ auth.user?.username }}</span>
          <el-button size="small" @click="logout">退出</el-button>
        </div>
      </el-header>

      <el-main>
        <router-view />
      </el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { computed } from "vue";
import { useRoute, useRouter } from "vue-router";
import { useAuthStore } from "../stores/auth";

const auth = useAuthStore();
const router = useRouter();
const route = useRoute();

const activePath = computed(() => route.path);

const isAdmin = computed(() => auth.user?.role === "admin");
const isOrg = computed(() => auth.user?.role === "org");

const headerText = computed(() => {
  if (isAdmin.value) return "管理端";
  if (isOrg.value) return "机构端";
  return "管理端";
});

function logout() {
  auth.logout();
  router.push("/login");
}
</script>