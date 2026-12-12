<script setup lang="ts">
import { computed, h, reactive, ref, shallowRef, watch } from 'vue';
import { NTag } from 'naive-ui';
import { formatCellValue } from '@/utils/format';
import { menusApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { useRouteStore } from '@/store/modules/route';
import { useAuth } from '@/hooks/business/auth';
import { renderStatus, rowKey, statusOptions, useResourceOperate } from '@/hooks/business/table';
import { deleteButton, detailButton, editButton } from '@/hooks/business/table-actions';
import { useNaiveTable } from '@/hooks/common/table';
import RecordDetailDrawer from '@/components/common/record-detail-drawer.vue';
import ButtonIcon from '@/components/custom/button-icon.vue';
import SvgIcon from '@/components/custom/svg-icon.vue';
import { indexMenuTree, menuKinds } from '../shared/menu-tree';
import MenuEditor from './modules/menu-editor.vue';

const { hasAuth } = useAuth();
const auth = useAuthStore();
const routes = useRouteStore();

const searchParams = reactive({
  keyword: '',
  status: null as number | null
});

const expandedRowKeys = ref<string[]>([]);

function renderName(row: Api.SystemMenu.View) {
  const icon =
    row.icon ||
    (row.type === 1 ? 'mdi:folder-outline' : row.type === 2 ? 'mdi:file-document-outline' : 'mdi:key-variant');

  return h('div', { class: 'flex min-w-0 items-center gap-8px' }, [
    h(SvgIcon, { icon, class: 'shrink-0 text-18px text-primary' }),
    h('span', { class: 'break-all' }, row.name),
    h(
      NTag,
      { size: 'small', bordered: false, type: row.type === 1 ? 'info' : row.type === 2 ? 'success' : 'default' },
      () => $t(`stars.options.${menuKinds[row.type]}`)
    )
  ]);
}

function renderVisible(visible: number) {
  return h(NTag, { size: 'small', bordered: false, type: visible === 1 ? 'success' : 'default' }, () =>
    $t(visible === 1 ? 'stars.options.visible' : 'stars.options.hidden')
  );
}

const { columns, columnChecks, data, loading, scrollX, getData } = useNaiveTable({
  api: () => menusApi.tree(),
  transform: response => response.data ?? [],
  columns: (): NaiveUI.TableColumn<Api.SystemMenu.View>[] => [
    { type: 'selection', align: 'center', width: 48, disabled: row => row.children.length > 0 },
    { key: 'name', title: $t('stars.fields.name'), minWidth: 220, tree: true, render: row => renderName(row) },
    { key: 'path', title: $t('stars.fields.path'), minWidth: 160, render: row => formatCellValue(row.path) },
    {
      key: 'component',
      title: $t('stars.fields.component'),
      minWidth: 180,
      render: row => formatCellValue(row.component)
    },
    { key: 'perm', title: $t('stars.fields.perm'), minWidth: 160, render: row => formatCellValue(row.perm) },
    { key: 'sort', title: $t('stars.fields.sort'), width: 90, align: 'center' },
    {
      key: 'visible',
      title: $t('stars.fields.visible'),
      width: 100,
      render: row => renderVisible(row.visible)
    },
    {
      key: 'status',
      title: $t('stars.fields.status'),
      width: 100,
      render: row => renderStatus(row.status)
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

const newParent = shallowRef<Api.SystemMenu.View | null>(null);
const detailVisible = ref(false);
const detailItems = shallowRef<{ label: string; value: string }[]>([]);

const menusById = computed(() => indexMenuTree(data.value));

function matchesParams(row: Api.SystemMenu.View) {
  if (searchParams.status && row.status !== searchParams.status) return false;
  const keyword = searchParams.keyword.trim().toLowerCase();
  if (!keyword) return true;
  return [row.name, row.path, row.perm, row.component].some(value => value?.toLowerCase().includes(keyword));
}

function filterMenus(menus: Api.SystemMenu.View[]): Api.SystemMenu.View[] {
  return menus.flatMap(menu => {
    const children = filterMenus(menu.children);
    if (!matchesParams(menu) && !children.length) return [];
    return [{ ...menu, children }];
  });
}

function getBranchIds(menus: Api.SystemMenu.View[]): string[] {
  return menus.flatMap(menu => (menu.children.length ? [menu.id, ...getBranchIds(menu.children)] : []));
}

const tableData = computed(() => filterMenus(data.value));

const { drawerVisible, openDrawer, editingData, handleAdd, checkedRowKeys, removeRows, handleBatchDelete } =
  useResourceOperate(tableData, loading, handleSaved, menusApi);

watch(
  tableData,
  menus => {
    expandedRowKeys.value = getBranchIds(menus);
  },
  { immediate: true }
);

function renderOperate(row: Api.SystemMenu.View) {
  const buttons = [];

  if (hasAuth('sys:menu:get')) {
    buttons.push(detailButton(() => openDetail(row)));
  }

  if (hasAuth('sys:menu:add') && row.type !== 3) {
    buttons.push(
      h(ButtonIcon, {
        icon: 'mdi:plus',
        tooltipContent: $t('stars.menu.addChild'),
        onClick: () => handleAddChild(row)
      })
    );
  }

  if (hasAuth('sys:menu:edit') && hasAuth('sys:menu:get')) {
    buttons.push(editButton(() => handleEdit(row)));
  }

  if (hasAuth('sys:menu:remove') && !row.children.length) {
    buttons.push(deleteButton(() => removeRows([row.id])));
  }

  return h('div', { class: 'flex-center gap-4px' }, buttons);
}

function resetSearch() {
  searchParams.keyword = '';
  searchParams.status = null;
}

function expandAll() {
  expandedRowKeys.value = getBranchIds(tableData.value);
}

function collapseAll() {
  expandedRowKeys.value = [];
}

function handleAddRoot() {
  newParent.value = null;
  handleAdd();
}

function handleAddChild(row: Api.SystemMenu.View) {
  newParent.value = row;
  handleAdd();
}

function handleEdit(row: Api.SystemMenu.View) {
  newParent.value = null;
  editingData.value = row;
  openDrawer();
}

function openDetail(row: Api.SystemMenu.View) {
  const items = [
    { label: $t('stars.fields.name'), value: formatCellValue(row.name) },
    { label: $t('stars.fields.type'), value: $t(`stars.options.${menuKinds[row.type]}`) },
    { label: $t('stars.fields.parentId'), value: menusById.value.get(row.parentId)?.name ?? $t('stars.options.root') }
  ];

  if (row.type !== 3) items.push({ label: $t('stars.fields.path'), value: formatCellValue(row.path) });
  if (row.type === 2) items.push({ label: $t('stars.fields.component'), value: formatCellValue(row.component) });
  if (row.type === 3) items.push({ label: $t('stars.fields.perm'), value: formatCellValue(row.perm) });

  items.push(
    { label: $t('stars.fields.icon'), value: formatCellValue(row.icon) },
    { label: $t('stars.fields.sort'), value: String(row.sort) },
    {
      label: $t('stars.fields.visible'),
      value: $t(row.visible === 1 ? 'stars.options.visible' : 'stars.options.hidden')
    },
    {
      label: $t('stars.fields.status'),
      value: $t(row.status === 1 ? 'stars.options.enabled' : 'stars.options.disabled')
    },
    { label: $t('stars.fields.remark'), value: formatCellValue(row.remark) }
  );

  detailItems.value = items;
  detailVisible.value = true;
}

async function refreshNavigation() {
  if (await auth.refreshProfile()) routes.syncProfileRoutes();
}

async function handleSaved() {
  await Promise.all([getData(), refreshNavigation()]);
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
        @submit.prevent
      >
        <NFormItem :label="$t('stars.fields.name')">
          <NInput
            v-model:value="searchParams.keyword"
            clearable
            class="!w-220px"
            :placeholder="$t('stars.menu.treeSearch')"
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
          <NButton @click="resetSearch">{{ $t('common.reset') }}</NButton>
        </NFormItem>
      </NForm>
      <NSpace vertical :size="12" class="mt-12px">
        <TableHeaderOperation v-model:columns="columnChecks" :loading="loading" @refresh="getData">
          <template #prefix>
            <NButton size="small" ghost @click="expandAll">{{ $t('stars.actions.expandAll') }}</NButton>
            <NButton size="small" ghost @click="collapseAll">{{ $t('stars.actions.collapseAll') }}</NButton>
          </template>
          <template #default>
            <NButton v-if="hasAuth('sys:menu:add')" size="small" ghost type="primary" @click="handleAddRoot">
              <template #icon>
                <icon-ic-round-plus class="text-icon" />
              </template>
              {{ $t('stars.menu.addRoot') }}
            </NButton>
            <NPopconfirm v-if="hasAuth('sys:menu:remove')" @positive-click="handleBatchDelete">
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
          v-model:expanded-row-keys="expandedRowKeys"
          :columns="columns"
          :data="tableData"
          :loading="loading"
          :pagination="false"
          :indent="24"
          :scroll-x="scrollX"
          :row-key="rowKey"
        />
      </NSpace>
    </NCard>
    <MenuEditor
      v-model:show="drawerVisible"
      :nodes="data"
      :editing="editingData"
      :parent="newParent"
      @saved="handleSaved"
    />
    <RecordDetailDrawer v-model:show="detailVisible" :title="$t('stars.menu.details')" :items="detailItems" />
  </div>
</template>
