<template>
  <div class="lecture-page">
    <div class="page-header">
      <div>
        <h2>讲座预约</h2>
        <p>查看已发布讲座，选择感兴趣的讲座进行预约</p>
      </div>

      <div class="count-box">
        <span>当前讲座</span>
        <strong>{{ total }}</strong>
      </div>
    </div>

    <el-card class="filter-card" shadow="never">
      <div class="filter-row">
        <el-input
          v-model="keyword"
          placeholder="搜索讲座标题 / 主讲人"
          class="search-input"
          clearable
          @keyup.enter="loadAll"
        />

        <el-button type="primary" @click="loadAll">搜索</el-button>
        <el-button @click="reset">重置</el-button>
      </div>
    </el-card>

    <div v-if="rows.length" class="lecture-grid">
      <el-card
        v-for="row in rows"
        :key="row.id"
        class="lecture-card"
        shadow="hover"
      >
        <div class="card-top">
          <el-tag size="small" effect="plain">
            {{ row.category_name || "未分类" }}
          </el-tag>

          <el-tag
            v-if="isReserved(row.id)"
            type="success"
            size="small"
          >
            已预约
          </el-tag>
        </div>

        <h3 class="lecture-title">{{ row.title }}</h3>

        <div class="lecture-info">
          <div class="info-item">
            <span class="label">主讲人</span>
            <span>{{ row.speaker || "—" }}</span>
          </div>

          <div class="info-item">
            <span class="label">地点</span>
            <span>{{ row.location || "—" }}</span>
          </div>

          <div class="info-item">
            <span class="label">发布机构</span>
            <span>{{ row.organizer || "—" }}</span>
          </div>

          <div class="info-item">
            <span class="label">讲座时间</span>
            <span>{{ fmtZh(row.start_time) }} 至 {{ fmtZh(row.end_time) }}</span>
          </div>

          <div class="info-item">
            <span class="label">报名截止</span>
            <span>{{ fmtZh(row.signup_deadline) }}</span>
          </div>
        </div>

        <div class="card-bottom">
          <div class="quota">
            <span>预约人数</span>
            <strong>{{ row.reserved_count }} / {{ row.capacity }}</strong>
          </div>

          <el-button
            v-if="!isReserved(row.id)"
            type="primary"
            :disabled="row.status !== 'published'"
            @click="reserve(row.id)"
          >
            预约讲座
          </el-button>

          <el-button
            v-else
            type="danger"
            plain
            @click="cancel(row.id)"
          >
            取消预约
          </el-button>
        </div>
      </el-card>
    </div>

    <el-empty
      v-else
      description="暂无可预约讲座"
      class="empty-box"
    />

    <div class="pagination-wrap">
      <el-pagination
        background
        layout="prev, pager, next, sizes"
        :page-size="pageSize"
        :page-sizes="[5, 10, 20, 50]"
        :total="total"
        :current-page="page"
        @current-change="handlePageChange"
        @size-change="handleSizeChange"
      />
    </div>
  </div>
</template>

<script setup>
import { ref } from "vue";
import { ElMessage } from "element-plus";
import http from "../../utils/http";

const keyword = ref("");
const page = ref(1);
const pageSize = ref(10);

const total = ref(0);
const rows = ref([]);

const myReservedSet = ref(new Set());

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

function isReserved(lectureId) {
  return myReservedSet.value.has(lectureId);
}

async function loadLectures() {
  const { data } = await http.get("/api/lectures", {
    params: {
      keyword: keyword.value,
      page: page.value,
      pageSize: pageSize.value,
      status: "published"
    }
  });

  total.value = data.total;
  rows.value = data.data || [];
}

async function loadMyReservations() {
  const { data } = await http.get("/api/me/reservations");

  const set = new Set();

  for (const r of data.data || []) {
    if (r.reservation_status === "reserved") {
      set.add(r.lecture_id);
    }
  }

  myReservedSet.value = set;
}

async function loadAll() {
  try {
    await Promise.all([loadLectures(), loadMyReservations()]);
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "加载失败");
  }
}

async function reserve(lectureId) {
  try {
    await http.post(`/api/lectures/${lectureId}/reserve`);
    ElMessage.success("预约成功");
    await loadAll();
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "预约失败");
  }
}

async function cancel(lectureId) {
  try {
    await http.post(`/api/lectures/${lectureId}/cancel`);
    ElMessage.success("已取消预约");
    await loadAll();
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "取消失败");
  }
}

function reset() {
  keyword.value = "";
  page.value = 1;
  pageSize.value = 10;
  loadAll();
}

function handlePageChange(p) {
  page.value = p;
  loadAll();
}

function handleSizeChange(s) {
  pageSize.value = s;
  page.value = 1;
  loadAll();
}

loadAll();
</script>

<style scoped>
.lecture-page {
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

.count-box {
  min-width: 110px;
  padding: 12px 18px;
  border-radius: 12px;
  background: #f3f7fb;
  text-align: center;
  border: 1px solid #e5ecf5;
}

.count-box span {
  display: block;
  font-size: 12px;
  color: #7a8699;
  margin-bottom: 4px;
}

.count-box strong {
  font-size: 24px;
  color: #245c91;
}

.filter-card {
  border-radius: 14px;
  margin-bottom: 18px;
  border: 1px solid #e5ecf5;
}

.filter-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.search-input {
  max-width: 360px;
}

.lecture-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
  gap: 18px;
}

.lecture-card {
  border-radius: 16px;
  border: 1px solid #e6edf5;
  transition: all 0.2s ease;
}

.lecture-card:hover {
  transform: translateY(-2px);
}

.card-top {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 14px;
}

.lecture-title {
  min-height: 56px;
  margin: 0 0 16px;
  font-size: 18px;
  line-height: 1.55;
  color: #1f2d3d;
  font-weight: 700;
}

.lecture-info {
  display: grid;
  gap: 10px;
  padding: 14px 0;
  border-top: 1px solid #edf1f6;
  border-bottom: 1px solid #edf1f6;
}

.info-item {
  display: grid;
  grid-template-columns: 76px 1fr;
  gap: 8px;
  font-size: 14px;
  line-height: 1.6;
}

.label {
  color: #8a94a6;
}

.info-item span:last-child {
  color: #303133;
}

.card-bottom {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 16px;
}

.quota span {
  display: block;
  font-size: 12px;
  color: #8a94a6;
  margin-bottom: 4px;
}

.quota strong {
  font-size: 18px;
  color: #245c91;
}

.pagination-wrap {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}

.empty-box {
  padding: 60px 0;
  border-radius: 14px;
  background: #fff;
}

:deep(.el-button--primary) {
  background: #245c91;
  border-color: #245c91;
}

:deep(.el-button--primary:hover) {
  background: #1f4e79;
  border-color: #1f4e79;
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

  .search-input {
    max-width: 100%;
    width: 100%;
  }

  .lecture-grid {
    grid-template-columns: 1fr;
  }

  .card-bottom {
    align-items: flex-start;
    flex-direction: column;
    gap: 12px;
  }

  .card-bottom .el-button {
    width: 100%;
  }
}
</style>