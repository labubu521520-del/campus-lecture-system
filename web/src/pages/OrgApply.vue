<template>
  <div class="page">
    <el-card class="card" shadow="hover">
      <div class="title">机构入驻申请</div>
      <div class="sub">请填写真实信息，提交后等待管理员审核</div>

      <el-form
        ref="formRef"
        :model="form"
        :rules="rules"
        label-position="top"
        status-icon
      >
        <el-form-item label="机构名称" prop="org_name">
          <el-input v-model="form.org_name" placeholder="例如：计算机学院 / 广播台 / 教务处" clearable />
        </el-form-item>

        <el-form-item label="所属部门（可选）" prop="department">
          <el-input v-model="form.department" placeholder="例如：校团委 / 学工部 / 某某学院" clearable />
        </el-form-item>

        <el-form-item label="联系人" prop="contact_name">
          <el-input v-model="form.contact_name" placeholder="请输入联系人姓名" clearable />
        </el-form-item>

        <el-form-item label="联系电话" prop="contact_phone">
          <el-input v-model="form.contact_phone" placeholder="请输入手机号" clearable />
        </el-form-item>

        <el-form-item label="联系邮箱" prop="contact_email">
          <el-input v-model="form.contact_email" placeholder="请输入邮箱" clearable />
        </el-form-item>

        <el-form-item label="申请说明（可选）" prop="description">
          <el-input
            v-model="form.description"
            type="textarea"
            :rows="4"
            placeholder="简单说明：你们是谁、计划发布什么类型讲座、是否需要审核流程等"
          />
        </el-form-item>

        <div class="actions">
          <el-button @click="reset" :disabled="loading">重置</el-button>
          <el-button type="primary" :loading="loading" @click="submit">
            提交申请
          </el-button>
        </div>

        <div class="hint">
          已有账号？<el-link type="primary" @click="goLogin">去登录</el-link>
        </div>
      </el-form>
    </el-card>
  </div>
</template>

<script setup>
import { reactive, ref } from "vue";
import { useRouter } from "vue-router";
import { ElMessage } from "element-plus";
import http from "../utils/http";

const router = useRouter();
const loading = ref(false);
const formRef = ref(null);

const form = reactive({
  org_name: "",
  department: "",
  contact_name: "",
  contact_phone: "",
  contact_email: "",
  description: ""
});

function isEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v || "").trim());
}

function isCNPhone(v) {
  return /^1\d{10}$/.test(String(v || "").trim());
}

const rules = {
  org_name: [
    { required: true, message: "机构名称不能为空", trigger: "blur" },
    { min: 2, max: 50, message: "机构名称长度需在 2~50 字之间", trigger: "blur" }
  ],
  department: [{ max: 50, message: "所属部门最多 50 字", trigger: "blur" }],
  contact_name: [
    { required: true, message: "联系人不能为空", trigger: "blur" },
    { max: 50, message: "联系人最多 50 字", trigger: "blur" }
  ],
  contact_phone: [
    { required: true, message: "联系电话不能为空", trigger: "blur" },
    {
      validator: (_, v, cb) => {
        if (!isCNPhone(v)) return cb(new Error("手机号格式不正确（11位数字且以1开头）"));
        cb();
      },
      trigger: "blur"
    }
  ],
  contact_email: [
    { required: true, message: "联系邮箱不能为空", trigger: "blur" },
    {
      validator: (_, v, cb) => {
        if (!isEmail(v)) return cb(new Error("邮箱格式不正确"));
        cb();
      },
      trigger: "blur"
    }
  ],
  description: [{ max: 500, message: "申请说明最多 500 字", trigger: "blur" }]
};

function reset() {
  form.org_name = "";
  form.department = "";
  form.contact_name = "";
  form.contact_phone = "";
  form.contact_email = "";
  form.description = "";
  formRef.value?.clearValidate?.();
}

function goLogin() {
  router.push("/login");
}

async function submit() {
  try {
    await formRef.value.validate();
  } catch {
    ElMessage.warning("请按提示完善表单后再提交");
    return;
  }

  loading.value = true;
  try {
    const { data } = await http.post("/api/org/apply", {
      org_name: form.org_name.trim(),
      department: form.department ? form.department.trim() : null,
      contact_name: form.contact_name.trim(),
      contact_phone: form.contact_phone.trim(),
      contact_email: form.contact_email.trim(),
      description: form.description ? form.description.trim() : null
    });

    ElMessage.success(data?.message || "申请提交成功");
    reset();
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "提交失败，请稍后再试");
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.page {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f6f7fb;
  padding: 18px;
}
.card {
  width: 520px;
  border-radius: 12px;
}
.title {
  font-size: 20px;
  font-weight: 700;
  text-align: center;
  margin-bottom: 6px;
}
.sub {
  text-align: center;
  color: #777;
  font-size: 12px;
  margin-bottom: 14px;
}
.actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 8px;
}
.hint {
  margin-top: 12px;
  text-align: center;
  font-size: 12px;
  color: #888;
}
</style>