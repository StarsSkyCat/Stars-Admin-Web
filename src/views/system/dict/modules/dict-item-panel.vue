<script setup lang="ts">
import { computed, h, reactive, ref, shallowRef } from 'vue';
import { formatCellValue } from '@/utils/format';
import { dictionaryItemsApi, fetchDictionary } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuth } from '@/hooks/business/auth';
import { renderStatus, rowKey, usePagedTable, useResourceOperate } from '@/hooks/business/table';
import { deleteButton, detailButton, editButton } from '@/hooks/business/table-actions';
import RecordDetailDrawer from '@/components/common/record-detail-drawer.vue';
import DictItemOperateDrawer from './dict-item-operate-drawer.vue';

const { hasAuth } = useAuth();

const searchParams = reactive({
  dictType: ''
});

const activeType = ref('');
const entries = shallowRef<Api.System.DictItem[] | null>(null);

const { columns, columnChecks, data, loading, mobilePagination, scrollX, getData, search } = usePagedTable({
  list: dictionaryItemsApi.list,
  filters: searchParams,
  columns: (): NaiveUI.TableColumn<Api.System.DictItem>[] => [
    { type: 'selection', align: 'center', width: 48 },
    { key: 'dictType', title: $t('stars.fields.dictType'), minWidth: 140 },
    { key: 'label', title: $t('stars.fields.label'), minWidth: 140 },
    { key: 'value', title: $t('stars.fields.value'), minWidth: 140 },
    { key: 'status', title: $t('stars.fields.status'), minWidth: 100, render: row => renderStatus(row.status) },
    {
      key: 'isDefault',
      title: $t('stars.fields.isDefault'),
      minWidth: 100,
      render: row => $t(row.isDefault ? 'stars.options.yes' : 'stars.options.no')
    },
    { key: 'sort', title: $t('stars.fields.sort'), minWidth: 100 },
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
} = useResourceOperate(data, loading, getData, dictionaryItemsApi);

function renderOperate(row: Api.System.DictItem) {
  const buttons = [];

  if (hasAuth('sys:dict:get')) {
    buttons.push(detailButton(() => openDetail(row)));
  }

  if (hasAuth('sys:dict:edit') && hasAuth('sys:dict:get')) {
    buttons.push(editButton(() => openEdit(row)));
  }

  if (hasAuth('sys:dict:remove')) {
    buttons.push(deleteButton(() => removeRows([row.id])));
  }

  return h('div', { class: 'flex-center gap-4px' }, buttons);
}

function resetSearch() {
  searchParams.dictType = '';
  void search();
}

const detailItems = computed(() => {
  const detail = detailRecord.value;
  if (!detail) return [];
  return [
    { label: $t('stars.fields.dictType'), value: formatCellValue(detail.dictType) },
    { label: $t('stars.fields.label'), value: formatCellValue(detail.label) },
    { label: $t('stars.fields.value'), value: formatCellValue(detail.value) },
    {
      label: $t('stars.fields.status'),
      value: $t(detail.status === 1 ? 'stars.options.enabled' : 'stars.options.disabled')
    },
    {
      label: $t('stars.fields.isDefault'),
      value: $t(detail.isDefault ? 'stars.options.yes' : 'stars.options.no')
    },
    { label: $t('stars.fields.sort'), value: formatCellValue(detail.sort) }
  ];
});

async function lookupActiveDictionary() {
  if (!activeType.value.trim()) return;
  const { data: list } = await fetchDictionary(activeType.value.trim());
  entries.value = list;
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
        <NFormItem :label="$t('stars.fields.dictType')">
          <NInput
            v-model:value="searchParams.dictType"
            clearable
            class="!w-180px"
            :placeholder="$t('stars.fields.dictType')"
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
            <NInputGroup>
              <NInput
                v-model:value="activeType"
                class="!w-180px"
                :placeholder="$t('stars.fields.dictType')"
                @keyup.enter="lookupActiveDictionary"
              />
              <NButton @click="lookupActiveDictionary">{{ $t('stars.actions.activeDictionary') }}</NButton>
            </NInputGroup>
          </template>
          <template #default>
            <NButton v-if="hasAuth('sys:dict:add')" size="small" ghost type="primary" @click="handleAdd">
              <template #icon>
                <icon-ic-round-plus class="text-icon" />
              </template>
              {{ $t('common.add') }}
            </NButton>
            <NPopconfirm v-if="hasAuth('sys:dict:remove')" @positive-click="handleBatchDelete">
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
    <DictItemOperateDrawer
      v-model:show="drawerVisible"
      :operate-type="operateType"
      :row-data="editingData"
      @submitted="getData"
    />
    <RecordDetailDrawer
      v-model:show="detailVisible"
      :title="$t('stars.actions.detail')"
      :items="detailItems"
      :loading="detailLoading"
    />
    <NModal
      :show="entries !== null"
      preset="card"
      :title="$t('stars.actions.activeDictionary')"
      class="max-w-[min(600px,94vw)]"
      @update:show="entries = null"
    >
      <NEmpty v-if="!entries?.length" />
      <NList v-else>
        <NListItem v-for="entry in entries" :key="entry.id">{{ entry.label }} · {{ entry.value }}</NListItem>
      </NList>
    </NModal>
  </div>
</template>
