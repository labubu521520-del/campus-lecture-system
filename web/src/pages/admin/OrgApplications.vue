<template>
  <el-card>
    <div style="display:flex; gap:12px; align-items:center; margin-bottom: 12px;">
      <el-select v-model="status" style="width: 160px;">
        <el-option label="全部状态" value="all" />
        <el-option label="待审核" value="pending" />
        <el-option label="已通过" value="approved" />
        <el-option label="已驳回" value="rejected" />
      </el-select>

      <el-input
        v-model="keyword"
        placeholder="搜索机构名 / 联系人 / 邮箱 / 电话"
        style="max-width: 320px;"
        clearable
      />

      <el-button type="primary" @click="loadData">刷新</el-button>

      <div style="margin-left:auto; color:#666;">共 {{ filteredRows.length }} 条</div>
    </div>

    <el-table :data="pagedRows" border style="width:100%">
      <el-table-column prop="id" label="ID" width="80" />
      <el-table-column prop="org_name" label="机构名称" min-width="180" />
      <el-table-column prop="department" label="所属部门" width="140">
        <template #default="{ row }">
          <span v-if="row.department">{{ row.department }}</span>
          <span v-else style="color:#999;">—</span>
        </template>
      </el-table-column>

      <el-table-column prop="contact_name" label="联系人" width="120" />
      <el-table-column prop="contact_phone" label="电话" width="140" />
      <el-table-column prop="contact_email" label="邮箱" min-width="180" />

      <el-table-column label="状态" width="120">
        <template #default="{ row }">
          <el-tag :type="statusTag(row.status)">
            {{ statusText(row.status) }}
          </el-tag>
        </template>
      </el-table-column>

      <el-table-column label="提交时间" width="180">
        <template #default="{ row }">
          {{ fmtZh(row.created_at) }}
        </template>
      </el-table-column>

      <el-table-column label="说明" min-width="220">
        <template #default="{ row }">
          <span v-if="row.description">{{ row.description }}</span>
          <span v-else style="color:#999;">—</span>
        </template>
      </el-table-column>

      <el-table-column label="操作" width="220" fixed="right">
        <template #default="{ row }">
          <el-button
            type="success"
            size="small"
            :disabled="row.status !== 'pending'"
            :loading="actingId === row.id && actingType === 'approve'"
            @click="approve(row.id)"
          >
            通过
          </el-button>

          <el-button
            type="danger"
            size="small"
            :disabled="row.status !== 'pending'"
            :loading="actingId === row.id && actingType === 'reject'"
            @click="reject(row.id)"
          >
            驳回
          </el-button>

          <el-button size="small" @click="openDetail(row)">详情</el-button>
        </template>
      </el-table-column>
    </el-table>

    <div style="display:flex; justify-content:flex-end; margin-top: 12px;">
      <el-pagination
        background
        layout="prev, pager, next, sizes"
        :page-size="pageSize"
        :page-sizes="[5,10,20,50]"
        :total="filteredRows.length"
        :current-page="page"
        @current-change="(p)=>{page=p}"
        @size-change="(s)=>{pageSize=s; page=1}"
      />
    </div>
  </el-card>

  <!-- 详情弹窗 -->
  <el-dialog v-model="detailVisible" title="申请详情" width="720px">
    <el-descriptions :column="2" border>
      <el-descriptions-item label="机构名称">{{ detail?.org_name || "—" }}</el-descriptions-item>
      <el-descriptions-item label="所属部门">{{ detail?.department || "—" }}</el-descriptions-item>
      <el-descriptions-item label="联系人">{{ detail?.contact_name || "—" }}</el-descriptions-item>
      <el-descriptions-item label="电话">{{ detail?.contact_phone || "—" }}</el-descriptions-item>
      <el-descriptions-item label="邮箱" :span="2">{{ detail?.contact_email || "—" }}</el-descriptions-item>
      <el-descriptions-item label="状态">{{ statusText(detail?.status) }}</el-descriptions-item>
      <el-descriptions-item label="提交时间">{{ fmtZh(detail?.created_at) }}</el-descriptions-item>
      <el-descriptions-item label="说明" :span="2">
        {{ detail?.description || "—" }}
      </el-descriptions-item>
    </el-descriptions>

    <template #footer>
      <el-button @click="detailVisible=false">关闭</el-button>
    </template>
  </el-dialog>

  <!-- 通过后账号密码弹窗 -->
  <el-dialog v-model="credVisible" title="机构账号已生成" width="520px">
    <el-alert
      title="请把账号和密码发给机构负责人（建议让对方首次登录后立即修改密码）"
      type="success"
      show-icon
      :closable="false"
      style="margin-bottom: 12px;"
    />
    <el-descriptions :column="1" border>
      <el-descriptions-item label="账号">
        <span style="font-weight:700;">{{ cred.account }}</span>
      </el-descriptions-item>
      <el-descriptions-item label="密码">
        <span style="font-weight:700;">{{ cred.password }}</span>
      </el-descriptions-item>
    </el-descriptions>

    <template #footer>
      <el-button @click="copyCred">复制账号密码</el-button>
      <el-button type="primary" @click="credVisible=false">知道了</el-button>
    </template>
  </el-dialog>
</template>

<script setup>
import { computed, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import http from "../../utils/http";

const rows = ref([]);
const status = ref("all");
const keyword = ref("");

const page = ref(1);
const pageSize = ref(10);

const actingId = ref(null);
const actingType = ref(null);

const detailVisible = ref(false);
const detail = ref(null);

const credVisible = ref(false);
const cred = ref({ account: "", password: "" });

function statusText(s) {
  if (s === "pending") return "待审核";
  if (s === "approved") return "已通过";
  if (s === "rejected") return "已驳回";
  return s || "—";
}
function statusTag(s) {
  if (s === "approved") return "success";
  if (s === "pending") return "warning";
  if (s === "rejected") return "danger";
  return "info";
}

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

const filteredRows = computed(() => {
  const k = String(keyword.value || "").trim().toLowerCase();
  return rows.value.filter((r) => {
    if (status.value !== "all" && r.status !== status.value) return false;
    if (!k) return true;

    const hay = [
      r.org_name,
      r.department,
      r.contact_name,
      r.contact_phone,
      r.contact_email
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return hay.includes(k);
  });
});

const pagedRows = computed(() => {
  const start = (page.value - 1) * pageSize.value;
  return filteredRows.value.slice(start, start + pageSize.value);
});

async function loadData() {
  try {
    const { data } = await http.get("/api/admin/org-applications");
    rows.value = data.data || [];
    page.value = 1;
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "加载失败（请确认你是admin并已登录）");
  }
}

function openDetail(row) {
  detail.value = row;
  detailVisible.value = true;
}

async function approve(id) {
  try {
    await ElMessageBox.confirm(
      "通过后会自动生成机构账号和随机密码，是否确认通过？",
      "确认通过",
      { type: "warning" }
    );

    actingId.value = id;
    actingType.value = "approve";

    const { data } = await http.post(`/api/admin/org-applications/${id}/approve`);

    ElMessage.success(data?.message || "已通过");

    // 弹出账号密码
    cred.value = { account: data?.account || "", password: data?.password || "" };
    credVisible.value = true;

    await loadData();
  } catch (e) {
    // 取消弹窗会走到这里，忽略
    if (e === "cancel" || e === "close") return;
    ElMessage.error(e?.response?.data?.message || "操作失败");
  } finally {
    actingId.value = null;
    actingType.value = null;
  }
}

async function reject(id) {
  try {
    await ElMessageBox.confirm("确定驳回该申请吗？驳回后状态会变为“已驳回”。", "确认驳回", {
      type: "warning"
    });

    actingId.value = id;
    actingType.value = "reject";

    const { data } = await http.post(`/api/admin/org-applications/${id}/reject`);
    ElMessage.success(data?.message || "已驳回");

    await loadData();
  } catch (e) {
    if (e === "cancel" || e === "close") return;
    ElMessage.error(e?.response?.data?.message || "操作失败");
  } finally {
    actingId.value = null;
    actingType.value = null;
  }
}

async function copyCred() {
  const text = `机构账号：${cred.value.account}\n机构密码：${cred.value.password}`;
  try {
    await navigator.clipboard.writeText(text);
    ElMessage.success("已复制到剪贴板");
  } catch {
    ElMessage.warning("复制失败，请手动复制");
  }
}

// 初次加载
loadData();
</script>