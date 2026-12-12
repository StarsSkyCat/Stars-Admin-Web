<script setup lang="ts">
import { computed, h, reactive, ref, shallowRef } from 'vue';
import { NDropdown } from 'naive-ui';
import type { DropdownOption } from 'naive-ui';
import { formatCellValue } from '@/utils/format';
import { rolesApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { renderStatus, rowKey, statusOptions, usePagedTable, useResourceOperate } from '@/hooks/business/table';
import { deleteButton, detailButton, editButton } from '@/hooks/business/table-actions';
import PopoverTriggerIcon from '@/components/common/popover-trigger-icon.vue';
import RecordDetailDrawer from '@/components/common/record-detail-drawer.vue';
import RoleOperateDrawer from './modules/role-operate-drawer.vue';
import RolePermissionDrawer from './modules/role-permission-drawer.vue';

const { hasAuth } = useAuth();

const searchParams = reactive({
  name: '',
  code: '',
  status: null as number | null
});

const dataScopeLabels: Record<number, App.I18n.I18nKey> = {
  1: 'stars.options.allData',
  2: 'stars.options.customDepts',
  3: 'stars.options.ownDept',
  4: 'stars.options.deptTree',
  5: 'stars.options.self'
};

const isAdminRow = (row: Api.System.Role) => row.id === '1';

function formatDataScope(scope: unknown) {
  const label = typeof scope === 'number' ? dataScopeLabels[scope] : undefined;
  return label ? $t(label) : formatCellValue(scope);
}

const { columns, columnChecks, data, loading, mobilePagination, scrollX, getData, search } = usePagedTable({
  list: rolesApi.list,
  filters: searchParams,
  columns: (): NaiveUI.TableColumn<Api.System.Role>[] => [
    { type: 'selection', align: 'center', width: 48, disabled: row => isAdminRow(row) },
    { key: 'name', title: $t('stars.fields.name'), minWidth: 120 },
    { key: 'code', title: $t('stars.fields.code'), minWidth: 120 },
    {
      key: 'dataScope',
      title: $t('stars.fields.dataScope'),
      minWidth: 140,
      render: row => formatDataScope(row.dataScope)
    },
    { key: 'status', title: $t('stars.fields.status'), minWidth: 100, render: row => renderStatus(row.status) },
    { key: 'sort', title: $t('stars.fields.sort'), minWidth: 90, render: row => formatCellValue(row.sort) },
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
} = useResourceOperate(data, loading, getData, rolesApi);

const permissionVisible = ref(false);
const permissionRole = shallowRef<{ id: string; name: string } | null>(null);

function moreOptions(row: Api.System.Role): DropdownOption[] {
  const options: DropdownOption[] = [];
  if (hasAuth('sys:role:grant') && !isAdminRow(row)) {
    options.push({ label: $t('stars.actions.configurePermissions'), key: 'grant' });
  }
  if (hasAuth('sys:role:edit') && !isAdminRow(row)) {
    options.push({
      label: $t('stars.actions.status'),
      key: 'status',
      children: [
        { label: $t('stars.options.enabled'), key: 'status:1' },
        { label: $t('stars.options.disabled'), key: 'status:2' }
      ]
    });
  }
  return options;
}

function renderOperate(row: Api.System.Role) {
  const buttons = [];

  if (hasAuth('sys:role:get')) {
    buttons.push(detailButton(() => openDetail(row)));
  }

  if (hasAuth('sys:role:edit') && hasAuth('sys:role:get')) {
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
          onSelect: (key: string) => handleMore(key, row)
        },
        {
          default: () => h(PopoverTriggerIcon, { icon: 'mdi:dots-horizontal', tooltipContent: $t('common.operate') })
        }
      )
    );
  }

  if (hasAuth('sys:role:remove') && !isAdminRow(row)) {
    buttons.push(deleteButton(() => removeRows([row.id])));
  }

  return h('div', { class: 'flex-center gap-4px' }, buttons);
}

function resetSearch() {
  searchParams.name = '';
  searchParams.code = '';
  searchParams.status = null;
  void search();
}

function openPermission(row: Api.System.Role) {
  permissionRole.value = { id: row.id, name: row.name };
  permissionVisible.value = true;
}

function handleMore(key: string, row: Api.System.Role) {
  if (key === 'grant') {
    openPermission(row);
    return;
  }
  if (key.startsWith('status:')) {
    void changeStatus(row, Number(key.replace('status:', '')));
  }
}

async function changeStatus(row: Api.System.Role, status: number) {
  const { error } = await rolesApi.status(row.id, status);
  if (error) return;
  window.$message?.success($t('stars.actions.completed'));
  await getData();
}

const detailItems = computed(() => {
  const detail = detailRecord.value;
  if (!detail) return [];
  return [
    { label: $t('stars.fields.name'), value: formatCellValue(detail.name) },
    { label: $t('stars.fields.code'), value: formatCellValue(detail.code) },
    { label: $t('stars.fields.dataScope'), value: formatDataScope(detail.dataScope) },
    {
      label: $t('stars.fields.status'),
      value: $t(detail.status === 1 ? 'stars.options.enabled' : 'stars.options.disabled')
    },
    { label: $t('stars.fields.sort'), value: formatCellValue(detail.sort) }
  ];
});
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
        <NFormItem :label="$t('stars.fields.name')">
          <NInput v-model:value="searchParams.name" clearable class="!w-180px" :placeholder="$t('stars.fields.name')" />
        </NFormItem>
        <NFormItem :label="$t('stars.fields.code')">
          <NInput v-model:value="searchParams.code" clearable class="!w-180px" :placeholder="$t('stars.fields.code')" />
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
          <template #default>
            <NButton v-if="hasAuth('sys:role:add')" size="small" ghost type="primary" @click="handleAdd">
              <template #icon>
                <icon-ic-round-plus class="text-icon" />
              </template>
              {{ $t('common.add') }}
            </NButton>
            <NPopconfirm v-if="hasAuth('sys:role:remove')" @positive-click="handleBatchDelete">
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
    <RoleOperateDrawer
      v-model:show="drawerVisible"
      :operate-type="operateType"
      :row-data="editingData"
      @submitted="getData"
    />
    <RolePermissionDrawer v-model:show="permissionVisible" :role="permissionRole" @saved="getData" />
    <RecordDetailDrawer
      v-model:show="detailVisible"
      :title="$t('stars.actions.detail')"
      :items="detailItems"
      :loading="detailLoading"
    />
  </div>
</template>
