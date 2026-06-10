<template>
  <el-card>
    <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom: 12px;">
      <div style="font-size: 16px; font-weight: 700;">数据统计</div>
      <el-button type="primary" :loading="loading" @click="loadAll">刷新数据</el-button>
    </div>

    <!-- 第一行：热门指数（柱状图） -->
    <el-card shadow="never" style="margin-bottom: 12px;">
      <div style="font-weight: 600; margin-bottom: 8px;">热门指数（Top10，按有效预约人数）</div>
      <div ref="hotRef" style="height: 360px;"></div>
    </el-card>

    <!-- 第二行：每场讲座出勤率（表格，更简约） -->
    <el-card shadow="never" style="margin-bottom: 12px;">
      <div style="font-weight: 600; margin-bottom: 8px;">每场讲座出勤率（最近 50 场）</div>

      <el-table :data="attendanceRows" border style="width: 100%">
        <el-table-column prop="id" label="ID" width="70" />
        <el-table-column prop="title" label="讲座标题" min-width="220" />
        <el-table-column label="时间" min-width="220">
          <template #default="{ row }">
            {{ fmt(row.start_time) }} ~ {{ fmt(row.end_time) }}
          </template>
        </el-table-column>

        <el-table-column label="已预约" width="110">
          <template #default="{ row }">
            {{ row.booked_count }}
          </template>
        </el-table-column>

        <el-table-column label="已出勤" width="110">
          <template #default="{ row }">
            {{ row.attended_count }}
          </template>
        </el-table-column>

        <el-table-column label="出勤率" width="220">
          <template #default="{ row }">
            <div style="display:flex; align-items:center; gap:10px;">
              <el-progress :percentage="Number(row.attendance_rate || 0)" :stroke-width="10" />
              <span style="width:52px; text-align:right;">
                {{ Number(row.attendance_rate || 0) }}%
              </span>
            </div>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 第三行：类别占比（保持不变：饼图） -->
    <el-card shadow="never">
      <div style="font-weight: 600; margin-bottom: 8px;">类别占比</div>
      <div ref="catRef" style="height: 320px;"></div>
    </el-card>
  </el-card>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref } from "vue";
import { ElMessage } from "element-plus";
import * as echarts from "echarts";
import http from "../../utils/http";

const loading = ref(false);

const hotRef = ref(null);
const catRef = ref(null);

const attendanceRows = ref([]);

let hotChart = null;
let catChart = null;

function fmt(v) {
  if (!v) return "";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  return d.toLocaleString();
}

function ensureCharts() {
  if (hotRef.value && !hotChart) hotChart = echarts.init(hotRef.value);
  if (catRef.value && !catChart) catChart = echarts.init(catRef.value);
}

function renderHot(list) {
  const titles = list.map((x) => x.title);
  const counts = list.map((x) => Number(x.booking_count || 0));

  hotChart.setOption({
    tooltip: { trigger: "axis" },
    grid: { left: 40, right: 20, top: 30, bottom: 80 },
    xAxis: { type: "category", data: titles, axisLabel: { rotate: 30 } },
    yAxis: { type: "value" },
    series: [{ type: "bar", data: counts }]
  });
}

function renderCategory(list) {
  const data = list.map((x) => ({
    name: x.category,
    value: Number(x.lecture_count || 0)
  }));

  catChart.setOption({
    tooltip: { trigger: "item" },
    series: [{ type: "pie", radius: "70%", data }]
  });
}

async function loadAll() {
  loading.value = true;
  try {
    const hot = await http.get("/api/admin/stats/hot-lectures");
    const attendance = await http.get("/api/admin/stats/attendance-by-lecture");
    const cat = await http.get("/api/admin/stats/category");

    attendanceRows.value = attendance.data || [];

    ensureCharts();
    renderHot(hot.data || []);
    renderCategory(cat.data || []);
  } catch (e) {
    ElMessage.error(e?.response?.data?.message || "加载统计数据失败");
  } finally {
    loading.value = false;
  }
}

function onResize() {
  hotChart?.resize();
  catChart?.resize();
}

onMounted(() => {
  ensureCharts();
  loadAll();
  window.addEventListener("resize", onResize);
});

onBeforeUnmount(() => {
  window.removeEventListener("resize", onResize);
  hotChart?.dispose();
  catChart?.dispose();
});
</script>