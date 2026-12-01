<script setup lang="ts">
import { computed, h, onMounted, onScopeDispose, ref, shallowRef } from 'vue';
import { NTag } from 'naive-ui';
import type { TreeOption } from 'naive-ui';
import { menusApi } from '@/service/api/system';
import { $t } from '@/locales';
import { useAuthStore } from '@/store/modules/auth';
import { useRouteStore } from '@/store/modules/route';
import { useAuth } from '@/hooks/business/auth';
import SvgIcon from '@/components/custom/svg-icon.vue';
import { indexMenuTree, menuKinds, menuMatches } from '../shared/menu-tree';
import type { MenuOption } from '../shared/menu-tree';
import MenuEditor from './modules/menu-editor.vue';

const { hasAuth } = useAuth();
const auth = useAuthStore();
const routes = useRouteStore();
const nodes = shallowRef<Api.SystemMenu.View[]>([]);
const loading = ref(false);
const loadFailed = ref(false);
const deleting = ref(false);
const query = ref('');
const status = ref<number | null>(null);
const selectedKeys = ref<string[]>([]);
const expanded = ref<string[]>([]);
const batch = ref(false);
const checkedKeys = ref<string[]>([]);
const editorVisible = ref(false);
const editing = shallowRef<Api.SystemMenu.View | null>(null);
const newParent = shallowRef<Api.SystemMenu.View | null>(null);
let controller: AbortController | undefined;

const menusById = computed(() => indexMenuTree(nodes.value));
const current = computed(() => menusById.value.get(selectedKeys.value[0]));
const statusOptions = computed(() => [
  { value: 1, label: $t('stars.options.enabled') },
  { value: 2, label: $t('stars.options.disabled') }
]);
const canAdd = computed(() => hasAuth('sys:menu:add'));
const canEdit = computed(() => hasAuth('sys:menu:edit') && hasAuth('sys:menu:get'));
const canDelete = computed(() => hasAuth('sys:menu:remove'));

function options(menus: Api.SystemMenu.View[]): MenuOption[] {
  return menus.flatMap(menu => {
    const children = options(menu.children);
    if (status.value !== null && menu.status !== status.value && !children.length) return [];
    return [
      {
        key: menu.id,
        label: menu.name,
        menu,
        checkboxDisabled: menu.children.length > 0,
        children: children.length ? children : undefined
      }
    ];
  });
}

const tree = computed(() => options(nodes.value));
const trail = computed(() => {
  const entries: Api.SystemMenu.View[] = [];
  let entry = current.value;
  while (entry) {
    entries.unshift(entry);
    entry = menusById.value.get(entry.parentId);
  }
  return entries;
});

function renderLabel({ option }: { option: TreeOption }) {
  const { menu } = option as MenuOption;
  const icon =
    menu.icon ||
    (menu.type === 1 ? 'mdi:folder-outline' : menu.type === 2 ? 'mdi:file-document-outline' : 'mdi:key-variant');
  return h('span', { class: 'flex min-w-0 flex-wrap items-center gap-x-8px gap-y-3px py-4px' }, [
    h(SvgIcon, { icon, class: 'shrink-0 text-17px text-primary' }),
    h('span', { class: 'break-all font-500' }, menu.name),
    h(
      NTag,
      { size: 'small', bordered: false, type: menu.type === 1 ? 'info' : menu.type === 2 ? 'success' : 'default' },
      () => $t(`stars.options.${menuKinds[menu.type]}`)
    ),
    menu.status === 2 ? h('span', { class: 'text-xs opacity-65' }, $t('stars.options.disabled')) : null
  ]);
}

async function reload(selectId?: string) {
  controller?.abort();
  const request = new AbortController();
  controller = request;
  loading.value = true;
  loadFailed.value = false;
  const { data } = await menusApi.tree(request.signal);
  if (request.signal.aborted) return;
  loading.value = false;
  if (!data) {
    loadFailed.value = true;
    return;
  }
  const firstLoad = !nodes.value.length;
  const previousId = selectedKeys.value[0];
  nodes.value = data;
  const nextId = selectId || previousId;
  selectedKeys.value = menusById.value.has(nextId) ? [nextId] : data[0] ? [data[0].id] : [];
  checkedKeys.value = checkedKeys.value.filter(id => menusById.value.has(id));
  if (firstLoad) expanded.value = data.filter(menu => menu.type === 1 && menu.children.length).map(menu => menu.id);
  if (selectId) expanded.value = [...new Set([...expanded.value, ...trail.value.slice(0, -1).map(menu => menu.id)])];
}

function expandAll() {
  expanded.value = [...menusById.value.values()].filter(menu => menu.children.length).map(menu => menu.id);
}

function openEditor(menu: Api.SystemMenu.View | null = null, parent: Api.SystemMenu.View | null = null) {
  editing.value = menu;
  newParent.value = parent;
  editorVisible.value = true;
}

async function refreshNavigation() {
  if (await auth.refreshProfile()) routes.syncProfileRoutes();
}

async function saved(menu: Api.SystemMenu.View) {
  await Promise.all([reload(menu.id), refreshNavigation()]);
}

async function remove(ids: string[]) {
  if (!ids.length || deleting.value) return;
  if (ids.length > 100) {
    window.$message?.warning($t('stars.actions.batchLimit'));
    return;
  }
  deleting.value = true;
  try {
    const parentId = current.value?.parentId;
    const { error } = await menusApi.remove(ids);
    if (error) return;
    checkedKeys.value = [];
    window.$message?.success($t('common.deleteSuccess'));
    const next = current.value && ids.includes(current.value.id) ? parentId : undefined;
    await Promise.all([reload(next), refreshNavigation()]);
  } finally {
    deleting.value = false;
  }
}

function toggleBatch() {
  batch.value = !batch.value;
  checkedKeys.value = [];
}

onMounted(() => reload());
onScopeDispose(() => controller?.abort());
</script>

<template>
  <div class="min-w-0">
    <div class="grid min-w-0 items-start gap-16px lg:grid-cols-[minmax(320px,0.95fr)_minmax(0,1.45fr)]">
      <NCard :bordered="false" :title="$t('route.system_menu')" class="min-w-0">
        <template #header-extra>
          <NButton v-if="canAdd" type="primary" size="small" @click="openEditor()">
            <template #icon><SvgIcon icon="mdi:plus" /></template>
            {{ $t('stars.menu.addRoot') }}
          </NButton>
        </template>
        <div class="flex flex-wrap gap-8px">
          <NInput v-model:value="query" clearable class="min-w-140px flex-1" :placeholder="$t('stars.menu.treeSearch')">
            <template #prefix><SvgIcon icon="mdi:magnify" /></template>
          </NInput>
          <NSelect
            v-model:value="status"
            clearable
            class="!w-112px"
            :options="statusOptions"
            :placeholder="$t('stars.fields.status')"
          />
        </div>
        <NSpace class="my-12px" :size="8" align="center">
          <NButton size="small" @click="expandAll">{{ $t('stars.menu.expandAll') }}</NButton>
          <NButton size="small" @click="expanded = []">{{ $t('stars.menu.collapseAll') }}</NButton>
          <NButton size="small" :loading="loading" @click="reload()">{{ $t('common.refresh') }}</NButton>
          <NButton v-if="canDelete" size="small" :type="batch ? 'primary' : 'default'" @click="toggleBatch">
            {{ $t(batch ? 'common.cancel' : 'common.batchDelete') }}
          </NButton>
          <NPopconfirm v-if="batch && checkedKeys.length" @positive-click="remove(checkedKeys)">
            <template #trigger>
              <NButton type="error" size="small" :loading="deleting">
                {{ $t('stars.menu.deleteSelected', { count: checkedKeys.length }) }}
              </NButton>
            </template>
            {{ $t('stars.actions.confirmOperation') }}
          </NPopconfirm>
        </NSpace>
        <NSpin :show="loading">
          <NResult v-if="loadFailed" status="error" size="small" :title="$t('stars.errors.unknown')" />
          <NEmpty v-else-if="!tree.length && !loading" class="py-28px" />
          <NScrollbar v-else style="max-height: max(280px, calc(100vh - 300px))">
            <NTree
              v-model:selected-keys="selectedKeys"
              v-model:expanded-keys="expanded"
              v-model:checked-keys="checkedKeys"
              :data="tree"
              :pattern="query"
              :filter="menuMatches"
              :render-label="renderLabel"
              :checkable="batch"
              :cascade="false"
              block-line
              show-line
            />
          </NScrollbar>
        </NSpin>
      </NCard>

      <NCard :bordered="false" :title="$t('stars.menu.details')" class="min-w-0">
        <template v-if="current">
          <NBreadcrumb class="mb-18px" :show-separator="true">
            <NBreadcrumbItem
              v-for="item in trail"
              :key="item.id"
              :clickable="item.id !== current.id"
              @click="selectedKeys = [item.id]"
            >
              {{ item.name }}
            </NBreadcrumbItem>
          </NBreadcrumb>
          <div class="mb-20px flex flex-wrap items-start justify-between gap-14px">
            <div class="flex min-w-0 items-center gap-12px">
              <div
                v-if="current.icon"
                class="size-44px flex shrink-0 items-center justify-center rounded-10px bg-primary/10 text-primary"
              >
                <SvgIcon :icon="current.icon" class="text-24px" />
              </div>
              <div class="min-w-0">
                <h2 class="break-words text-22px font-650 leading-tight">{{ current.name }}</h2>
                <div class="mt-8px flex flex-wrap gap-6px">
                  <NTag size="small" :bordered="false" type="info">
                    {{ $t(`stars.options.${menuKinds[current.type]}`) }}
                  </NTag>
                  <NTag size="small" :bordered="false" :type="current.status === 1 ? 'success' : 'default'">
                    {{ $t(current.status === 1 ? 'stars.options.enabled' : 'stars.options.disabled') }}
                  </NTag>
                  <NTag size="small" :bordered="false">
                    {{ $t(current.visible === 1 ? 'stars.options.visible' : 'stars.options.hidden') }}
                  </NTag>
                </div>
              </div>
            </div>
            <NSpace :size="8">
              <NButton v-if="canAdd && current.type !== 3" secondary size="small" @click="openEditor(null, current)">
                {{ $t('stars.menu.addChild') }}
              </NButton>
              <NButton v-if="canEdit" type="primary" secondary size="small" @click="openEditor(current)">
                {{ $t('common.edit') }}
              </NButton>
              <NPopconfirm v-if="canDelete && !current.children.length" @positive-click="remove([current.id])">
                <template #trigger>
                  <NButton type="error" quaternary size="small" :loading="deleting">{{ $t('common.delete') }}</NButton>
                </template>
                {{ $t('stars.actions.confirmOperation') }}
              </NPopconfirm>
            </NSpace>
          </div>
          <NDescriptions :column="1" label-placement="left" bordered size="small">
            <NDescriptionsItem :label="$t('stars.fields.parentId')">
              {{ trail.at(-2)?.name ?? $t('stars.options.root') }}
            </NDescriptionsItem>
            <NDescriptionsItem :label="$t('stars.fields.sort')">{{ current.sort }}</NDescriptionsItem>
            <NDescriptionsItem v-if="current.type !== 3" :label="$t('stars.fields.path')">
              <code class="break-all">{{ current.path || '—' }}</code>
            </NDescriptionsItem>
            <NDescriptionsItem v-if="current.type === 2" :label="$t('stars.fields.component')">
              <code class="break-all">{{ current.component || '—' }}</code>
            </NDescriptionsItem>
            <NDescriptionsItem v-if="current.type === 3" :label="$t('stars.fields.perm')">
              <code class="break-all">{{ current.perm || '—' }}</code>
            </NDescriptionsItem>
            <NDescriptionsItem :label="$t('stars.fields.icon')">
              <code class="break-all">{{ current.icon || '—' }}</code>
            </NDescriptionsItem>
            <NDescriptionsItem v-if="current.remark" :label="$t('stars.fields.remark')">
              {{ current.remark }}
            </NDescriptionsItem>
          </NDescriptions>
          <div v-if="current.children.length" class="mt-20px">
            <h3 class="mb-8px text-sm font-600">{{ $t('stars.menu.children', { count: current.children.length }) }}</h3>
            <NList>
              <NListItem v-for="child in current.children" :key="child.id">
                <NButton
                  text
                  type="primary"
                  @click="
                    selectedKeys = [child.id];
                    expanded = [...new Set([...expanded, current.id])];
                  "
                >
                  <template #icon><SvgIcon icon="mdi:chevron-right" /></template>
                  {{ child.name }}
                </NButton>
              </NListItem>
            </NList>
          </div>
        </template>
        <NEmpty v-else :description="$t('stars.menu.chooseNode')" class="py-36px" />
      </NCard>
    </div>
    <MenuEditor v-model:show="editorVisible" :nodes="nodes" :editing="editing" :parent="newParent" @saved="saved" />
  </div>
</template>
