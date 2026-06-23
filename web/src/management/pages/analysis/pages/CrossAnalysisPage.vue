<template>
  <div class="cross-analysis-page">
    <div class="filter-bar">
      <el-input
        v-model="bizType"
        placeholder="请输入业务类型"
        clearable
        style="width: 200px; margin-right: 12px"
      />
      <el-input
        v-model="bizId"
        placeholder="请输入业务ID（可选）"
        clearable
        style="width: 220px; margin-right: 12px"
      />
      <el-button type="primary" @click="onQuery">查询</el-button>
    </div>
    <div v-if="data.length" class="table-wrapper">
      <el-table :data="data" border style="width: 100%">
        <el-table-column prop="bizType" label="业务类型" min-width="120" />
        <el-table-column prop="bizId" label="业务ID" min-width="120" />
        <el-table-column prop="surveyCount" label="问卷数" min-width="100" />
        <el-table-column prop="responseCount" label="回收数" min-width="100" />
        <el-table-column label="业务数据" min-width="200">
          <template #default="{ row }">
            <pre class="biz-data">{{ JSON.stringify(row.bizData, null, 2) }}</pre>
          </template>
        </el-table-column>
      </el-table>
    </div>
    <div v-else class="empty-wrapper">
      <EmptyIndex :data="noDataConfig" />
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import 'element-plus/theme-chalk/src/message.scss'
import { getCrossAnalysisList } from '@/management/api/analysis'
import EmptyIndex from '@/management/components/EmptyIndex.vue'
import { noDataConfig } from '@/management/config/analysisConfig'

const bizType = ref('')
const bizId = ref('')
const data = ref([])

const onQuery = async () => {
  if (!bizType.value) {
    ElMessage.warning('请输入业务类型')
    return
  }
  try {
    const res = await getCrossAnalysisList({
      bizType: bizType.value,
      bizId: bizId.value
    })
    if (res.code === 200) {
      data.value = res?.data || []
    } else {
      ElMessage.error(res?.errmsg || '查询失败')
    }
  } catch (error) {
    ElMessage.error(error?.message || '查询失败，请重试')
  }
}
</script>

<style lang="scss" scoped>
.cross-analysis-page {
  height: 100%;
  background: #fff;
  padding: 24px;
  overflow-y: auto;

  .filter-bar {
    display: flex;
    align-items: center;
    margin-bottom: 24px;
  }

  .table-wrapper {
    .biz-data {
      margin: 0;
      font-size: 12px;
      color: #666;
      white-space: pre-wrap;
      word-break: break-all;
    }
  }

  .empty-wrapper {
    padding-top: 80px;
  }
}
</style>
