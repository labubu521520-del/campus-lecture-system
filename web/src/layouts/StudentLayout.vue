<template>
  <el-container style="height: 100vh;">
    <el-aside width="200px" style="border-right: 1px solid #eee;">
      <el-menu router default-active="/student/lectures">
        <el-menu-item index="/student/lectures">讲座列表</el-menu-item>
        <el-menu-item index="/student/me">我的预约</el-menu-item>
      </el-menu>
    </el-aside>

    <el-container>
      <el-header style="display:flex; align-items:center; justify-content:space-between;">
        <div>学生端</div>
        <div>
          <span style="margin-right: 12px;">{{ auth.user?.username }}</span>
          <el-button size="small" @click="logout">退出</el-button>
        </div>
      </el-header>
      <el-main><router-view /></el-main>
    </el-container>
  </el-container>
</template>

<script setup>
import { useAuthStore } from "../stores/auth";
import { useRouter } from "vue-router";

const auth = useAuthStore();
const router = useRouter();

function logout() {
  auth.logout();
  router.push("/login");
}
</script>