<script setup lang="ts">
import { computed, h, reactive, ref, shallowRef } from 'vue';
import { NDropdown } from 'naive-ui';
import type { DropdownOption, UploadCustomRequestOptions } from 'naive-ui';
import { formatCellValue, formatDateTime } from '@/utils/format';
import { usersApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { renderStatus, rowKey, statusOptions, usePagedTable, useResourceOperate } from '@/hooks/business/table';
import { deleteButton, detailButton, editButton } from '@/hooks/business/table-actions';
import PopoverTriggerIcon from '@/components/common/popover-trigger-icon.vue';
import RecordDetailDrawer from '@/components/common/record-detail-drawer.vue';
import UserActionDrawer from './modules/user-action-drawer.vue';
import UserOperateDrawer from './modules/user-operate-drawer.vue';

type UserActionKind = 'status' | 'password' | 'roles' | 'posts';

const { hasAuth } = useAuth();

const searchParams = reactive({
  username: '',
  nickname: '',
  deptId: '',
  status: null as number | null
});

const isAdminRow = (row: Api.System.User) => row.id === '1';

const { columns, columnChecks, data, loading, mobilePagination, scrollX, getData, search, getFilters } = usePagedTable({
  list: usersApi.list,
  filters: searchParams,
  columns: (): NaiveUI.TableColumn<Api.System.User>[] => [
    { type: 'selection', align: 'center', width: 48, disabled: row => isAdminRow(row) },
    { key: 'username', title: $t('stars.fields.username'), minWidth: 120 },
    { key: 'nickname', title: $t('stars.fields.nickname'), minWidth: 120 },
    { key: 'email', title: $t('stars.fields.email'), minWidth: 160, render: row => formatCellValue(row.email) },
    { key: 'phone', title: $t('stars.fields.phone'), minWidth: 120, render: row => formatCellValue(row.phone) },
    { key: 'deptId', title: $t('stars.fields.deptId'), minWidth: 120, render: row => formatCellValue(row.deptId) },
    { key: 'status', title: $t('stars.fields.status'), minWidth: 100, render: row => renderStatus(row.status) },
    {
      key: 'createdAt',
      title: $t('stars.fields.createdAt'),
      minWidth: 170,
      render: row => formatDateTime(row.createdAt)
    },
    {
      key: 'operate',
      title: $t('common.action'),
      width: 160,
      fixed: 'right',
      render: row => renderOperate(row)
    }
  ]
});

const {
  drawerVisible,
  openEdit,
  openDetail,
  detailVisible,
  detailLoading,
  detailRecord,
  operateType,
  editingData,
  handleAdd,
  checkedRowKeys,
  removeRows,
  handleBatchDelete
} = useResourceOperate(data, loading, getData, usersApi);

const actionVisible = ref(false);
const actionKind = ref<UserActionKind>('status');
const actionRow = shallowRef<Api.System.User | null>(null);

const uploading = ref(false);
const exporting = ref(false);
const importErrors = shallowRef<{ row: number; code: string }[]>([]);

function moreOptions(row: Api.System.User): DropdownOption[] {
  const options: DropdownOption[] = [];
  if (hasAuth('sys:user:edit') && !isAdminRow(row)) {
    options.push({ label: $t('stars.actions.status'), key: 'status' });
  }
  if (hasAuth('sys:user:resetPwd')) {
    options.push({ label: $t('stars.actions.resetPassword'), key: 'password' });
  }
  if (hasAuth('sys:user:grant') && !isAdminRow(row) && hasAuth('sys:user:get') && hasAuth('sys:role:list')) {
    options.push({ label: $t('stars.actions.roles'), key: 'roles' });
  }
  if (hasAuth('sys:user:grant') && hasAuth('sys:user:get') && hasAuth('sys:post:list')) {
    options.push({ label: $t('stars.actions.posts'), key: 'posts' });
  }
  return options;
}

function renderOperate(row: Api.System.User) {
  const buttons = [];

  if (hasAuth('sys:user:get')) {
    buttons.push(detailButton(() => openDetail(row)));
  }

  if (hasAuth('sys:user:edit') && hasAuth('sys:user:get')) {
    buttons.push(editButton(() => openEdit(row)));
  }

  const options = moreOptions(row);
  if (options.length) {
    buttons.push(
      h(
        NDropdown,
        {
          options,
          trigger: 'click',
          onSelect: (key: string) => openAction(key as UserActionKind, row)
        },
        {
          default: () => h(PopoverTriggerIcon, { icon: 'mdi:dots-horizontal', tooltipContent: $t('common.operate') })
        }
      )
    );
  }

  if (hasAuth('sys:user:remove') && !isAdminRow(row)) {
    buttons.push(deleteButton(() => removeRows([row.id])));
  }

  return h('div', { class: 'flex-center gap-4px' }, buttons);
}

function resetSearch() {
  searchParams.username = '';
  searchParams.nickname = '';
  searchParams.deptId = '';
  searchParams.status = null;
  void search();
}

function openAction(kind: UserActionKind, row: Api.System.User) {
  actionKind.value = kind;
  actionRow.value = row;
  actionVisible.value = true;
}

const detailItems = computed(() => {
  const detail = detailRecord.value;
  if (!detail) return [];
  return [
    { label: $t('stars.fields.username'), value: formatCellValue(detail.username) },
    { label: $t('stars.fields.nickname'), value: formatCellValue(detail.nickname) },
    { label: $t('stars.fields.email'), value: formatCellValue(detail.email) },
    { label: $t('stars.fields.phone'), value: formatCellValue(detail.phone) },
    { label: $t('stars.fields.deptId'), value: formatCellValue(detail.deptId) },
    {
      label: $t('stars.fields.status'),
      value: $t(detail.status === 1 ? 'stars.options.enabled' : 'stars.options.disabled')
    },
    { label: $t('stars.fields.createdAt'), value: formatDateTime(detail.createdAt) }
  ];
});

async function handleImport({ file }: UploadCustomRequestOptions) {
  const target = file.file;
  if (!target || uploading.value) return;
  if (!/\.xlsx$/i.test(target.name) || target.size > 5 * 1024 * 1024) {
    window.$message?.warning($t('stars.actions.invalidWorkbook'));
    return;
  }
  uploading.value = true;
  try {
    const { data: result } = await usersApi.import(target);
    importErrors.value = result?.errors ?? [];
    if (result && !importErrors.value.length) {
      window.$message?.success($t('stars.actions.imported', { total: result.imported }));
      await getData();
    }
  } finally {
    uploading.value = false;
  }
}

async function handleExport() {
  if (exporting.value) return;
  exporting.value = true;
  try {
    await usersApi.export(getFilters());
  } finally {
    exporting.value = false;
  }
}
</script>

<template>
  <div class="min-w-0">
    <NCard :bordered="false" class="card-wrapper">
      <NForm
        :model="searchParams"
        inline
        :show-feedback="false"
        label-placement="left"
        class="flex-wrap gap-y-8px"
        @submit.prevent="search"
      >
        <NFormItem :label="$t('stars.fields.username')">
          <NInput
            v-model:value="searchParams.username"
            clearable
            class="!w-180px"
            :placeholder="$t('stars.fields.username')"
          />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.nickname')">
          <NInput
            v-model:value="searchParams.nickname"
            clearable
            class="!w-180px"
            :placeholder="$t('stars.fields.nickname')"
          />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.deptId')">
          <NInput
            v-model:value="searchParams.deptId"
            clearable
            class="!w-180px"
            :placeholder="$t('stars.fields.deptId')"
          />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.status')">
          <NSelect
            v-model:value="searchParams.status"
            clearable
            class="!w-140px"
            :options="statusOptions"
            :placeholder="$t('stars.fields.status')"
          />
        </NFormItem>
        <NFormItem>
          <NSpace :size="8">
            <NButton type="primary" attr-type="submit">{{ $t('common.search') }}</NButton>
            <NButton @click="resetSearch">{{ $t('common.reset') }}</NButton>
          </NSpace>
        </NFormItem>
      </NForm>
      <NSpace vertical :size="12" class="mt-12px">
        <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
          <template #prefix>
            <NUpload
              v-if="hasAuth('sys:user:import')"
              :show-file-list="false"
              accept=".xlsx"
              :disabled="uploading"
              :custom-request="handleImport"
            >
              <NButton size="small" ghost :loading="uploading">{{ $t('stars.actions.importWorkbook') }}</NButton>
            </NUpload>
            <NButton v-if="hasAuth('sys:user:export')" size="small" ghost :loading="exporting" @click="handleExport">
              {{ $t('stars.actions.export') }}
            </NButton>
          </template>
          <template #default>
            <NButton v-if="hasAuth('sys:user:add')" size="small" ghost type="primary" @click="handleAdd">
              <template #icon>
                <icon-ic-round-plus class="text-icon" />
              </template>
              {{ $t('common.add') }}
            </NButton>
            <NPopconfirm v-if="hasAuth('sys:user:remove')" @positive-click="handleBatchDelete">
              <template #trigger>
                <NButton size="small" ghost type="error" :disabled="!checkedRowKeys.length">
                  <template #icon>
                    <icon-ic-round-delete class="text-icon" />
                  </template>
                  {{ $t('common.batchDelete') }}
                </NButton>
              </template>
              {{ $t('common.confirmDelete') }}
            </NPopconfirm>
          </template>
        </TableHeaderOperation>
        <NDataTable
          v-model:checked-row-keys="checkedRowKeys"
          remote
          :columns="columns"
          :data="data"
          :loading="loading"
          :pagination="mobilePagination"
          :scroll-x="scrollX"
          :row-key="rowKey"
        />
      </NSpace>
    </NCard>
    <UserOperateDrawer
      v-model:show="drawerVisible"
      :operate-type="operateType"
      :row-data="editingData"
      @submitted="getData"
    />
    <UserActionDrawer v-model:show="actionVisible" :kind="actionKind" :row="actionRow" @submitted="getData" />
    <RecordDetailDrawer
      v-model:show="detailVisible"
      :title="$t('stars.actions.detail')"
      :items="detailItems"
      :loading="detailLoading"
    />
    <NModal
      :show="importErrors.length > 0"
      preset="card"
      :title="$t('stars.actions.importErrors')"
      class="max-w-[min(600px,94vw)]"
      @update:show="importErrors = []"
    >
      <NScrollbar style="max-height: 55vh">
        <ul class="pl-20px">
          <li v-for="(error, index) in importErrors" :key="index">
            {{
              $t('stars.actions.importRow', {
                row: error.row,
                message: $t(error.code === 'row_conflict' ? 'stars.errors.conflict' : 'stars.errors.invalid')
              })
            }}
          </li>
        </ul>
      </NScrollbar>
    </NModal>
  </div>
</template>
