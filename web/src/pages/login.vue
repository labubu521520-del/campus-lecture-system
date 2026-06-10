<template>
  <div class="login-container">
    <div class="page-bg">
      <span class="circle circle-one"></span>
      <span class="circle circle-two"></span>
    </div>

    <el-card class="login-card" shadow="never">
      <div class="login-left">
        <div class="school-badge">Lecture Reservation</div>
        <h1>高校讲座预约管理系统</h1>
        <p>
          面向高校讲座活动管理，提供讲座发布、学生预约、预约记录查询及后台管理等功能。
        </p>

        <div class="feature-list">
          <div class="feature-item">
            <span></span>
            讲座信息统一发布
          </div>
          <div class="feature-item">
            <span></span>
            学生在线预约与取消
          </div>
          <div class="feature-item">
            <span></span>
            管理员后台维护与统计
          </div>
        </div>
      </div>

      <div class="login-right">
        <div class="form-header">
          <h2>账号登录</h2>
          <p>请选择身份后输入账号和密码</p>
        </div>

        <el-tabs v-model="role" stretch class="role-tabs">
          <el-tab-pane label="学生登录" name="student" />
          <el-tab-pane label="管理员登录" name="admin" />
        </el-tabs>

        <el-form :model="form" label-position="top" class="login-form">
          <el-form-item label="账号" class="form-item">
            <el-input
              v-model="form.username"
              placeholder="请输入账号"
              size="large"
              clearable
              @keyup.enter="onLogin"
            />
          </el-form-item>

          <el-form-item label="密码" class="form-item">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="请输入密码"
              show-password
              size="large"
              @keyup.enter="onLogin"
            />
          </el-form-item>

          <el-button
            type="primary"
            size="large"
            class="btn btn-primary"
            :loading="loading"
            @click="onLogin"
          >
            登录
          </el-button>

          <div class="assist-row">
            <button type="button" class="text-btn" @click="resetVisible = true">
              忘记密码？
            </button>
          </div>

          <div class="btn-row">
            <el-button size="large" class="btn btn-secondary" @click="goRegister">
              学生注册
            </el-button>

            <el-button
              size="large"
              class="btn btn-secondary"
              type="success"
              plain
              @click="goOrgApply"
            >
              机构申请
            </el-button>
          </div>

          <div class="hint">登录后系统将根据账号角色进入对应页面</div>
        </el-form>
      </div>
    </el-card>

    <!-- 重置密码弹窗 -->
    <el-dialog
      v-model="resetVisible"
      title="重置密码"
      width="430px"
      class="reset-dialog"
    >
      <div class="dialog-tip">
        请输入账号和注册手机号，验证通过后即可设置新密码。
      </div>

      <el-form :model="resetForm" label-width="90px">
        <el-form-item label="账号">
          <el-input
            v-model="resetForm.username"
            placeholder="请输入账号/学号"
            clearable
          />
        </el-form-item>

        <el-form-item label="手机号">
          <el-input
            v-model="resetForm.phone"
            placeholder="请输入注册手机号"
            clearable
          />
        </el-form-item>

        <el-form-item label="新密码">
          <el-input
            v-model="resetForm.newPassword"
            type="password"
            show-password
            placeholder="请输入新密码"
          />
        </el-form-item>

        <el-form-item label="确认密码">
          <el-input
            v-model="resetForm.confirmPassword"
            type="password"
            show-password
            placeholder="请再次输入新密码"
            @keyup.enter="onResetPassword"
          />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="closeResetDialog">取消</el-button>
        <el-button type="primary" :loading="resetLoading" @click="onResetPassword">
          确认重置
        </el-button>
      </template>
    </el-dialog>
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
const role = ref("student");

const form = reactive({
  username: "",
  password: ""
});

const resetVisible = ref(false);
const resetLoading = ref(false);

const resetForm = reactive({
  username: "",
  phone: "",
  newPassword: "",
  confirmPassword: ""
});

function goRegister() {
  router.push("/register");
}

function goOrgApply() {
  router.push("/org/apply");
}

function resetResetForm() {
  resetForm.username = "";
  resetForm.phone = "";
  resetForm.newPassword = "";
  resetForm.confirmPassword = "";
}

function closeResetDialog() {
  resetVisible.value = false;
  resetResetForm();
}

async function onLogin() {
  if (!form.username || !form.password) {
    ElMessage.warning("请输入账号和密码");
    return;
  }

  loading.value = true;
  try {
    const { data } = await http.post("/api/auth/login", {
      username: form.username,
      password: form.password
    });

    auth.setAuth(data.token, data.user);
    ElMessage.success("登录成功");

    if (data.user.role === "admin" || data.user.role === "org") {
      router.push("/admin/lectures");
    } else {
      router.push("/student/lectures");
    }
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "登录失败");
  } finally {
    loading.value = false;
  }
}

async function onResetPassword() {
  if (
    !resetForm.username ||
    !resetForm.phone ||
    !resetForm.newPassword ||
    !resetForm.confirmPassword
  ) {
    ElMessage.warning("请完整填写重置密码信息");
    return;
  }

  if (!/^1\d{10}$/.test(resetForm.phone)) {
    ElMessage.warning("手机号格式不正确");
    return;
  }

  if (resetForm.newPassword.length < 6) {
    ElMessage.warning("新密码至少6位");
    return;
  }

  if (resetForm.newPassword !== resetForm.confirmPassword) {
    ElMessage.warning("两次输入的新密码不一致");
    return;
  }

  resetLoading.value = true;

  try {
    const username = resetForm.username;

    await http.put("/api/auth/reset-password", {
      username: resetForm.username,
      phone: resetForm.phone,
      newPassword: resetForm.newPassword,
      confirmPassword: resetForm.confirmPassword
    });

    ElMessage.success("密码重置成功，请使用新密码登录");

    resetVisible.value = false;
    resetResetForm();

    form.username = username;
    form.password = "";
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "密码重置失败");
  } finally {
    resetLoading.value = false;
  }
}
</script>

<style scoped>
.login-container {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
  display: flex;
  justify-content: center;
  align-items: center;
  padding: 28px;
  background: #f4f7fb;
}

.page-bg {
  position: absolute;
  inset: 0;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.9), rgba(244, 247, 251, 0.95)),
    radial-gradient(circle at 18% 20%, rgba(55, 102, 180, 0.15), transparent 32%),
    radial-gradient(circle at 88% 76%, rgba(46, 139, 116, 0.14), transparent 30%);
}

.circle {
  position: absolute;
  border-radius: 999px;
  background: rgba(49, 94, 154, 0.08);
}

.circle-one {
  width: 260px;
  height: 260px;
  left: -80px;
  bottom: 60px;
}

.circle-two {
  width: 180px;
  height: 180px;
  right: 80px;
  top: 80px;
}

.login-card {
  position: relative;
  z-index: 1;
  width: 920px;
  min-height: 560px;
  border: 1px solid rgba(220, 226, 235, 0.9);
  border-radius: 18px;
  overflow: hidden;
  background: #ffffff;
}

:deep(.el-card__body) {
  height: 100%;
  padding: 0;
  display: grid;
  grid-template-columns: 1fr 430px;
}

.login-left {
  padding: 58px 54px;
  background: linear-gradient(145deg, #1f4e79, #2d6a8e);
  color: #fff;
}

.school-badge {
  display: inline-block;
  padding: 6px 14px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  border-radius: 999px;
  font-size: 13px;
  letter-spacing: 0.5px;
  margin-bottom: 42px;
  color: rgba(255, 255, 255, 0.92);
}

.login-left h1 {
  margin: 0;
  font-size: 32px;
  line-height: 1.35;
  font-weight: 700;
  letter-spacing: 1px;
}

.login-left p {
  width: 82%;
  margin: 20px 0 34px;
  font-size: 15px;
  line-height: 1.9;
  color: rgba(255, 255, 255, 0.82);
}

.feature-list {
  display: grid;
  gap: 14px;
  margin-top: 32px;
}

.feature-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.9);
}

.feature-item span {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #d9ecff;
}

.login-right {
  padding: 46px 44px 34px;
}

.form-header h2 {
  margin: 0 0 8px;
  font-size: 24px;
  color: #1f2d3d;
  font-weight: 700;
}

.form-header p {
  margin: 0 0 24px;
  font-size: 13px;
  color: #7a8699;
}

.role-tabs {
  margin-bottom: 16px;
}

.login-form {
  margin-top: 4px;
}

.form-item {
  margin-bottom: 16px;
}

:deep(.el-input__wrapper) {
  border-radius: 9px;
}

.btn {
  width: 100%;
  height: 44px;
  border-radius: 9px;
}

.btn-primary {
  margin-top: 4px;
  background: #245c91;
  border-color: #245c91;
}

.btn-primary:hover {
  background: #1f4e79;
  border-color: #1f4e79;
}

.assist-row {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.text-btn {
  padding: 0;
  border: none;
  background: transparent;
  color: #245c91;
  font-size: 13px;
  cursor: pointer;
}

.text-btn:hover {
  text-decoration: underline;
}

.btn-row {
  margin-top: 18px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.btn-secondary {
  margin-top: 0;
}

.hint {
  margin-top: 18px;
  text-align: center;
  font-size: 12px;
  color: #8a94a6;
}

.footer {
  margin-top: 26px;
  text-align: center;
  font-size: 12px;
  color: #a0a8b5;
}

.dialog-tip {
  margin-bottom: 18px;
  padding: 10px 12px;
  border-radius: 8px;
  background: #f5f7fa;
  color: #606266;
  font-size: 13px;
  line-height: 1.6;
}

@media (max-width: 900px) {
  .login-card {
    width: 96%;
  }

  :deep(.el-card__body) {
    grid-template-columns: 1fr;
  }

  .login-left {
    display: none;
  }

  .login-right {
    padding: 38px 30px 30px;
  }
}
</style>