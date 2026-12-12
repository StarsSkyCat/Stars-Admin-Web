import { computed, h, onScopeDispose, shallowRef, watch } from 'vue';
import type { Ref } from 'vue';
import { NTag } from 'naive-ui';
import type { ApiResult } from '@/service/request/type';
import { $t } from '@/locales';
import { useNaivePaginatedTable, useTableOperate } from '@/hooks/common/table';

type Filters = Record<string, string | number | boolean | null>;

interface PagedTableOptions<T> {
  list: (params: Api.Common.PageQuery, signal: AbortSignal) => Promise<ApiResult<Api.Common.Page<T>>>;
  filters?: Filters;
  columns: () => NaiveUI.TableColumn<T>[];
}

function snapshot(filters: Filters = {}) {
  const params: Api.Common.PageQuery = {};
  for (const [key, value] of Object.entries(filters)) {
    const field = typeof value === 'string' ? value.trim() : value;
    if (field !== null && field !== '') params[key] = field;
  }
  return params;
}

/** 查询时固定筛选条件，翻页、刷新和导出均沿用已提交的条件。 */
export function usePagedTable<T>({ list, filters, columns }: PagedTableOptions<T>) {
  let applied = snapshot(filters);
  let page = 1;
  let pageSize = 10;
  let controller: AbortController | undefined;
  onScopeDispose(() => controller?.abort());

  const table = useNaivePaginatedTable({
    columns,
    onPaginationParamsChange(params) {
      page = params.page ?? 1;
      pageSize = params.pageSize ?? 10;
    },
    api() {
      controller?.abort();
      controller = new AbortController();
      return list({ ...applied, page, pageSize }, controller.signal);
    },
    transform({ data }) {
      return {
        data: data?.list ?? [],
        pageNum: data?.page ?? 1,
        pageSize: data?.pageSize ?? pageSize,
        total: data?.total ?? 0
      };
    }
  });

  function search() {
    applied = snapshot(filters);
    return table.getDataByPage(1);
  }

  return { ...table, search, getFilters: () => ({ ...applied }) };
}

interface ResourceApi<T> {
  detail: (id: string) => Promise<ApiResult<T>>;
  remove: (ids: string[]) => Promise<ApiResult<unknown>>;
}

/** 编辑、查看和删除沿用表格的当前结果集，过期响应不能重新打开抽屉。 */
export function useResourceOperate<T extends { id: string }>(
  data: Ref<T[]>,
  loading: Ref<boolean>,
  reload: () => Promise<void>,
  api: ResourceApi<T>
) {
  const table = useTableOperate(data, 'id', reload);
  const { checkedRowKeys } = table;
  let deleting = false;
  let sequence = 0;
  const detailVisible = shallowRef(false);
  const detailLoading = shallowRef(false);
  const detailRecord = shallowRef<T | null>(null);

  function handleAdd() {
    sequence++;
    table.handleAdd();
  }

  async function openEdit(row: T) {
    const request = ++sequence;
    const { data: record } = await api.detail(row.id);
    if (request !== sequence || record?.id !== row.id) return;
    table.operateType.value = 'edit';
    table.editingData.value = record;
    table.openDrawer();
  }

  async function openDetail(row: T) {
    const request = ++sequence;
    detailRecord.value = null;
    detailVisible.value = true;
    detailLoading.value = true;
    try {
      const { data: record } = await api.detail(row.id);
      if (request !== sequence || !detailVisible.value) return;
      if (record?.id === row.id) detailRecord.value = record;
      else detailVisible.value = false;
    } finally {
      if (request === sequence) detailLoading.value = false;
    }
  }

  watch(
    [data, loading],
    () => {
      checkedRowKeys.value = [];
      if (!detailVisible.value) sequence++;
    },
    { flush: 'sync' }
  );

  async function removeRows(ids: string[]) {
    if (deleting || loading.value || !ids.length) return;
    if (ids.length > 100) {
      window.$message?.warning($t('stars.actions.batchLimit'));
      return;
    }
    deleting = true;
    try {
      const { error } = await api.remove([...ids]);
      if (!error) await table.onBatchDeleted();
    } finally {
      deleting = false;
    }
  }

  return {
    ...table,
    handleAdd,
    openEdit,
    openDetail,
    detailVisible,
    detailLoading,
    detailRecord,
    removeRows,
    handleBatchDelete: () => removeRows(checkedRowKeys.value)
  };
}

export const statusOptions = computed(() => [
  { value: 1, label: $t('stars.options.enabled') },
  { value: 2, label: $t('stars.options.disabled') }
]);

export function renderStatus(status: number) {
  return h(NTag, { size: 'small', bordered: false, type: status === 1 ? 'success' : 'default' }, () =>
    $t(status === 1 ? 'stars.options.enabled' : 'stars.options.disabled')
  );
}

export function rowKey(row: { id: string }) {
  return row.id;
}
