<template>
  <div class="reservation-page">
    <div class="page-header">
      <div>
        <h2>我的预约</h2>
        <p>查看个人讲座预约记录，并可对未开始的讲座进行取消操作</p>
      </div>

      <div class="summary-card">
        <span>当前记录</span>
        <strong>{{ filteredRows.length }}</strong>
      </div>
    </div>

    <el-card class="filter-card" shadow="never">
      <div class="filter-row">
        <el-select
          v-model="filterStatus"
          placeholder="筛选状态"
          class="status-select"
        >
          <el-option label="全部" value="all" />
          <el-option label="已预约" value="reserved" />
          <el-option label="已签到" value="attended" />
          <el-option label="已取消" value="canceled" />
          <el-option label="缺勤" value="no_show" />
        </el-select>

        <el-button type="primary" @click="loadData">刷新</el-button>

        <div class="filter-tip">
          可根据预约状态快速查看个人讲座记录
        </div>
      </div>
    </el-card>

    <el-card class="table-card" shadow="never">
      <el-table
        :data="filteredRows"
        border
        style="width: 100%"
        empty-text="暂无预约记录"
      >
        <el-table-column prop="title" label="讲座标题" min-width="220" />

        <el-table-column prop="speaker" label="主讲人" width="120" />

        <el-table-column prop="location" label="地点" width="140" />

        <el-table-column label="讲座时间" min-width="240">
          <template #default="{ row }">
            <div class="time-text">
              {{ fmt(row.start_time) }} 至 {{ fmt(row.end_time) }}
            </div>
          </template>
        </el-table-column>

        <el-table-column label="状态" width="120" align="center">
          <template #default="{ row }">
            <el-tag :type="tagType(row.reservation_status)">
              {{ statusText(row.reservation_status) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="预约时间" width="180">
          <template #default="{ row }">
            {{ fmt(row.reserved_at) }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="140" fixed="right" align="center">
          <template #default="{ row }">
            <el-button
              v-if="row.reservation_status === 'reserved'"
              type="danger"
              size="small"
              plain
              @click="cancel(row.lecture_id)"
            >
              取消预约
            </el-button>

            <span v-else class="no-action">—</span>
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { computed, ref } from "vue";
import { ElMessage, ElMessageBox } from "element-plus";
import http from "../../utils/http";

const rows = ref([]);
const filterStatus = ref("all");

function fmt(v) {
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
  const map = {
    reserved: "已预约",
    attended: "已签到",
    canceled: "已取消",
    no_show: "缺勤"
  };
  return map[s] || s;
}

function tagType(s) {
  if (s === "reserved") return "warning";
  if (s === "attended") return "success";
  if (s === "canceled") return "info";
  if (s === "no_show") return "danger";
  return "";
}

const filteredRows = computed(() => {
  if (filterStatus.value === "all") return rows.value;
  return rows.value.filter((r) => r.reservation_status === filterStatus.value);
});

async function loadData() {
  try {
    const { data } = await http.get("/api/me/reservations");
    rows.value = data.data || [];
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "加载失败");
  }
}

async function cancel(lectureId) {
  try {
    await ElMessageBox.confirm("确定取消该讲座预约吗？", "提示", {
      type: "warning",
      confirmButtonText: "确定",
      cancelButtonText: "取消"
    });

    await http.post(`/api/lectures/${lectureId}/cancel`);
    ElMessage.success("已取消预约");
    await loadData();
  } catch (e) {
    if (e === "cancel" || e?.message?.includes("cancel")) return;
    ElMessage.error(e?.response?.data?.message || "取消失败");
  }
}

loadData();
</script>

<style scoped>
.reservation-page {
  padding: 4px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 18px;
}

.page-header h2 {
  margin: 0;
  font-size: 24px;
  color: #1f2d3d;
  font-weight: 700;
}

.page-header p {
  margin: 8px 0 0;
  color: #7a8699;
  font-size: 14px;
}

.summary-card {
  min-width: 110px;
  padding: 12px 18px;
  border-radius: 12px;
  background: #f3f7fb;
  text-align: center;
  border: 1px solid #e5ecf5;
}

.summary-card span {
  display: block;
  font-size: 12px;
  color: #7a8699;
  margin-bottom: 4px;
}

.summary-card strong {
  font-size: 24px;
  color: #245c91;
}

.filter-card,
.table-card {
  border-radius: 14px;
  border: 1px solid #e5ecf5;
}

.filter-card {
  margin-bottom: 18px;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.status-select {
  width: 180px;
}

.filter-tip {
  margin-left: auto;
  color: #8a94a6;
  font-size: 13px;
}

.time-text {
  line-height: 1.6;
  color: #303133;
}

.no-action {
  color: #a8abb2;
}

:deep(.el-button--primary) {
  background: #245c91;
  border-color: #245c91;
}

:deep(.el-button--primary:hover) {
  background: #1f4e79;
  border-color: #1f4e79;
}

:deep(.el-table th.el-table__cell) {
  background: #f6f8fb;
  color: #303133;
  font-weight: 600;
}

:deep(.el-table) {
  border-radius: 10px;
  overflow: hidden;
}

@media (max-width: 760px) {
  .page-header {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }

  .filter-row {
    flex-wrap: wrap;
  }

  .status-select {
    width: 100%;
  }

  .filter-tip {
    width: 100%;
    margin-left: 0;
  }
}
</style>