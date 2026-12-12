import { afterEach, expect, it, vi } from 'vite-plus/test';
import { effectScope, nextTick, reactive, ref } from 'vue';
import { usePagedTable, useResourceOperate } from '@/hooks/business/table';

const app = reactive({ isMobile: false, locale: 'zh-CN' });
vi.mock('@/store/modules/app', () => ({ useAppStore: () => app }));
vi.mock('@/locales', () => ({ $t: (key: string) => key }));

function result(id: string, page = 1, total = 1) {
  return { data: { list: id ? [{ id }] : [], page, pageSize: 10, total }, error: null };
}

afterEach(() => vi.unstubAllGlobals());

it('旧响应不能覆盖新结果或提前关闭加载状态', async () => {
  const scope = effectScope();
  const slow = Promise.withResolvers<ReturnType<typeof result>>();
  const middle = Promise.withResolvers<ReturnType<typeof result>>();
  const fast = Promise.withResolvers<ReturnType<typeof result>>();
  const list = vi
    .fn()
    .mockReturnValueOnce(slow.promise)
    .mockReturnValueOnce(middle.promise)
    .mockReturnValueOnce(fast.promise);
  const table = scope.run(() => usePagedTable({ list, columns: () => [] }))!;
  const previous = table.getData();
  const refresh = table.getData();
  middle.resolve(result('middle'));
  await previous;
  expect(table.loading.value).toBe(true);
  expect(list.mock.calls[0][1].aborted).toBe(true);
  fast.resolve(result('new'));
  await refresh;
  slow.resolve(result('old'));
  await nextTick();
  expect(table.data.value).toEqual([{ id: 'new' }]);
  scope.stop();
});

it('搜索清空旧选择，导出使用已提交的筛选，单条批量删除成功后也清空选择', async () => {
  vi.stubGlobal('window', {});
  const scope = effectScope();
  const filters = { nickname: '', status: 0 };
  const list = vi.fn(async () => result('2'));
  const table = scope.run(() => usePagedTable({ list, filters, columns: () => [] }))!;
  const api = { detail: vi.fn(), remove: vi.fn().mockResolvedValue({ error: null }) };
  const actions = scope.run(() => useResourceOperate(table.data, table.loading, table.getData, api))!;
  await nextTick();
  actions.checkedRowKeys.value = ['1'];
  filters.nickname = ' Alice ';
  await table.search();
  await actions.handleBatchDelete();
  expect(api.remove).not.toHaveBeenCalled();
  filters.nickname = 'Bob';
  expect(table.getFilters()).toEqual({ nickname: 'Alice', status: 0 });
  actions.checkedRowKeys.value = ['2'];
  await actions.handleBatchDelete();
  expect(api.remove).toHaveBeenCalledWith(['2']);
  expect(actions.checkedRowKeys.value).toEqual([]);
  scope.stop();
});

it('末页清空后回到最后一个有效页并重新查询', async () => {
  const scope = effectScope();
  const list = vi.fn(async ({ page }: Api.Common.PageQuery) => (page === 2 ? result('', 2, 10) : result('1', 1, 10)));
  const table = scope.run(() => usePagedTable({ list, columns: () => [] }))!;
  await nextTick();
  await table.getDataByPage(2);
  await vi.waitFor(() => expect(list).toHaveBeenCalledTimes(3));
  expect(table.pagination.page).toBe(1);
  expect(table.data.value).toEqual([{ id: '1' }]);
  scope.stop();
});

it('切换编辑对象时忽略迟到的详情', async () => {
  const scope = effectScope();
  const slow = Promise.withResolvers<{ data: { id: string }; error: null }>();
  const api = {
    detail: vi
      .fn()
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValue({ data: { id: '2' } }),
    remove: vi.fn()
  };
  const table = scope.run(() => useResourceOperate(ref([{ id: '1' }, { id: '2' }]), ref(false), vi.fn(), api))!;
  const first = table.openEdit({ id: '1' });
  await table.openEdit({ id: '2' });
  slow.resolve({ data: { id: '1' }, error: null });
  await first;
  expect(table.editingData.value?.id).toBe('2');
  scope.stop();
});

it('窄屏解除列固定，切回桌面恢复用户的列设置', () => {
  const scope = effectScope();
  const table = scope.run(() =>
    usePagedTable({
      list: async () => result('1'),
      columns: () => [{ key: 'id', title: 'ID', fixed: 'right' }]
    })
  )!;
  try {
    expect(table.columns.value[0].fixed).toBe('right');
    table.columnChecks.value[0].fixed = 'left';
    app.isMobile = true;
    expect(table.columns.value[0].fixed).toBeUndefined();
    expect(table.mobilePagination.value.simple).toBe(true);
    app.isMobile = false;
    expect(table.columns.value[0].fixed).toBe('left');
    expect(table.mobilePagination.value.simple).toBeFalsy();
  } finally {
    app.isMobile = false;
    scope.stop();
  }
});
