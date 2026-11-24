<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { User } from '@element-plus/icons-vue'
import { userApi } from '@/api'
import { useUserStore } from '@/stores/user'
import { exportToExcel, type ExportColumn } from '@/utils/export'
import type { UserItem, PageData } from '@/types/api'

const userStore = useUserStore()
const loading = ref(false)
const list = ref<UserItem[]>([])
const total = ref(0)
const keyword = ref('')
const status = ref('')

const query = reactive({ page: 1, pageSize: 10 })

const dialogVisible = ref(false)
const editing = ref<UserItem | null>(null)
const form = reactive({
  name: '',
  email: '',
  role: 'viewer' as UserItem['role'],
  status: 'active' as UserItem['status'],
})

const dialogTitle = computed(() => (editing.value ? '编辑用户' : '新增用户'))

async function fetchList() {
  loading.value = true
  try {
    const data: PageData<UserItem> = await userApi.list({
      ...query,
      keyword: keyword.value,
      status: status.value,
    })
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

onMounted(fetchList)

function handleSearch() {
  query.page = 1
  fetchList()
}

function openCreate() {
  editing.value = null
  Object.assign(form, { name: '', email: '', role: 'viewer', status: 'active' })
  dialogVisible.value = true
}

function openEdit(data: unknown) {
  const row = data as UserItem
  editing.value = row
  Object.assign(form, {
    name: row.name,
    email: row.email,
    role: row.role,
    status: row.status,
  })
  dialogVisible.value = true
}

async function submit() {
  if (editing.value) {
    await userApi.update(editing.value.id, form)
    ElMessage.success('更新成功')
  } else {
    await userApi.create(form)
    ElMessage.success('新增成功')
  }
  dialogVisible.value = false
  fetchList()
}

// 导出的列映射：把英文 key 映射成中文表头，status/role 做可读化转换
const exportColumns: ExportColumn<UserItem>[] = [
  { key: 'id', title: 'ID' },
  { key: 'name', title: '姓名' },
  { key: 'email', title: '邮箱' },
  {
    key: 'role',
    title: '角色',
    formatter: (r) =>
      ({ admin: '管理员', editor: '编辑', viewer: '访客' })[r.role],
  },
  {
    key: 'status',
    title: '状态',
    formatter: (r) => (r.status === 'active' ? '启用' : '禁用'),
  },
  { key: 'createdAt', title: '创建时间' },
]

const exporting = ref(false)

async function doExport(rows: UserItem[], filename: string) {
  if (!rows.length) {
    ElMessage.warning('没有可导出的数据')
    return
  }
  try {
    await exportToExcel(rows, exportColumns, filename)
    ElMessage.success(`已导出 ${rows.length} 条`)
  } catch {
    ElMessage.error('导出失败，请重试')
  }
}

// 导出全部：拉全量（带当前搜索/筛选条件），加 loading 防重复点
async function exportAll() {
  exporting.value = true
  try {
    const data = await userApi.exportAll({
      keyword: keyword.value,
      status: status.value,
    })
    doExport(data.list, '用户列表_全部')
  } finally {
    exporting.value = false
  }
}

async function exportCurrent() {
  await doExport(list.value, '用户列表_当前页')
}

async function remove(data: unknown) {
  const row = data as UserItem
  await ElMessageBox.confirm(`确认删除用户「${row.name}」？`, '提示', {
    type: 'warning',
  })
  await userApi.remove(row.id)
  ElMessage.success('删除成功')
  fetchList()
}
</script>

<template>
  <el-card shadow="never" class="user-card">
    <template #header>
      <div class="header">
        <div class="title-wrap">
          <span class="title-icon"
            ><el-icon><User /></el-icon
          ></span>
          <div>
            <strong>用户管理</strong>
            <small>管理系统成员与访问权限</small>
          </div>
        </div>
        <div class="actions">
          <el-button
            v-if="
              userStore.permissionsLoaded &&
              userStore.hasPermission('user:list')
            "
            size="small"
            :loading="exporting"
            @click="exportAll"
            >导出全部</el-button
          >
          <el-button
            v-if="
              userStore.permissionsLoaded &&
              userStore.hasPermission('user:list')
            "
            size="small"
            @click="exportCurrent"
            >导出当前页</el-button
          >
          <el-button
            v-if="
              userStore.permissionsLoaded && userStore.hasPermission('user:add')
            "
            type="primary"
            size="small"
            @click="openCreate"
            >新增用户</el-button
          >
        </div>
      </div>
    </template>

    <el-form inline>
      <el-form-item>
        <el-input
          v-model="keyword"
          placeholder="搜索姓名"
          clearable
          style="width: 200px"
        />
      </el-form-item>
      <el-form-item>
        <el-select
          v-model="status"
          placeholder="状态"
          clearable
          style="width: 120px"
        >
          <el-option label="启用" value="active" />
          <el-option label="禁用" value="disabled" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button type="primary" @click="handleSearch">查询</el-button>
      </el-form-item>
    </el-form>

    <el-table v-loading="loading" :data="list" size="small" border>
      <el-table-column prop="id" label="ID" width="60" />
      <el-table-column prop="name" label="姓名" />
      <el-table-column prop="email" label="邮箱" />
      <el-table-column prop="role" label="角色" width="90" />
      <el-table-column prop="status" label="状态" width="90">
        <template #default="{ row }">
          <el-tag
            :type="row.status === 'active' ? 'success' : 'info'"
            size="small"
          >
            {{ row.status === 'active' ? '启用' : '禁用' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column prop="createdAt" label="创建时间" width="120" />
      <el-table-column label="操作" width="180" fixed="right">
        <template #default="{ row }">
          <el-button
            v-if="
              userStore.permissionsLoaded &&
              userStore.hasPermission('user:edit')
            "
            link
            type="primary"
            size="small"
            @click="openEdit(row)"
            >编辑</el-button
          >
          <el-button
            v-if="
              userStore.permissionsLoaded &&
              userStore.hasPermission('user:delete')
            "
            link
            type="danger"
            size="small"
            @click="remove(row)"
            >删除</el-button
          >
          <span
            v-if="
              userStore.permissionsLoaded &&
              !userStore.hasPermission(['user:edit', 'user:delete'])
            "
            class="readonly"
            >只读</span
          >
        </template>
      </el-table-column>
    </el-table>

    <el-pagination
      v-model:current-page="query.page"
      v-model:page-size="query.pageSize"
      class="pager"
      layout="total, sizes, prev, pager, next"
      :total="total"
      :page-sizes="[10, 20]"
      @current-change="fetchList"
      @size-change="handleSearch"
    />

    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="440px">
      <el-form :model="form" label-width="70px">
        <el-form-item label="姓名"
          ><el-input v-model="form.name"
        /></el-form-item>
        <el-form-item label="邮箱"
          ><el-input v-model="form.email"
        /></el-form-item>
        <el-form-item label="角色">
          <el-select v-model="form.role" style="width: 100%">
            <el-option label="admin" value="admin" />
            <el-option label="editor" value="editor" />
            <el-option label="viewer" value="viewer" />
          </el-select>
        </el-form-item>
        <el-form-item label="状态">
          <el-select v-model="form.status" style="width: 100%">
            <el-option label="启用" value="active" />
            <el-option label="禁用" value="disabled" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submit">确定</el-button>
      </template>
    </el-dialog>
  </el-card>
</template>

<style scoped>
.user-card {
  border: 1px solid var(--app-border-light);
  border-radius: var(--app-radius);
  box-shadow: var(--app-shadow-sm);
}
.user-card :deep(.el-card__header) {
  padding: 18px 20px;
  border-bottom: 1px solid var(--app-border-light);
}
.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.title-wrap {
  display: flex;
  align-items: center;
  gap: 12px;
}
.title-icon {
  display: grid;
  place-items: center;
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: var(--app-gradient-soft);
  color: var(--app-primary);
  font-size: 18px;
}
.title-wrap strong {
  display: block;
  font-size: 15px;
  color: var(--app-text);
}
.title-wrap small {
  display: block;
  font-size: 12px;
  color: var(--app-text-placeholder);
  margin-top: 2px;
}
.actions {
  display: flex;
  gap: 8px;
}
.user-card :deep(.el-table) {
  border-radius: var(--app-radius-sm);
  overflow: hidden;
}
.user-card :deep(.el-table th.el-table__cell) {
  background: var(--app-surface-2);
  color: var(--app-text-secondary);
  font-weight: 600;
}
.pager {
  margin-top: 18px;
  justify-content: flex-end;
}
.readonly {
  color: var(--app-text-placeholder);
  font-size: 12px;
  margin-left: 8px;
}
</style>
