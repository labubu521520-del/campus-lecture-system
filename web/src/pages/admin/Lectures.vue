<template>
  <el-card>
    <div style="display:flex; gap:12px; align-items:center; margin-bottom: 12px;">
      <el-input v-model="keyword" placeholder="搜索标题/主讲人" style="max-width: 260px;" clearable />
      <el-select v-model="status" style="width: 160px;">
        <el-option label="全部状态" value="all" />
        <el-option label="草稿" value="draft" />
        <el-option label="已发布" value="published" />
        <el-option label="已关闭" value="closed" />
      </el-select>

      <el-button type="primary" @click="loadData">查询</el-button>
      <el-button @click="reset">重置</el-button>

      <div style="margin-left:auto; display:flex; gap:10px;">
        <el-button type="success" @click="openCreate">新增讲座</el-button>
      </div>
    </div>

    <el-table :data="rows" border style="width:100%">
      <el-table-column prop="id" label="ID" width="70" />
      <el-table-column prop="title" label="讲座标题" min-width="220" />
      <el-table-column prop="speaker" label="主讲人" width="120" />
      <el-table-column prop="location" label="地点" width="130" />

      <!-- ✅ 新增：发布机构 -->
      <el-table-column prop="organizer" label="发布机构" width="160">
        <template #default="{ row }">
          <span v-if="row.organizer">{{ row.organizer }}</span>
          <span v-else style="color:#999;">—</span>
        </template>
      </el-table-column>

      <el-table-column label="时间" min-width="240">
        <template #default="{ row }">
          {{ fmtZh(row.start_time) }} ~ {{ fmtZh(row.end_time) }}
        </template>
      </el-table-column>

      <el-table-column label="状态" width="110">
        <template #default="{ row }">
          <el-tag :type="statusTag(row.status)">
            {{ statusText(row.status) }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="名额" width="110">
        <template #default="{ row }">
          {{ row.reserved_count }} / {{ row.capacity }}
        </template>
      </el-table-column>

      <!-- ✅ 类别：显示名称，不再显示 ID -->
      <el-table-column label="类别" width="140">
        <template #default="{ row }">
          <span v-if="row.category_name">{{ row.category_name }}</span>
          <span v-else style="color:#999;">未设置</span>
        </template>
      </el-table-column>

      <el-table-column label="操作" width="320" fixed="right">
        <template #default="{ row }">
          <el-button size="small" @click="openEdit(row.id)">编辑</el-button>

          <el-button
            v-if="row.status !== 'published'"
            type="primary"
            size="small"
            @click="changeStatus(row.id, 'published')"
          >
            发布
          </el-button>

          <el-button
            v-if="row.status !== 'closed'"
            type="warning"
            size="small"
            @click="changeStatus(row.id, 'closed')"
          >
            关闭
          </el-button>

          <el-button
            v-if="row.status !== 'draft'"
            size="small"
            @click="changeStatus(row.id, 'draft')"
          >
            草稿
          </el-button>

          <el-button type="info" size="small" @click="openReservations(row.id)">
            预约名单
          </el-button>
        </template>
      </el-table-column>
    </el-table>

    <div style="display:flex; justify-content:flex-end; margin-top: 12px;">
      <el-pagination
        background
        layout="prev, pager, next, sizes"
        :page-size="pageSize"
        :page-sizes="[5,10,20,50]"
        :total="total"
        :current-page="page"
        @current-change="(p)=>{page=p; loadData()}"
        @size-change="(s)=>{pageSize=s; page=1; loadData()}"
      />
    </div>
  </el-card>

  <!-- 新增/编辑弹窗 -->
  <el-dialog
    v-model="formVisible"
    :title="formMode==='create' ? '新增讲座' : '编辑讲座'"
    width="700px"
  >
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-width="90px"
      status-icon
    >
      <el-form-item label="标题" prop="title">
        <el-input v-model="form.title" />
      </el-form-item>

      <el-form-item label="主讲人" prop="speaker">
        <el-input v-model="form.speaker" />
      </el-form-item>

      <el-form-item label="地点" prop="location">
        <el-input v-model="form.location" />
      </el-form-item>

      <!-- ✅ 新增：发布机构 -->
      <el-form-item label="发布机构" prop="organizer">
        <el-input v-model="form.organizer" placeholder="例如：学校教务处 / 广播台 / 计算机学院" />
      </el-form-item>

      <el-form-item label="开始时间" prop="start_time">
        <el-date-picker
          v-model="form.start_time"
          type="datetime"
          format="YYYY年MM月DD日 HH:mm"
          value-format="YYYY-MM-DD HH:mm"
          placeholder="请选择开始时间"
          style="width: 100%;"
          @change="onTimeChanged"
        />
      </el-form-item>

      <el-form-item label="结束时间" prop="end_time">
        <el-date-picker
          v-model="form.end_time"
          type="datetime"
          format="YYYY年MM月DD日 HH:mm"
          value-format="YYYY-MM-DD HH:mm"
          placeholder="请选择结束时间"
          style="width: 100%;"
          @change="onTimeChanged"
        />
      </el-form-item>

      <el-form-item label="截止时间" prop="signup_deadline">
        <el-date-picker
          v-model="form.signup_deadline"
          type="datetime"
          format="YYYY年MM月DD日 HH:mm"
          value-format="YYYY-MM-DD HH:mm"
          placeholder="请选择报名截止时间"
          style="width: 100%;"
          @change="onTimeChanged"
        />
        <div style="color:#999; font-size:12px; margin-top:6px;">
          规则：截止时间必须早于开始时间；结束时间必须晚于开始时间。
        </div>
      </el-form-item>

      <el-form-item label="容量" prop="capacity">
        <el-input-number v-model="form.capacity" :min="0" :step="1" />
        <span style="margin-left: 10px; color:#999; font-size:12px;">
          容量必须为整数且 ≥ 0
        </span>
      </el-form-item>

      <!-- ✅ 类别：用下拉选择显示中文名称 -->
      <el-form-item label="类别" prop="category_id">
        <el-select v-model="form.category_id" placeholder="请选择类别" style="width: 100%;">
          <el-option
            v-for="c in categories"
            :key="c.id"
            :label="c.name"
            :value="c.id"
          />
        </el-select>
        <div style="color:#999; font-size:12px; margin-top:6px;">
        </div>
      </el-form-item>

      <el-form-item label="描述" prop="description">
        <el-input v-model="form.description" type="textarea" :rows="3" />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="formVisible=false">取消</el-button>
      <el-button type="primary" :loading="saving" @click="submitForm">保存</el-button>
    </template>
  </el-dialog>

  <!-- 预约名单弹窗（签到） -->
  <el-dialog v-model="resVisible" title="预约名单" width="860px">
    <el-table :data="resRows" border style="width:100%">
      <el-table-column prop="user_id" label="用户ID" width="90" />
      <el-table-column prop="username" label="账号" width="140" />
      <el-table-column prop="name" label="姓名" width="140" />
      <el-table-column prop="phone" label="电话" width="140" />

      <el-table-column label="状态" width="120">
        <template #default="{ row }">
          <el-tag :type="resTag(row.reservation_status)">
            {{ row.reservation_status }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="预约时间" min-width="200">
        <template #default="{ row }">
          {{ fmtZh(row.reserved_at) }}
        </template>
      </el-table-column>

      <el-table-column label="操作" width="140" fixed="right">
        <template #default="{ row }">
          <el-button
            v-if="row.reservation_status === 'reserved'"
            type="success"
            size="small"
            :loading="checking && checkingUserId === row.user_id"
            @click="checkInUser(row.user_id)"
          >
            签到
          </el-button>
          <span v-else style="color:#999;">—</span>
        </template>
      </el-table-column>
    </el-table>

    <template #footer>
      <el-button @click="resVisible=false">关闭</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { reactive, ref, nextTick, onMounted } from "vue";
import { ElMessage } from "element-plus";
import http from "../../utils/http";

const keyword = ref("");
const status = ref("all");
const page = ref(1);
const pageSize = ref(10);

const total = ref(0);
const rows = ref([]);

/** ✅ 类别列表：你有两种方式拿到
 * 方式A（推荐）：后端提供 /api/admin/categories 返回 [{id,name}]
 * 方式B（临时）：前端写死（毕设也能接受）
 * 你先用方式B，后面再补接口。
 */
const categories = ref([
  { id: 3, name: "创新创业" },
  { id: 4, name: "心理健康" },
  { id: 5, name: "校园文化" },
  { id: 6, name: "学术讲座" },
  { id: 7, name: "就业指导" }
]);
// 展示用中文时间
function fmtZh(v) {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) {
    const s = String(v);
    const m = s.match(/^(\d{4})-(\d{2})-(\d{2})\s+(\d{2}):(\d{2})/);
    if (m) return `${m[1]}年${m[2]}月${m[3]}日 ${m[4]}:${m[5]}`;
    return s;
  }
  const Y = d.getFullYear();
  const M = String(d.getMonth() + 1).padStart(2, "0");
  const D = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${Y}年${M}月${D}日 ${hh}:${mm}`;
}

function statusText(s) {
  return s === "draft" ? "草稿" : s === "published" ? "已发布" : s === "closed" ? "已关闭" : s;
}
function statusTag(s) {
  if (s === "published") return "success";
  if (s === "draft") return "info";
  if (s === "closed") return "warning";
  return "";
}

async function loadData() {
  try {
    const { data } = await http.get("/api/admin/lectures", {
      params: { keyword: keyword.value, status: status.value, page: page.value, pageSize: pageSize.value }
    });
    total.value = data.total;
    rows.value = data.data || [];
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "加载失败");
  }
}

function reset() {
  keyword.value = "";
  status.value = "all";
  page.value = 1;
  pageSize.value = 10;
  loadData();
}

/** ------- 新增/编辑表单 ------- */
const formVisible = ref(false);
const formMode = ref("create");
const saving = ref(false);
const formRef = ref(null);

const form = reactive({
  id: null,
  title: "",
  speaker: "",
  location: "",
  organizer: "",
  start_time: "",
  end_time: "",
  signup_deadline: "",
  capacity: 0,
  category_id: 3,
  description: ""
});

function resetForm() {
  form.id = null;
  form.title = "";
  form.speaker = "";
  form.location = "";
  form.organizer = "";
  form.start_time = "";
  form.end_time = "";
  form.signup_deadline = "";
  form.capacity = 0;
  form.category_id = categories.value[0]?.id || 3;
  form.description = "";
}

function openCreate() {
  formMode.value = "create";
  resetForm();
  formVisible.value = true;
  nextTick(() => formRef.value?.clearValidate?.());
}

async function openEdit(id) {
  try {
    formMode.value = "edit";
    resetForm();

    const { data } = await http.get(`/api/admin/lectures/${id}`);
    const l = data.data;

    form.id = l.id;
    form.title = l.title || "";
    form.speaker = l.speaker || "";
    form.location = l.location || "";
    form.organizer = l.organizer || "";

    form.start_time = normalizeToMinute(l.start_time);
    form.end_time = normalizeToMinute(l.end_time);
    form.signup_deadline = normalizeToMinute(l.signup_deadline);

    form.capacity = Number(l.capacity || 0);
    form.category_id = l.category_id || (categories.value[0]?.id || 1);
    form.description = l.description || "";

    formVisible.value = true;
    nextTick(() => formRef.value?.clearValidate?.());
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "加载详情失败");
  }
}

function normalizeToMinute(v) {
  if (!v) return "";
  const s = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}:\d{2}$/.test(s)) return s.slice(0, 16);
  if (/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}$/.test(s)) return s;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return s;
  const Y = d.getFullYear();
  const M = String(d.getMonth() + 1).padStart(2, "0");
  const D = String(d.getDate()).padStart(2, "0");
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${Y}-${M}-${D} ${hh}:${mm}`;
}

function toMs(v) {
  if (!v) return NaN;
  const s = String(v).trim();
  if (!/^\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2}$/.test(s)) return NaN;
  const [dp, tp] = s.split(" ");
  const [Y, M, D] = dp.split("-").map(Number);
  const [hh, mm] = tp.split(":").map(Number);
  return new Date(Y, M - 1, D, hh, mm, 0).getTime();
}

const rules = {
  title: [{ required: true, message: "请输入讲座标题", trigger: "blur" }],
  speaker: [{ required: true, message: "请输入主讲人", trigger: "blur" }],
  location: [{ required: true, message: "请输入地点", trigger: "blur" }],
  organizer: [{ required: true, message: "请输入发布机构（例如：广播台/学院/教务处）", trigger: "blur" }],
  category_id: [{ required: true, message: "请选择类别", trigger: "change" }],
  start_time: [{ required: true, message: "请选择开始时间", trigger: "change" }, { validator: validateTimeLogic, trigger: "change" }],
  end_time: [{ required: true, message: "请选择结束时间", trigger: "change" }, { validator: validateTimeLogic, trigger: "change" }],
  signup_deadline: [{ required: true, message: "请选择报名截止时间", trigger: "change" }, { validator: validateTimeLogic, trigger: "change" }],
  capacity: [
    { required: true, message: "请输入容量", trigger: "blur" },
    {
      validator: (_, value, cb) => {
        const n = Number(value);
        if (!Number.isFinite(n)) return cb(new Error("容量必须是数字"));
        if (!Number.isInteger(n)) return cb(new Error("容量必须是整数"));
        if (n < 0) return cb(new Error("容量不能小于 0"));
        cb();
      },
      trigger: "blur"
    }
  ]
};

function validateTimeLogic(_, __, cb) {
  const startMs = toMs(form.start_time);
  const endMs = toMs(form.end_time);
  const ddlMs = toMs(form.signup_deadline);

  if (form.start_time && Number.isNaN(startMs)) return cb(new Error("开始时间格式不正确，请重新选择"));
  if (form.end_time && Number.isNaN(endMs)) return cb(new Error("结束时间格式不正确，请重新选择"));
  if (form.signup_deadline && Number.isNaN(ddlMs)) return cb(new Error("截止时间格式不正确，请重新选择"));

  if (form.start_time && form.signup_deadline && !(ddlMs < startMs)) {
    return cb(new Error("报名截止时间必须早于开始时间（不能晚于或等于开始时间）"));
  }
  if (form.start_time && form.end_time && !(startMs < endMs)) {
    return cb(new Error("结束时间必须晚于开始时间（不能早于或等于开始时间）"));
  }
  cb();
}

function onTimeChanged() {
  formRef.value?.validateField?.(["start_time", "end_time", "signup_deadline"]);
}

async function submitForm() {
  try {
    await formRef.value.validate();
  } catch {
    ElMessage.warning("请按提示修正表单错误后再保存");
    return;
  }

  saving.value = true;
  try {
    const payload = {
      title: form.title,
      speaker: form.speaker,
      location: form.location,
      organizer: form.organizer,
      start_time: form.start_time,
      end_time: form.end_time,
      signup_deadline: form.signup_deadline,
      capacity: form.capacity,
      category_id: form.category_id,
      description: form.description
    };

    if (formMode.value === "create") {
      await http.post("/api/admin/lectures", { ...payload, status: "draft" });
      ElMessage.success("新增成功");
    } else {
      await http.put(`/api/admin/lectures/${form.id}`, payload);
      ElMessage.success("保存成功");
    }

    formVisible.value = false;
    await loadData();
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "保存失败，请检查输入");
  } finally {
    saving.value = false;
  }
}

/** 状态切换 */
async function changeStatus(id, s) {
  try {
    await http.patch(`/api/admin/lectures/${id}/status`, { status: s });
    ElMessage.success("状态已更新");
    await loadData();
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "更新失败");
  }
}

/** 预约名单 + 签到 */
const resVisible = ref(false);
const resRows = ref([]);
const currentLectureId = ref(null);
const checking = ref(false);
const checkingUserId = ref(null);

function resTag(s) {
  if (s === "attended") return "success";
  if (s === "reserved") return "warning";
  if (s === "canceled") return "info";
  if (s === "no_show") return "danger";
  return "";
}

async function refreshReservations() {
  if (!currentLectureId.value) return;
  const { data } = await http.get(`/api/admin/lectures/${currentLectureId.value}/reservations`);
  resRows.value = data.data || [];
}

async function openReservations(id) {
  try {
    currentLectureId.value = id;
    await refreshReservations();
    resVisible.value = true;
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "加载预约名单失败");
  }
}

async function checkInUser(userId) {
  try {
    if (!currentLectureId.value) return;

    checking.value = true;
    checkingUserId.value = userId;

    await http.post(`/api/admin/lectures/${currentLectureId.value}/checkin`, { user_id: userId });

    ElMessage.success("签到成功");
    await refreshReservations();
    await loadData();
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "签到失败");
  } finally {
    checking.value = false;
    checkingUserId.value = null;
  }
}

onMounted(() => {
  loadData();
});
</script>