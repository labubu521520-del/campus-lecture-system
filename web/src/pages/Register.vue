<template>
  <div class="login-container">
    <el-card class="login-card" shadow="hover">
      <div class="title">学生注册</div>
      <div class="subtitle">Lecture Reservation System</div>

      <el-form :model="form" label-position="top" class="login-form">
        <el-form-item label="学号">
          <el-input
            v-model="form.username"
            placeholder="请输入学号"
            size="large"
            clearable
          />
        </el-form-item>

        <el-form-item label="班级">
          <el-input
            v-model="form.class_name"
            placeholder="例如：计科2025-1班"
            size="large"
            clearable
          />
        </el-form-item>

        <el-form-item label="手机号">
          <el-input
            v-model="form.phone"
            placeholder="请输入手机号"
            size="large"
            clearable
          />
        </el-form-item>

        <el-form-item label="密码">
          <el-input
            v-model="form.password"
            type="password"
            show-password
            placeholder="请输入密码（至少6位）"
            size="large"
          />
        </el-form-item>

        <el-form-item label="确认密码">
          <el-input
            v-model="form.confirmPassword"
            type="password"
            show-password
            placeholder="请再次输入密码"
            size="large"
          />
        </el-form-item>

        <el-button
          type="primary"
          size="large"
          style="width:100%; margin-top:10px"
          :loading="loading"
          @click="onRegister"
        >
          注册
        </el-button>

        <el-button
          size="large"
          style="width:100%; margin-top:10px"
          @click="goLogin"
        >
          返回登录
        </el-button>

        <div class="hint">
          注册成功后将自动进入学生端。
        </div>
      </el-form>

      <div class="footer">?高校讲座预约系统</div>
    </el-card>
  </div>
</template>

<script setup>
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import http from "../utils/http";
import { useAuthStore } from "../stores/auth";

const router = useRouter();
const auth = useAuthStore();

const loading = ref(false);

const form = reactive({
  username: "",
  class_name: "",
  phone: "",
  password: "",
  confirmPassword: ""
});

function goLogin() {
  router.push("/login");
}

async function onRegister() {
  if (!form.username) {
    ElMessage.warning("请输入学号");
    return;
  }

  if (!form.class_name) {
    ElMessage.warning("请输入班级");
    return;
  }

  if (!form.phone) {
    ElMessage.warning("请输入手机号");
    return;
  }

  if (!/^1\d{10}$/.test(form.phone)) {
    ElMessage.warning("手机号格式不正确");
    return;
  }

  if (!form.password || form.password.length < 6) {
    ElMessage.warning("密码至少6位");
    return;
  }

  if (form.password !== form.confirmPassword) {
    ElMessage.warning("两次密码不一致");
    return;
  }

  loading.value = true;

  try {
    const { data } = await http.post("/api/auth/register", {
      username: form.username,
      password: form.password,
      class_name: form.class_name,
      phone: form.phone
    });

    auth.setAuth(data.token, data.user);

    ElMessage.success("注册成功");

    router.push("/student/lectures");
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "注册失败");
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-container {
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #4e73df, #1cc88a);
}

.login-card {
  width: 420px;
  padding: 20px 30px 28px 30px;
  border-radius: 12px;
}

.title {
  font-size: 22px;
  font-weight: 700;
  text-align: center;
  margin-bottom: 4px;
}

.subtitle {
  text-align: center;
  font-size: 13px;
  color: #888;
  margin-bottom: 18px;
}

.login-form {
  margin-top: 10px;
}

.hint {
  margin-top: 10px;
  text-align: center;
  font-size: 12px;
  color: #777;
}

.footer {
  text-align: center;
  margin-top: 18px;
  font-size: 12px;
  color: #aaa;
}
</style>